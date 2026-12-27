import pytest
from django.apps import apps
from django.db import DatabaseError, connection, transaction
from graphql_relay import to_global_id

from apps.demo.models import CrudDemoItem
from apps.multitenancy.constants import TenantUserRole
from apps.multitenancy.models import invalidate_user_permissions_cache
from apps.multitenancy.models import Tenant
from common.rls import tenant_guard

pytestmark = pytest.mark.django_db

# Tables with a foreign key to Tenant that are not isolated, and why
EXCEPTIONS = {"djstripe_customer": "dj-stripe creates the customer before it links it to the tenant"}


def role():
    with connection.cursor() as cursor:
        cursor.execute("SELECT current_user, coalesce(current_setting('app.tenant_id', true), '')")
        return cursor.fetchone()


def test_every_tenant_table_is_isolated():
    """A new model with a foreign key to Tenant must come with EnableTenantIsolation in its migration."""
    expected = {
        model._meta.db_table
        for model in apps.get_models()
        for field in model._meta.concrete_fields
        if field.is_relation and field.related_model is Tenant
    }
    with connection.cursor() as cursor:
        cursor.execute("SELECT tablename FROM pg_policies WHERE policyname = 'tenant_guard'")
        isolated = {row[0] for row in cursor.fetchall()}
    assert expected - isolated - EXCEPTIONS.keys() == set()


@pytest.fixture
def two_tenants(tenant_factory):
    tenants = tenant_factory(name="A"), tenant_factory(name="B")
    for tenant in tenants:
        CrudDemoItem.objects.create(tenant=tenant, name=tenant.name)
    return tenants


def test_guard_hides_other_tenants(two_tenants):
    a, b = two_tenants
    with tenant_guard(a):
        assert list(CrudDemoItem.objects.values_list("name", flat=True)) == ["A"]
        assert list(Tenant.objects.values_list("name", flat=True)) == ["A"]
        assert CrudDemoItem.objects.filter(tenant=b).update(name="x") == 0
        with pytest.raises(DatabaseError, match="row-level security"), transaction.atomic():
            CrudDemoItem.objects.create(tenant=b, name="x")
    assert CrudDemoItem.objects.count() == 2


def test_role_is_restored_after_an_error(two_tenants):
    before = role()
    with pytest.raises(ZeroDivisionError), tenant_guard(two_tenants[0]):
        assert role() == ("app_guard", str(int(two_tenants[0].pk)))
        1 / 0
    assert role() == before


class TestGraphQL:
    QUERY = "query($id: ID!) { allCrudDemoItems(tenantId: $id, first: 10) { edges { node { name } } } }"

    def run(self, client, user, tenant):
        client.force_authenticate(user)
        return client.query(self.QUERY, variable_values={"id": to_global_id("TenantType", tenant.pk)})

    def test_resolver_without_filter_does_not_leak(
        self, two_tenants, graphene_client, user, tenant_membership_factory, mocker
    ):
        """The very mistake that the guard exists for."""
        a, _ = two_tenants
        tenant_membership_factory(tenant=a, user=user, role=TenantUserRole.OWNER, is_accepted=True)
        everything = CrudDemoItem.objects.all()
        mocker.patch.object(CrudDemoItem.objects, "filter", return_value=everything)
        result = self.run(graphene_client, user, a)
        assert "errors" not in result, result
        assert [edge["node"]["name"] for edge in result["data"]["allCrudDemoItems"]["edges"]] == ["A"]
        assert role()[1] == ""

    def test_outsider_is_still_refused(self, two_tenants, graphene_client, user, tenant_membership_factory):
        a, b = two_tenants
        tenant_membership_factory(tenant=a, user=user, role=TenantUserRole.OWNER, is_accepted=True)
        assert self.run(graphene_client, user, b)["errors"][0]["message"] == "permission_denied"

    def test_removed_rights_stop_at_once(self, two_tenants, graphene_client, user, tenant_membership_factory):
        a, _ = two_tenants
        membership = tenant_membership_factory(tenant=a, user=user, role=TenantUserRole.OWNER, is_accepted=True)
        assert "errors" not in self.run(graphene_client, user, a)

        membership.membership_roles.all().delete()
        invalidate_user_permissions_cache(user.id, a.pk)

        assert self.run(graphene_client, user, a)["errors"]
