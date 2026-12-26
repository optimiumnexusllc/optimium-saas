import pytest
from django.db import connection, transaction
from django.db.utils import DatabaseError
from django.utils import timezone
from rest_framework.test import APIClient

from apps.demo.models import CrudDemoItem
from apps.multitenancy.constants import TenantUserRole
from apps.multitenancy.models import Tenant, TenantMembership
from apps.users.models import User
from common.rls import tenant_scope

from ..models import ApiKey

pytestmark = pytest.mark.django_db

ALL_SCOPES = ["organization:read", "members:read", "items:read", "items:write"]


@pytest.fixture
def client_for():
    def make(tenant, scopes=ALL_SCOPES, **kwargs):
        key, raw = ApiKey.issue(tenant=tenant, name="test", scopes=scopes, **kwargs)
        client = APIClient(HTTP_HOST="api.example.org")
        client.credentials(HTTP_AUTHORIZATION=f"Bearer {raw}")
        client.key = key
        return client

    return make


@pytest.fixture
def two_tenants(tenant_factory):
    return tenant_factory(name="A"), tenant_factory(name="B")


class TestAuthentication:
    def test_key_is_stored_hashed(self, tenant):
        key, raw = ApiKey.issue(tenant=tenant, name="k", scopes=["items:read"])
        assert raw.startswith("osk_") and raw not in str(ApiKey.objects.filter(pk=key.pk).values().get())

    def test_missing_and_unknown_keys_are_refused(self):
        client = APIClient(HTTP_HOST="api.example.org")
        assert client.get("/api/v1/items").status_code == 401
        client.credentials(HTTP_AUTHORIZATION="Bearer osk_unknown")
        assert client.get("/api/v1/items").status_code == 401

    @pytest.mark.parametrize("field", ["revoked_at", "expires_at"])
    def test_revoked_and_expired_keys_are_refused(self, tenant, client_for, field):
        client = client_for(tenant)
        assert client.get("/api/v1/items").status_code == 200
        ApiKey.objects.filter(pk=client.key.pk).update(**{field: timezone.now()})
        assert client.get("/api/v1/items").status_code == 401

    def test_logged_in_user_without_key_is_refused(self, user):
        client = APIClient(HTTP_HOST="api.example.org")
        client.force_login(user)
        assert client.get("/api/v1/items").status_code == 401

    def test_scope_is_required(self, tenant, client_for):
        client = client_for(tenant, scopes=["items:read"])
        assert client.get("/api/v1/items").status_code == 200
        assert client.post("/api/v1/items", {"name": "x"}, format="json").status_code == 403
        assert client.get("/api/v1/members").status_code == 403

    def test_usage_is_recorded(self, tenant, client_for):
        client = client_for(tenant)
        client.get("/api/v1/items")
        client.key.refresh_from_db()
        assert client.key.last_used_at


class TestResources:
    def test_item_lifecycle(self, tenant, client_for):
        client = client_for(tenant)
        created = client.post("/api/v1/items", {"name": "One"}, format="json")
        assert created.status_code == 201
        url = f"/api/v1/items/{created.data['id']}"
        assert client.patch(url, {"name": "Two"}, format="json").data["name"] == "Two"
        assert client.get("/api/v1/items").data["results"] == [{"id": created.data["id"], "name": "Two"}]
        assert client.delete(url).status_code == 204
        assert client.get(url).status_code == 404
        assert client.get("/api/v1/items/invalid!").status_code == 404

    def test_item_creation_notifies_the_owners(self, tenant, user, tenant_membership_factory, client_for):
        tenant_membership_factory(tenant=tenant, user=user, role=TenantUserRole.OWNER, is_accepted=True)
        assert client_for(tenant).post("/api/v1/items", {"name": "One"}, format="json").status_code == 201
        assert user.notification_set.count() == 1

    def test_other_tenant_is_invisible(self, two_tenants, client_for):
        a, b = two_tenants
        item = CrudDemoItem.objects.create(tenant=b, name="secret")
        client = client_for(a)
        assert client.get("/api/v1/items").data["count"] == 0
        assert client.get(f"/api/v1/items/{item.pk}").status_code == 404
        assert client.patch(f"/api/v1/items/{item.pk}", {"name": "x"}, format="json").status_code == 404
        assert client.delete(f"/api/v1/items/{item.pk}").status_code == 404
        assert client.get("/api/v1/organization").data["name"] == "A"

    def test_members_exclude_pending_invitations(self, tenant, user, tenant_membership_factory, client_for):
        tenant_membership_factory(tenant=tenant, user=user, role=TenantUserRole.MEMBER, is_accepted=True)
        tenant_membership_factory(tenant=tenant, user=None, invitee_email_address="p@x.io", is_accepted=False)
        results = client_for(tenant).get("/api/v1/members").data["results"]
        assert [(m["email"], m["role"]) for m in results] == [(user.email, "MEMBER")]


class TestDatabaseIsolation:
    """These queries have no tenant filter on purpose: PostgreSQL applies it."""

    def test_unfiltered_queries_only_see_the_tenant(self, two_tenants, user_factory, tenant_membership_factory):
        a, b = two_tenants
        for tenant in two_tenants:
            CrudDemoItem.objects.create(tenant=tenant, name=tenant.name)
            tenant_membership_factory(tenant=tenant, user=user_factory(), is_accepted=True)
        with tenant_scope(a):
            assert list(CrudDemoItem.objects.values_list("name", flat=True)) == ["A"]
            assert list(Tenant.objects.values_list("name", flat=True)) == ["A"]
            assert TenantMembership.objects.count() == 1
            assert User.objects.values("email").count() == 1
            assert CrudDemoItem.objects.update(name="x") == 1
        assert set(CrudDemoItem.objects.values_list("name", flat=True)) == {"x", "B"}

    def test_cannot_write_to_another_tenant(self, two_tenants):
        a, b = two_tenants
        with pytest.raises(DatabaseError, match="row-level security"), transaction.atomic(), tenant_scope(a):
            CrudDemoItem.objects.create(tenant=b, name="x")

    @pytest.mark.parametrize(
        "sql",
        ["SELECT password FROM users_user", "SELECT otp_base32 FROM users_user", "SELECT * FROM developers_apikey"],
    )
    def test_secrets_are_out_of_reach(self, tenant, sql):
        with pytest.raises(DatabaseError, match="permission denied"), transaction.atomic(), tenant_scope(tenant):
            with connection.cursor() as cursor:
                cursor.execute(sql)

    def test_role_is_restored(self, tenant):
        def role():
            with connection.cursor() as cursor:
                cursor.execute("SELECT current_user, current_setting('app.tenant_id', true)")
                return cursor.fetchone()

        before = role()[0]
        with tenant_scope(tenant):
            assert role() == ("app_tenant", str(int(tenant.pk)))
        assert role() == (before, "")
        with pytest.raises(ZeroDivisionError):
            with tenant_scope(tenant):
                1 / 0
        assert role()[0] == before
