import pytest
from django.core.management import CommandError, call_command

from apps.console.models import OperatorAction
from apps.console.permissions import is_operator

pytestmark = pytest.mark.django_db


def test_adds_and_removes_an_operator(user_factory):
    user = user_factory(is_confirmed=True, otp_enabled=True, otp_verified=True)

    call_command("operator", "add", user.email)
    assert is_operator(user)
    call_command("operator", "remove", user.email)
    assert not is_operator(user)
    assert OperatorAction.objects.count() == 2


@pytest.mark.parametrize(
    "account,message",
    [
        ({"is_confirmed": True}, "two-factor"),
        ({"is_confirmed": False, "otp_enabled": True, "otp_verified": True}, "confirmed"),
        ({"is_confirmed": True, "is_active": False, "otp_enabled": True, "otp_verified": True}, "active"),
    ],
)
def test_refuses_a_weak_account(user_factory, account, message):
    user = user_factory(**account)

    with pytest.raises(CommandError, match=message):
        call_command("operator", "add", user.email)

    assert not is_operator(user)
