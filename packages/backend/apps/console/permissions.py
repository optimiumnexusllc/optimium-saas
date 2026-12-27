from rest_framework.permissions import BasePermission

from apps.users.jwt import is_mfa_session
from common.acl.helpers import CommonGroups


def is_operator(user) -> bool:
    return bool(user and user.is_authenticated and user.is_active and user.has_group(CommonGroups.Admin))


class IsOperator(BasePermission):
    """
    Operator of the platform, in a session opened with a second factor.

    SECURITY: two-factor authentication must be on, otherwise a stolen password could turn it on. That is not enough
    either: a session opened before, or by the identity provider of an organization, has not proven it.
    """

    def has_permission(self, request, view) -> bool:
        user = getattr(request, "user", None)
        return is_operator(user) and user.has_otp and is_mfa_session(request)
