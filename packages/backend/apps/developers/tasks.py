from datetime import timedelta

from celery import shared_task
from django.utils import timezone

from . import constants, models
from .services import webhooks


@shared_task(ignore_result=True, soft_time_limit=60)
def deliver_webhook(delivery_id: str):
    webhooks.attempt(delivery_id)


@shared_task(ignore_result=True)
def send_due_webhooks():
    """Every minute: retries, and deliveries whose first task was lost."""
    due = models.WebhookDelivery.objects.filter(
        status=constants.DeliveryStatus.PENDING,
        next_attempt_at__lte=timezone.now(),
        endpoint__tenant__suspended_at=None,
    )
    for pk in due.order_by("next_attempt_at").values_list("pk", flat=True)[:500]:
        deliver_webhook.delay(str(pk))


@shared_task(ignore_result=True)
def delete_old_webhook_deliveries():
    cutoff = timezone.now() - timedelta(days=constants.DELIVERY_RETENTION_DAYS)
    models.WebhookDelivery.objects.filter(created_at__lt=cutoff).exclude(
        status=constants.DeliveryStatus.PENDING
    ).delete()
