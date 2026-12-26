import pytest
from django.core.management import CommandError, call_command

from apps.multitenancy.models import Tenant
from apps.users.models import User

pytestmark = pytest.mark.django_db


def test_creates_the_same_organization_every_time(settings):
    settings.ENVIRONMENT_NAME = "local"

    call_command("seed_demo", password="a-demo-password")
    call_command("seed_demo", password="a-demo-password")

    tenant = Tenant.objects.get(name="Atelier Lumen")
    assert tenant.user_memberships.count() == 6
    assert User.objects.get(email="claire.moreau@atelier-lumen.example").check_password("a-demo-password")


@pytest.mark.parametrize("environment", ["production", ""])
def test_is_refused_outside_of_development(settings, environment):
    settings.ENVIRONMENT_NAME = environment

    with pytest.raises(CommandError):
        call_command("seed_demo", password="a-demo-password")

    assert not User.objects.exists()
