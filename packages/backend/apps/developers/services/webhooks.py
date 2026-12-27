"""
Outgoing webhooks. Signatures follow the Standard Webhooks specification (https://www.standardwebhooks.com),
so customers can verify them with its existing libraries.
"""

import base64
import hashlib
import hmac
import http.client
import json
import logging
import secrets
from datetime import timedelta

from django.db import transaction
from django.utils import timezone

from .. import constants, models
from . import http as safe_http

logger = logging.getLogger(__name__)

SECRET_PREFIX = "whsec_"


def generate_secret() -> str:
    return SECRET_PREFIX + base64.b64encode(secrets.token_bytes(32)).decode()


def sign(secret: str, message_id: str, timestamp: int, body: bytes) -> str:
    key = base64.b64decode(secret.removeprefix(SECRET_PREFIX))
    digest = hmac.new(key, f"{message_id}.{timestamp}.".encode() + body, hashlib.sha256).digest()
    return "v1," + base64.b64encode(digest).decode()


def emit(tenant_id, event_type: str, data: dict) -> None:
    """
    Queue an event for the endpoints subscribed to it, once the current transaction has committed.
    A failure here is logged and never breaks the action that caused the event.
    """
    transaction.on_commit(lambda: _create_deliveries(tenant_id, event_type, data), robust=True)


def _create_deliveries(tenant_id, event_type, data):
    endpoints = models.WebhookEndpoint.objects.filter(
        tenant_id=tenant_id, tenant__suspended_at__isnull=True, is_active=True, events__contains=[event_type]
    )
    for endpoint in endpoints:
        create_delivery(endpoint, event_type, data)


def create_delivery(endpoint, event_type: str, data: dict):
    delivery = models.WebhookDelivery.objects.create(
        endpoint=endpoint,
        event_type=event_type,
        payload={"type": event_type, "timestamp": timezone.now().isoformat(), "data": data},
    )
    enqueue(delivery)
    return delivery


def enqueue(delivery) -> None:
    from ..tasks import deliver_webhook

    def send():
        try:
            deliver_webhook.delay(str(delivery.pk))
        except Exception:
            # The row is saved: the periodic task sends it when the broker is back
            logger.exception("Could not enqueue webhook delivery %s", delivery.pk)

    transaction.on_commit(send)


def retry(delivery) -> None:
    """Send a finished delivery again, with the same id so that the receiver can spot a duplicate."""
    delivery.status = constants.DeliveryStatus.PENDING
    delivery.attempts = 0
    delivery.next_attempt_at = timezone.now()
    delivery.save(update_fields=["status", "attempts", "next_attempt_at", "updated_at"])
    enqueue(delivery)


def attempt(delivery_id: str) -> None:
    now = timezone.now()
    # Only one worker can claim a delivery that is due. Those of a suspended organization wait for its reactivation
    claimed = models.WebhookDelivery.objects.filter(
        pk=delivery_id,
        status=constants.DeliveryStatus.PENDING,
        next_attempt_at__lte=now,
        endpoint__tenant__suspended_at=None,
    ).update(next_attempt_at=now + timedelta(seconds=constants.CLAIM_SECONDS))
    if not claimed:
        return

    delivery = models.WebhookDelivery.objects.select_related("endpoint").get(pk=delivery_id)
    endpoint = delivery.endpoint
    delivery.response_status = None
    if endpoint.is_active:
        delivery.error = _send(delivery, endpoint)
        delivery.attempts += 1
    else:
        delivery.error = "The endpoint is disabled."

    if not delivery.error:
        delivery.status = constants.DeliveryStatus.SUCCEEDED
        delivery.delivered_at = timezone.now()
    elif endpoint.is_active and delivery.attempts <= len(constants.RETRY_DELAYS):
        delay = constants.RETRY_DELAYS[delivery.attempts - 1]
        delivery.next_attempt_at = timezone.now() + timedelta(seconds=delay)
    else:
        delivery.status = constants.DeliveryStatus.FAILED
    delivery.save()


def _send(delivery, endpoint) -> str:
    """Send one request. Returns an error message, empty on success."""
    body = json.dumps(delivery.payload, separators=(",", ":"), ensure_ascii=False).encode()
    timestamp = int(timezone.now().timestamp())
    message_id = str(delivery.pk)
    headers = {
        "Content-Type": "application/json",
        "User-Agent": "Optimium-SaaS-Webhooks/1.0",
        "webhook-id": message_id,
        "webhook-timestamp": str(timestamp),
        "webhook-signature": sign(endpoint.secret, message_id, timestamp, body),
    }
    try:
        delivery.response_status = safe_http.post(endpoint.url, body, headers)
    except safe_http.UnsafeUrlError as error:
        return str(error)
    except TimeoutError:
        return "The server did not respond in time."
    except (OSError, http.client.HTTPException) as error:
        return f"Connection failed: {type(error).__name__}"
    if 200 <= delivery.response_status < 300:
        return ""
    return f"The server responded with status {delivery.response_status}."
