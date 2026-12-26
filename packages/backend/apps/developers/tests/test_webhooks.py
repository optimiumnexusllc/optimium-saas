import base64
import hashlib
import hmac
import json
from datetime import timedelta

import pytest
from django.utils import timezone

from apps.demo.models import CrudDemoItem
from apps.multitenancy.constants import TenantUserRole

from .. import constants, tasks
from ..models import WebhookDelivery, WebhookEndpoint
from ..services import http, webhooks

pytestmark = pytest.mark.django_db
PENDING, SUCCEEDED, FAILED = constants.DeliveryStatus.values


@pytest.fixture(autouse=True)
def queue(mocker):
    return mocker.patch.object(tasks.deliver_webhook, "delay")


@pytest.fixture
def endpoint(tenant):
    endpoint = WebhookEndpoint(tenant=tenant, url="https://hooks.example.com/x", events=["item.created"])
    endpoint.secret = webhooks.generate_secret()
    endpoint.save()
    return endpoint


@pytest.fixture
def delivery(endpoint):
    return webhooks.create_delivery(endpoint, "item.created", {"name": "é"})


class TestEvents:
    def test_subscribed_event_is_queued(
        self, endpoint, tenant, tenant_factory, queue, django_capture_on_commit_callbacks
    ):
        with django_capture_on_commit_callbacks(execute=True):
            item = CrudDemoItem.objects.create(tenant=tenant, name="One")
            CrudDemoItem.objects.create(tenant=tenant_factory(), name="Other tenant")
            item.save()  # item.updated: not subscribed
        delivery = WebhookDelivery.objects.get()
        assert delivery.payload["type"] == "item.created"
        assert delivery.payload["data"] == {"id": str(item.pk), "name": "One"}
        queue.assert_called_once_with(str(delivery.pk))

    def test_rolled_back_change_sends_nothing(self, endpoint, tenant, django_capture_on_commit_callbacks):
        with django_capture_on_commit_callbacks(execute=False):
            CrudDemoItem.objects.create(tenant=tenant, name="One")
        assert not WebhookDelivery.objects.exists()

    def test_member_events(self, endpoint, tenant, user, tenant_membership_factory, django_capture_on_commit_callbacks):
        endpoint.events = [e for e in constants.WebhookEvent.values if e.startswith("member.")]
        endpoint.save()
        with django_capture_on_commit_callbacks(execute=True):
            membership = tenant_membership_factory(
                tenant=tenant, user=user, role=TenantUserRole.MEMBER, is_accepted=False
            )
            membership.is_accepted = True
            membership.save()
            membership.save()
            membership.role = TenantUserRole.ADMIN
            membership.save()
            membership.delete()
        types = list(WebhookDelivery.objects.order_by("created_at").values_list("event_type", flat=True))
        assert types == ["member.added", "member.role_updated", "member.removed"]

    def test_lost_broker_does_not_break_the_action(self, endpoint, tenant, queue, django_capture_on_commit_callbacks):
        queue.side_effect = ConnectionError
        with django_capture_on_commit_callbacks(execute=True):
            CrudDemoItem.objects.create(tenant=tenant, name="One")
        assert WebhookDelivery.objects.get().status == PENDING

    def test_tenant_with_webhooks_can_be_deleted(self, delivery, tenant, django_capture_on_commit_callbacks):
        CrudDemoItem.objects.create(tenant=tenant, name="One")
        with django_capture_on_commit_callbacks(execute=True):
            tenant.delete()
        assert not WebhookDelivery.objects.exists()


class TestDelivery:
    def test_success_is_signed(self, delivery, endpoint, mocker):
        post = mocker.patch.object(http, "post", return_value=204)
        webhooks.attempt(str(delivery.pk))
        delivery.refresh_from_db()
        assert (delivery.status, delivery.response_status, delivery.attempts) == (SUCCEEDED, 204, 1)

        url, body, headers = post.call_args.args
        assert url == endpoint.url and json.loads(body)["data"] == {"name": "é"}
        signed = f"{headers['webhook-id']}.{headers['webhook-timestamp']}.".encode() + body
        key = base64.b64decode(endpoint.secret.removeprefix("whsec_"))
        expected = base64.b64encode(hmac.new(key, signed, hashlib.sha256).digest()).decode()
        assert headers["webhook-signature"] == f"v1,{expected}"

    def test_failure_is_retried_then_given_up(self, delivery, mocker):
        post = mocker.patch.object(http, "post", return_value=500)
        webhooks.attempt(str(delivery.pk))
        webhooks.attempt(str(delivery.pk))  # not due yet
        delivery.refresh_from_db()
        assert post.call_count == 1 and delivery.status == PENDING
        assert delivery.next_attempt_at > timezone.now() + timedelta(seconds=50)

        for _ in constants.RETRY_DELAYS:
            WebhookDelivery.objects.update(next_attempt_at=timezone.now())
            webhooks.attempt(str(delivery.pk))
        delivery.refresh_from_db()
        assert delivery.status == FAILED and post.call_count == len(constants.RETRY_DELAYS) + 1

    def test_disabled_endpoint_receives_nothing(self, delivery, endpoint, mocker):
        post = mocker.patch.object(http, "post")
        WebhookEndpoint.objects.update(is_active=False)
        webhooks.attempt(str(delivery.pk))
        delivery.refresh_from_db()
        assert delivery.status == FAILED and not post.called

    def test_periodic_task_picks_only_due_deliveries(self, delivery, endpoint, queue):
        WebhookDelivery.objects.create(
            endpoint=endpoint, event_type="x", payload={}, next_attempt_at=timezone.now() + timedelta(hours=1)
        )
        queue.reset_mock()
        tasks.send_due_webhooks()
        queue.assert_called_once_with(str(delivery.pk))

    def test_cleanup_keeps_recent_and_pending(self, delivery, endpoint):
        old = WebhookDelivery.objects.create(endpoint=endpoint, event_type="x", payload={}, status=SUCCEEDED)
        WebhookDelivery.objects.update(created_at=timezone.now() - timedelta(days=31))
        WebhookDelivery.objects.create(endpoint=endpoint, event_type="x", payload={}, status=SUCCEEDED)
        tasks.delete_old_webhook_deliveries()
        assert WebhookDelivery.objects.count() == 2
        assert not WebhookDelivery.objects.filter(pk=old.pk).exists()


class TestInternalNetworkProtection:
    @pytest.mark.parametrize(
        "address",
        [
            "127.0.0.1", "10.0.0.1", "172.18.0.2", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0",
            "224.0.0.1", "::1", "fd00::1", "fe80::1%eth0", "::ffff:127.0.0.1", "64:ff9b::a00:1", "2002:7f00:1::",
        ],
    )  # fmt: skip
    def test_private_addresses_are_refused(self, address, mocker):
        mocker.patch(
            "socket.getaddrinfo", return_value=[(0, 0, 0, "", ("8.8.8.8", 443)), (0, 0, 0, "", (address, 443))]
        )
        connect = mocker.patch("socket.create_connection")
        with pytest.raises(http.UnsafeUrlError):
            http.post("https://attacker.example/", b"", {})
        assert not connect.called

    @pytest.mark.parametrize(
        "url", ["http://example.com", "ftp://example.com", "https://", "https://u:p@example.com", "https://x:99999"]
    )
    def test_unsafe_urls_are_refused(self, url):
        with pytest.raises(http.UnsafeUrlError):
            http.parse_url(url)
