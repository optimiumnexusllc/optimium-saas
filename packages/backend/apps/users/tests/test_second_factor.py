import asyncio

import pyotp
import pytest
from django.conf import settings
from rest_framework_simplejwt.tokens import AccessToken, RefreshToken

from apps.users.jwt import MFA_CLAIM, create_jwt_tokens
from apps.users.utils import generate_otp_auth_token
from common.middleware import WebSocketOriginMiddleware

pytestmark = pytest.mark.django_db

CURRENT_USER = "{ currentUser { email } }"
VALIDATE = "mutation($input: ValidateOTPMutationInput!) { validateOtp(input: $input) { access } }"


def post(client, query, **variables):
    body = {"query": query, "variables": variables}
    return client.post("/api/graphql/", body, content_type="application/json")


def test_token_waiting_for_the_code_opens_nothing(client, user_factory):
    user = user_factory(otp_enabled=True, otp_verified=True)
    client.cookies[settings.ACCESS_TOKEN_COOKIE] = str(generate_otp_auth_token(user))

    assert post(client, CURRENT_USER).json()["data"]["currentUser"] is None


def test_access_token_does_not_replace_the_password_step(client, user_factory):
    secret = pyotp.random_base32()
    user = user_factory(otp_enabled=True, otp_verified=True, otp_base32=secret)
    client.cookies[settings.OTP_AUTH_TOKEN_COOKIE] = str(AccessToken.for_user(user))

    response = post(client, VALIDATE, input={"otpToken": pyotp.TOTP(secret).now()})

    assert response.json()["errors"]


def test_session_opened_with_a_code_keeps_its_proof_when_it_is_renewed(client, user_factory):
    secret = pyotp.random_base32()
    user = user_factory(otp_enabled=True, otp_verified=True, otp_base32=secret)
    client.cookies[settings.OTP_AUTH_TOKEN_COOKIE] = str(generate_otp_auth_token(user))

    response = post(client, VALIDATE, input={"otpToken": pyotp.TOTP(secret).now()})
    assert AccessToken(response.cookies[settings.ACCESS_TOKEN_COOKIE].value)[MFA_CLAIM] is True

    response = client.post("/api/auth/token-refresh/")
    assert AccessToken(response.cookies[settings.ACCESS_TOKEN_COOKIE].value)[MFA_CLAIM] is True


def test_renewing_an_ordinary_session_does_not_prove_a_second_factor(client, user_factory):
    # The second factor was turned on after this session was opened
    user = user_factory(otp_enabled=True, otp_verified=True)
    client.cookies[settings.REFRESH_TOKEN_COOKIE] = str(RefreshToken.for_user(user))

    response = client.post("/api/auth/token-refresh/")

    assert AccessToken(response.cookies[settings.ACCESS_TOKEN_COOKIE].value)[MFA_CLAIM] is False


@pytest.mark.parametrize(
    "origin,status",
    [("https://www.example.com", 403), ("null", 403), ("http://testserver", 200), ("http://localhost:3000", 200)],
)
def test_other_websites_cannot_use_the_session(client, settings, origin, status):
    settings.WEB_APP_URL = "http://localhost:3000"
    body = {"query": CURRENT_USER}

    response = client.post("/api/graphql/", body, content_type="application/json", headers={"origin": origin})

    assert response.status_code == status


@pytest.fixture
def user_with_code(user_factory):
    return user_factory(otp_enabled=True, otp_verified=True, otp_base32=pyotp.random_base32())


def sign_in(client, user, is_mfa):
    client.cookies[settings.ACCESS_TOKEN_COOKIE] = create_jwt_tokens(user, is_mfa=is_mfa)["access"]


SIGN_IN_CHANGES = [
    ("mutation { generateOtp(input: {}) { base32 } }", "generateOtp"),
    ('mutation { verifyOtp(input: {otpToken: "000000"}) { otpVerified } }', "verifyOtp"),
    ("mutation { disableOtp(input: {}) { ok } }", "disableOtp"),
    ('mutation { deletePasskey(input: {id: "VXNlclBhc3NrZXlUeXBlOjE="}) { deletedIds } }', "deletePasskey"),
]


@pytest.mark.parametrize("mutation,name", SIGN_IN_CHANGES)
def test_session_without_the_code_cannot_change_the_ways_to_sign_in(client, user_with_code, mutation, name):
    sign_in(client, user_with_code, is_mfa=False)

    response = post(client, mutation).json()

    assert "two-factor" in str(response["errors"])
    user_with_code.refresh_from_db()
    assert user_with_code.has_otp


@pytest.mark.parametrize("step", ["options", "verify"])
def test_session_without_the_code_cannot_add_a_passkey(client, user_with_code, step):
    sign_in(client, user_with_code, is_mfa=False)

    assert client.post(f"/api/sso/passkeys/register/{step}", {}, content_type="application/json").status_code == 403


def test_session_with_the_code_can_turn_it_off(client, user_with_code):
    sign_in(client, user_with_code, is_mfa=True)

    assert post(client, "mutation { disableOtp(input: {}) { ok } }").json()["data"]["disableOtp"]["ok"]


def test_disabled_account_gets_no_token(client, user_factory):
    user = user_factory(is_active=False)

    with pytest.raises(ValueError):
        create_jwt_tokens(user)
    client.cookies[settings.REFRESH_TOKEN_COOKIE] = str(RefreshToken.for_user(user))
    assert client.post("/api/auth/token-refresh/").status_code in (400, 401)


def test_form_of_another_website_cannot_use_the_session(client, user_factory):
    sign_in(client, user_factory(), is_mfa=False)

    response = client.post("/api/auth/logout/", {}, headers={"origin": "https://www.example.com"})

    assert response.status_code == 403


@pytest.mark.parametrize(
    "origin,is_accepted", [(b"https://www.example.com", False), (b"http://testserver", True), (None, True)]
)
def test_websocket_of_another_website_is_closed(origin, is_accepted):
    reached, sent = [], []

    async def application(scope, receive, send):
        reached.append(scope)

    async def send(message):
        sent.append(message)

    headers = [(b"host", b"testserver"), *([(b"origin", origin)] if origin else [])]
    asyncio.run(WebSocketOriginMiddleware(application)({"headers": headers}, None, send))

    assert bool(reached) is is_accepted
    assert bool(sent) is not is_accepted
