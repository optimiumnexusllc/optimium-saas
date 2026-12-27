import pytest

from apps.finances import constants
from apps.finances.constants import PAID_PERMISSIONS
from apps.multitenancy.constants import TenantUserRole
from apps.multitenancy.models import Permission, user_has_permission

pytestmark = pytest.mark.django_db


@pytest.fixture
def owner(user_factory, tenant_factory, tenant_membership_factory):
    user, tenant = user_factory(), tenant_factory()
    tenant_membership_factory(user=user, tenant=tenant, role=TenantUserRole.OWNER, is_accepted=True)
    return user, tenant


def test_paid_permissions_exist():
    assert Permission.objects.filter(code__in=PAID_PERMISSIONS).count() == len(PAID_PERMISSIONS)


@pytest.mark.parametrize("plan,is_allowed", [("free", False), ("monthly", True), (None, True)])
def test_free_plan_holds_back_what_the_website_sells(owner, mocker, settings, plan, is_allowed, request):
    user, tenant = owner
    settings.STRIPE_ENABLED = True
    if plan:
        price = request.getfixturevalue(f"{plan}_plan_price")
        schedule = request.getfixturevalue("subscription_schedule_factory")
        schedule(phases=[{"items": [{"price": price.id}]}], customer__subscriber=tenant)

    assert user_has_permission(user, tenant, "developers.manage") is is_allowed
    assert user_has_permission(user, tenant, "members.view")


def test_new_amount_becomes_the_current_price(monthly_plan_price, price_factory):
    from apps.finances.models import Price

    old = price_factory(product=monthly_plan_price.product, unit_amount=10, currency="usd")
    Price.objects.filter(pk=old.pk).update(created="2020-01-01T00:00:00Z")

    assert Price.objects.get_by_plan(constants.MONTHLY_PLAN).pk == monthly_plan_price.pk
