"""
JWT token generation utilities.
"""

from typing import Optional

from rest_framework.exceptions import PermissionDenied
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.token_blacklist.models import OutstandingToken, BlacklistedToken

# Set when the session was opened with a second factor: one-time code, or passkey protected by a PIN or biometrics
MFA_CLAIM = "mfa"


def create_jwt_tokens(
    user, session_id: Optional[str] = None, auth_method: str = 'password', is_mfa: bool = False
) -> dict:
    """
    Create JWT access and refresh tokens for a user.

    Args:
        user: The user to create tokens for
        session_id: Optional session ID to include in the token for session tracking
        auth_method: How the user authenticated ('password', 'passkey' or 'sso')
        is_mfa: Whether a second factor was checked for this session

    Returns:
        Dict with 'access', 'refresh' token strings, and 'session_id' if provided
    """
    if not user.is_active:
        # The token would be refused now, but it would start to work if the account were reactivated
        raise ValueError("This account is disabled.")

    refresh = RefreshToken.for_user(user)

    refresh['auth_method'] = auth_method
    refresh[MFA_CLAIM] = is_mfa

    if session_id:
        refresh["session_id"] = session_id

    result = {
        "access": str(refresh.access_token),
        "refresh": str(refresh),
    }

    if session_id:
        result["session_id"] = session_id

    return result


def get_auth_method_from_token(request) -> str:
    """
    Extract auth_method from the current request's JWT token.

    Returns 'password' if the claim is missing (backward compatibility).
    """
    try:
        if hasattr(request, 'auth') and request.auth:
            return request.auth.get('auth_method', 'password')
    except (AttributeError, TypeError):
        pass
    return 'password'


def is_mfa_session(request) -> bool:
    """Whether this very session was opened with a second factor. The settings of the account do not prove it."""
    token = getattr(request, "auth", None)
    return bool(token) and hasattr(token, "get") and token.get(MFA_CLAIM) is True


def check_can_change_sign_in(request) -> None:
    """
    SECURITY: Once two-factor authentication is on, only a session opened with it can change the ways to sign in.

    Otherwise a stolen session or an identity provider could add a passkey, or replace the code generator, and make
    itself a second factor.
    """
    if request.user.has_otp and not is_mfa_session(request):
        raise PermissionDenied(
            "Sign out, then sign in again with your two-factor authentication to change this.", code="mfa_required"
        )


def get_session_id_from_token(request) -> Optional[str]:
    """
    Extract session_id from the current request's JWT token.

    Args:
        request: The HTTP request object

    Returns:
        The session_id from the token, or None if not present
    """
    try:
        if hasattr(request, "auth") and request.auth:
            return request.auth.get("session_id")
    except (AttributeError, TypeError):
        pass
    return None


def blacklist_user_tokens(user):
    """
    Blacklist all outstanding tokens for a user.

    Args:
        user: The user whose tokens should be blacklisted
    """
    # Get all outstanding tokens for the user
    outstanding_tokens = OutstandingToken.objects.filter(user=user)

    # Blacklist each token
    for token in outstanding_tokens:
        BlacklistedToken.objects.get_or_create(token=token)
