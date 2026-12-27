import pytest
from graphql_relay import to_global_id
from rest_framework.test import APIClient

from apps.console.constants import OperatorActionType
from apps.console.models import ContactMessage, OperatorAction
from apps.console.services import health
from apps.developers.constants import ApiScope
from apps.developers.models import ApiKey, WebhookDelivery, WebhookEndpoint
from apps.developers.services import webhooks
from apps.multitenancy.constants import TenantUserRole
from apps.multitenancy.models import user_has_permission
from apps.sso.models import SCIMToken, TenantSSOConnection
from apps.sso.services.scim import set_active_from_directory

pytestmark = pytest.mark.django_db

OVERVIEW = """{ operatorOverview {
    organizationCount suspendedOrganizationCount userCount recentUserCount newMessageCount
    signups { day count } plans { plan count }
} }"""
SUSPEND_ORGANIZATION = """mutation($id: ID!, $isSuspended: Boolean!, $reason: String!) {
    setOrganizationSuspended(organizationId: $id, isSuspended: $isSuspended, reason: $reason) {
        organization { id suspendedAt }
    }
}"""
SUSPEND_USER = """mutation($id: ID!, $isSuspended: Boolean!, $reason: String!) {
    setUserSuspended(userId: $id, isSuspended: $isSuspended, reason: $reason) { user { id isActive } }
}"""
OPERATIONS = [
    OVERVIEW,
    "{ operatorServices { name } }",
    "{ operatorOrganizations { total } }",
    '{ operatorOrganization(organizationId: "1") { id } }',
    "{ operatorUsers { total } }",
    "{ operatorActions { total } }",
    "{ contactMessages { total } }",
    'mutation { setOrganizationSuspended(organizationId: "1", isSuspended: true, reason: "x") { organization { id } } }',
    'mutation { setUserSuspended(userId: "1", isSuspended: true, reason: "x") { user { id } } }',
    'mutation { setContactMessageHandled(messageId: "1", isHandled: true) { contactMessage { id } } }',
]


class TestAccess:
    @pytest.mark.parametrize("operation", OPERATIONS)
    @pytest.mark.parametrize("person", ["anonymous", "user", "superuser", "operator_without_second_factor"])
    def test_is_refused(self, graphene_client, sign_in, user_factory, make_operator, operation, person):
        if person == "operator_without_second_factor":
            sign_in(make_operator(user_factory(otp_enabled=True, otp_verified=True)), is_mfa=False)
        elif person != "anonymous":
            sign_in(user_factory(is_superuser=person == "superuser"))

        executed = graphene_client.mutate(operation)

        assert executed["errors"][0]["message"] == "permission_denied"

    def test_every_operator_field_is_covered(self):
        """A new field without a test above is a field that nobody has tried to open without the rights."""
        from apps.console.schema import OperatorMutation, OperatorQuery

        fields = {**OperatorQuery._meta.fields, **OperatorMutation._meta.fields}
        assert len(fields) == len(OPERATIONS)

    def test_app_knows_what_is_missing(self, sign_in, operator_user):
        query = "{ operatorAccess { isOperator hasStrongSession } }"

        access = sign_in(operator_user, is_mfa=False).query(query)["data"]["operatorAccess"]

        assert access == {"isOperator": True, "hasStrongSession": False}


class TestOverview:
    def test_counts(self, sign_in, operator_user, tenant_factory):
        tenant_factory.create_batch(2, creator=operator_user)
        ContactMessage.objects.create(name="A", email="a@example.com", message="Hello")

        overview = sign_in(operator_user).query(OVERVIEW)["data"]["operatorOverview"]

        assert overview["organizationCount"] >= 2
        assert overview["suspendedOrganizationCount"] == 0
        assert overview["newMessageCount"] == 1
        assert len(overview["signups"]) == 30
        assert overview["signups"][-1]["count"] == overview["userCount"] == overview["recentUserCount"]

    def test_broken_service_does_not_break_the_page(self, sign_in, operator_user, mocker):
        def _broken():
            raise ConnectionError

        mocker.patch.object(health, "CHECKS", [_broken, health._database])

        services = sign_in(operator_user).query("{ operatorServices { name status } }")["data"]["operatorServices"]

        assert services == [{"name": "broken", "status": "error"}, {"name": "database", "status": "ok"}]


class TestOrganizations:
    QUERY = """query($search: String, $onlySuspended: Boolean, $offset: Int, $limit: Int) {
        operatorOrganizations(search: $search, onlySuspended: $onlySuspended, offset: $offset, limit: $limit) {
            total items { id name ownerEmail memberCount plan isPersonal }
        }
    }"""

    def test_search_by_name_or_owner(self, sign_in, operator_user, tenant_factory, user_factory):
        tenant_factory(name="Atelier Lumen", creator=user_factory(email="claire@lumen.example"))
        tenant_factory(name="Autre")
        client = sign_in(operator_user)

        for search in ("atelier LUMEN", "CLAIRE@"):
            page = client.query(self.QUERY, variable_values={"search": search})["data"]["operatorOrganizations"]
            assert "Atelier Lumen" in [item["name"] for item in page["items"]]
            assert "Autre" not in [item["name"] for item in page["items"]]

    def test_page_size_is_limited(self, sign_in, operator_user, tenant_factory, mocker):
        mocker.patch("apps.console.schema.MAX_PAGE_SIZE", 2)
        tenant_factory.create_batch(3)

        page = sign_in(operator_user).query(self.QUERY, variable_values={"limit": 1000, "offset": -5})

        assert len(page["data"]["operatorOrganizations"]["items"]) == 2


class TestSuspendOrganization:
    @pytest.fixture
    def tenant(self, tenant_factory):
        return tenant_factory(name="Atelier Lumen")

    @pytest.fixture
    def member(self, user_factory, tenant_membership_factory, tenant):
        user = user_factory()
        tenant_membership_factory(user=user, tenant=tenant, role=TenantUserRole.OWNER, is_accepted=True)
        return user

    def suspend(self, client, tenant, is_suspended=True, reason="Unpaid invoices"):
        variables = {"id": str(tenant.pk), "isSuspended": is_suspended, "reason": reason}
        return client.mutate(SUSPEND_ORGANIZATION, variable_values=variables)

    def test_nobody_can_use_it_until_it_is_reactivated(self, sign_in, operator_user, tenant, member):
        query = "query($id: ID!) { tenant(id: $id) { name } }"
        variables = {"id": to_global_id("TenantType", tenant.id)}

        def read():
            return sign_in(member, is_mfa=False).query(query, variable_values=variables)["data"]["tenant"]

        assert read() == {"name": "Atelier Lumen"}
        assert self.suspend(sign_in(operator_user), tenant)["data"]["setOrganizationSuspended"]
        assert read() is None
        assert self.suspend(sign_in(operator_user), tenant, is_suspended=False)["data"]["setOrganizationSuspended"]
        assert read() == {"name": "Atelier Lumen"}

    def test_permissions_and_api_keys_stop(self, sign_in, operator_user, tenant, member):
        _, raw_key = ApiKey.issue(tenant=tenant, name="CRM", scopes=[ApiScope.ITEMS_READ], created_by=member)
        client = APIClient(headers={"Authorization": f"Bearer {raw_key}"})
        assert client.get("/api/v1/items").status_code == 200

        self.suspend(sign_in(operator_user), tenant)

        tenant.refresh_from_db()
        assert client.get("/api/v1/items").status_code == 401
        assert not user_has_permission(member, tenant, "members.view")

    def test_directory_synchronization_stops(self, sign_in, operator_user, tenant):
        token, raw_token = SCIMToken.create_for_tenant(tenant=tenant, name="Entra ID")
        assert SCIMToken.objects.verify_token(raw_token) == token

        self.suspend(sign_in(operator_user), tenant)

        assert SCIMToken.objects.verify_token(raw_token) is None

    def test_enterprise_sign_in_stops(self, client, sign_in, operator_user, tenant):
        connection = TenantSSOConnection.objects.create(
            tenant=tenant,
            name="Okta",
            connection_type="oidc",
            status="active",
            oidc_authorization_endpoint="https://sso.example.com/authorize",
            oidc_client_id="demo",
        )
        address = f"/api/sso/oidc/{connection.pk}"
        assert client.get(f"{address}/login").status_code == 302

        self.suspend(sign_in(operator_user), tenant)

        assert client.get(f"{address}/login").status_code == 404
        assert client.get(f"{address}/callback").status_code == 404

    def test_waiting_webhooks_are_not_sent(self, sign_in, operator_user, tenant, mocker):
        send = mocker.patch("apps.developers.services.webhooks._send", return_value="")
        endpoint = WebhookEndpoint.objects.create(tenant=tenant, url="https://example.com", events=["item.created"])
        delivery = WebhookDelivery.objects.create(endpoint=endpoint, event_type="item.created", payload={})

        self.suspend(sign_in(operator_user), tenant)
        webhooks.attempt(str(delivery.pk))
        assert not send.called

        self.suspend(sign_in(operator_user), tenant, is_suspended=False)
        webhooks.attempt(str(delivery.pk))
        assert send.called

    def test_member_is_told(self, sign_in, operator_user, tenant, member):
        self.suspend(sign_in(operator_user), tenant)

        tenants = sign_in(member).query("{ currentUser { tenants { name isSuspended } } }")
        assert {"name": "Atelier Lumen", "isSuspended": True} in tenants["data"]["currentUser"]["tenants"]

    def test_leaves_one_trace(self, sign_in, operator_user, tenant):
        self.suspend(sign_in(operator_user), tenant)
        self.suspend(sign_in(operator_user), tenant)

        action = OperatorAction.objects.get()
        assert action.action == OperatorActionType.SUSPEND_ORGANIZATION
        assert (action.actor, action.target_label, action.reason) == (operator_user, "Atelier Lumen", "Unpaid invoices")

    @pytest.mark.parametrize("reason", ["", "   ", "x" * 501])
    def test_needs_a_reason(self, sign_in, operator_user, tenant, reason):
        assert "reason" in self.suspend(sign_in(operator_user), tenant, reason=reason)["errors"][0]["message"]
        tenant.refresh_from_db()
        assert not tenant.is_suspended


class TestSuspendUser:
    def suspend(self, client, user, is_suspended=True):
        variables = {"id": str(user.pk), "isSuspended": is_suspended, "reason": "Fraud"}
        return client.mutate(SUSPEND_USER, variable_values=variables)

    def test_open_sessions_end(self, client, sign_in, operator_user, user_factory):
        from django.conf import settings
        from rest_framework_simplejwt.tokens import RefreshToken

        user = user_factory()
        refresh = RefreshToken.for_user(user)

        assert self.suspend(sign_in(operator_user), user)["data"]["setUserSuspended"]["user"]["isActive"] is False

        client.cookies[settings.ACCESS_TOKEN_COOKIE] = str(refresh.access_token)
        response = client.post("/api/graphql/", {"query": "{ currentUser { email } }"}, content_type="application/json")
        assert '"email"' not in response.content.decode()
        client.cookies[settings.REFRESH_TOKEN_COOKIE] = str(refresh)
        assert client.post("/api/auth/token-refresh/").status_code != 200

    def test_can_be_reactivated(self, sign_in, operator_user, user_factory):
        user = user_factory()
        self.suspend(sign_in(operator_user), user)
        self.suspend(sign_in(operator_user), user, is_suspended=False)

        user.refresh_from_db()
        assert user.is_active
        assert OperatorAction.objects.count() == 2

    def test_the_directory_of_an_organization_cannot_undo_it(self, sign_in, operator_user, user_factory):
        user = user_factory()
        self.suspend(sign_in(operator_user), user)
        user.refresh_from_db()

        set_active_from_directory(user, True)

        user.refresh_from_db()
        assert not user.is_active

    def test_the_directory_of_an_organization_cannot_close_the_account_of_an_operator(self, operator_user):
        set_active_from_directory(operator_user, False)

        operator_user.refresh_from_db()
        assert operator_user.is_active

    def test_api_keys_of_the_user_stop(self, sign_in, operator_user, user_factory, tenant_factory):
        user = user_factory()
        _, raw_key = ApiKey.issue(tenant=tenant_factory(), name="CRM", scopes=[ApiScope.ITEMS_READ], created_by=user)

        self.suspend(sign_in(operator_user), user)

        client = APIClient(headers={"Authorization": f"Bearer {raw_key}"})
        assert client.get("/api/v1/items").status_code == 401

    def test_operators_are_protected(self, sign_in, operator_user, user_factory, make_operator):
        other = make_operator(user_factory())

        assert "server" in self.suspend(sign_in(operator_user), other)["errors"][0]["message"]
        other.refresh_from_db()
        assert other.is_active


def test_message_can_be_handled(sign_in, operator_user):
    message = ContactMessage.objects.create(name="A", email="a@example.com", message="Hello")
    mutation = """mutation($id: ID!) {
        setContactMessageHandled(messageId: $id, isHandled: true) { contactMessage { handledAt } }
    }"""
    client = sign_in(operator_user)

    assert client.mutate(mutation, variable_values={"id": str(message.pk)})["data"]["setContactMessageHandled"]
    assert client.query("{ contactMessages(onlyNew: true) { total } }")["data"]["contactMessages"]["total"] == 0
    message.refresh_from_db()
    assert message.handled_by == operator_user
