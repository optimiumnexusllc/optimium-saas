import pytest
from graphql_relay import to_global_id

from apps.multitenancy.constants import TenantUserRole
from apps.multitenancy.models import ActionLog

from ..models import ApiKey, WebhookDelivery, WebhookEndpoint

pytestmark = pytest.mark.django_db

CREATE_KEY = """
  mutation($tenantId: ID!, $scopes: [String!]!) {
    createApiKey(tenantId: $tenantId, name: "CI", scopes: $scopes, expiresInDays: 30) {
      rawKey apiKey { id name keyPrefix scopes createdByEmail expiresAt }
    }
  }
"""
CREATE_WEBHOOK = """
  mutation($tenantId: ID!, $url: String!, $events: [String!]!) {
    createWebhookEndpoint(tenantId: $tenantId, url: $url, events: $events) { secret webhookEndpoint { id url } }
  }
"""


@pytest.fixture(autouse=True)
def public_dns(mocker):
    mocker.patch("socket.getaddrinfo", return_value=[(0, 0, 0, "", ("93.184.216.34", 443))])
    mocker.patch("apps.developers.tasks.deliver_webhook.delay")


@pytest.fixture
def call(graphene_client, tenant_membership_factory, user_factory):
    def run(tenant, query, role=TenantUserRole.OWNER, member_of=None, **variables):
        user = user_factory()
        tenant_membership_factory(tenant=member_of or tenant, user=user, role=role, is_accepted=True)
        graphene_client.force_authenticate(user)
        if member_of is None:
            graphene_client.set_tenant_dependent_context(tenant, role)
        variables = {"tenantId": to_global_id("TenantType", tenant.pk), **variables}
        return graphene_client.query(query, variable_values=variables)

    return run


def test_owner_creates_and_revokes_key(call, tenant):
    tenant.action_logging_enabled = True
    tenant.save()
    result = call(tenant, CREATE_KEY, scopes=["items:read"])
    data = result["data"]["createApiKey"]
    assert data["rawKey"].startswith(data["apiKey"]["keyPrefix"])
    assert data["apiKey"]["scopes"] == ["items:read"]

    listed = call(tenant, "query($tenantId: ID!) { apiKeys(tenantId: $tenantId) { id name } }")
    assert [k["id"] for k in listed["data"]["apiKeys"]] == [data["apiKey"]["id"]]

    revoke = "mutation($tenantId: ID!, $id: ID!) { revokeApiKey(tenantId: $tenantId, id: $id) { ok } }"
    assert call(tenant, revoke, id=data["apiKey"]["id"])["data"]["revokeApiKey"]["ok"]
    assert not ApiKey.objects.usable().exists()
    assert set(ActionLog.objects.values_list("action_type", flat=True)) == {"CREATE", "REVOKE"}


@pytest.mark.parametrize(
    "query,variables",
    [
        (CREATE_KEY, {"scopes": ["items:read"]}),
        (CREATE_WEBHOOK, {"url": "https://example.com", "events": ["item.created"]}),
        ("query($tenantId: ID!) { apiKeys(tenantId: $tenantId) { id } }", {}),
        ("query($tenantId: ID!) { webhookDeliveries(tenantId: $tenantId) { id } }", {}),
    ],
)
def test_members_and_outsiders_are_refused(call, tenant, tenant_factory, query, variables):
    assert call(tenant, query, role=TenantUserRole.MEMBER, **variables)["errors"]
    assert call(tenant, query, member_of=tenant_factory(), **variables)["errors"]
    assert not ApiKey.objects.exists() and not WebhookEndpoint.objects.exists()


def test_invalid_input_is_refused(call, tenant):
    assert call(tenant, CREATE_KEY, scopes=["admin"])["errors"]
    assert call(tenant, CREATE_KEY, scopes=[])["errors"]
    assert call(tenant, CREATE_WEBHOOK, url="http://example.com", events=["item.created"])["errors"]
    assert call(tenant, CREATE_WEBHOOK, url="https://example.com", events=["nope"])["errors"]


def test_webhook_lifecycle(call, tenant, tenant_factory):
    created = call(tenant, CREATE_WEBHOOK, url="https://example.com/h", events=["item.created"])
    data = created["data"]["createWebhookEndpoint"]
    pk = data["webhookEndpoint"]["id"]
    endpoint = WebhookEndpoint.objects.get()
    assert data["secret"].startswith("whsec_") and endpoint.secret == data["secret"]
    assert data["secret"] not in endpoint.encrypted_secret

    test = "mutation($tenantId: ID!, $id: ID!) { sendTestWebhook(tenantId: $tenantId, id: $id) { ok } }"
    assert call(tenant_factory(), test, id=pk)["errors"]
    assert call(tenant, test, id=pk)["data"]["sendTestWebhook"]["ok"]

    delivery = WebhookDelivery.objects.get()
    retry = "mutation($tenantId: ID!, $id: ID!) { retryWebhookDelivery(tenantId: $tenantId, id: $id) { ok } }"
    assert call(tenant, retry, id="not-a-uuid")["errors"]
    WebhookDelivery.objects.update(status="FAILED", attempts=7)
    assert call(tenant, retry, id=str(delivery.pk))["data"]["retryWebhookDelivery"]["ok"]
    delivery.refresh_from_db()
    assert (delivery.status, delivery.attempts) == ("PENDING", 0)

    query = """query($tenantId: ID!) { webhookDeliveries(tenantId: $tenantId) { status endpointUrl eventType } }"""
    assert call(tenant, query)["data"]["webhookDeliveries"] == [
        {"status": "PENDING", "endpointUrl": "https://example.com/h", "eventType": "webhook.test"}
    ]

    delete = "mutation($tenantId: ID!, $id: ID!) { deleteWebhookEndpoint(tenantId: $tenantId, id: $id) { ok } }"
    assert call(tenant, delete, id=pk)["data"]["deleteWebhookEndpoint"]["ok"]
    assert not WebhookEndpoint.objects.exists()
