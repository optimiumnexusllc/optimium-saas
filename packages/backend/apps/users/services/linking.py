from django.db import transaction

from .. import jwt


@transaction.atomic
def take_over_unconfirmed_account(user) -> None:
    """
    Give an account to the owner of its e-mail address, who has just proven it through an identity provider.

    Anybody can sign up with the address of somebody else. As long as the address is not confirmed, the credentials of
    the account may belong to that person: they are all removed before the real owner gets in.
    """
    if user.is_confirmed:
        return
    user.set_unusable_password()
    user.otp_enabled = False
    user.otp_verified = False
    user.otp_base32 = ""
    user.otp_auth_url = ""
    user.is_confirmed = True
    user.save()
    user.passkeys.all().delete()
    user.sso_sessions.all().delete()
    jwt.blacklist_user_tokens(user)


def secure_unconfirmed_account(user=None, is_new=False, social=None, *args, **kwargs):
    """Step of the social login pipeline, between ``associate_by_email`` and ``create_user``."""
    if user and not social:
        take_over_unconfirmed_account(user)
