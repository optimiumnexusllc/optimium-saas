import pytest
from django.utils import timezone
from graphql_relay import to_global_id

from apps.multitenancy.constants import TenantUserRole
from apps.sso.models import SSOUserLink, VerifiedDomain
from apps.sso.services import domains
from apps.sso.services.provisioning import JITProvisioningService
from apps.sso.services.scim import SCIMError, SCIMService
from apps.users.models import User

pytestmark = pytest.mark.django_db

DOMAIN = "victim.example"
EMAIL = f"ceo@{DOMAIN}"


@pytest.fixture(autouse=True)
def domain_verification_on(settings, domain_verification_off):
    settings.SSO_REQUIRE_VERIFIED_DOMAIN = True


@pytest.fixture
def dns_records(mocker):
    records = {}
    mocker.patch.object(domains, "_read_txt_records", side_effect=lambda name: records.get(name, []))
    return records


def verify(tenant, domain=DOMAIN):
    VerifiedDomain.objects.create(tenant=tenant, domain=domain, verified_at=timezone.now())


def sign_in(connection, email=EMAIL):
    return JITProvisioningService(connection).provision_or_update_user(idp_user_id="idp-1", email=email)


class TestIdentityProviderIsOnlyTrustedForVerifiedDomains:
    @pytest.mark.parametrize("allowed_domains", [[], [DOMAIN]])
    def test_tenant_cannot_open_the_account_of_a_stranger(
        self, tenant_sso_connection_factory, user_factory, allowed_domains
    ):
        user_factory(email=EMAIL)
        connection = tenant_sso_connection_factory(allowed_domains=allowed_domains)

        with pytest.raises(ValueError, match="has not verified"):
            sign_in(connection)

        assert not SSOUserLink.objects.exists()

    def test_tenant_cannot_reserve_an_address_of_a_foreign_domain(self, tenant_sso_connection_factory):
        with pytest.raises(ValueError, match="has not verified"):
            sign_in(tenant_sso_connection_factory())

        assert not User.objects.filter(email=EMAIL).exists()

    def test_domain_verified_by_another_tenant_does_not_count(self, tenant_sso_connection_factory, tenant_factory):
        verify(tenant_factory())

        with pytest.raises(ValueError, match="has not verified"):
            sign_in(tenant_sso_connection_factory())

    def test_owner_of_the_domain_signs_its_users_in(self, tenant_sso_connection_factory, user_factory):
        user = user_factory(email=EMAIL, is_confirmed=True)
        user.set_password("my-own-password")
        user.save()
        connection = tenant_sso_connection_factory()
        verify(connection.tenant)

        signed_in, _, is_new = sign_in(connection)

        assert signed_in == user
        assert not is_new
        user.refresh_from_db()
        assert user.check_password("my-own-password")

    def test_credentials_of_an_unconfirmed_account_are_removed(self, tenant_sso_connection_factory, user_factory):
        user = user_factory(email=EMAIL, is_confirmed=False)
        connection = tenant_sso_connection_factory()
        verify(connection.tenant)

        sign_in(connection)

        user.refresh_from_db()
        assert user.is_confirmed
        assert not user.has_usable_password()

    def test_scim_cannot_link_a_stranger(self, scim_token_factory, user_factory):
        user_factory(email=EMAIL)

        with pytest.raises(SCIMError, match="has not verified"):
            SCIMService(scim_token_factory()).create_user({"userName": EMAIL})

        assert not SSOUserLink.objects.exists()

    def test_discovery_ignores_connections_that_do_not_own_the_domain(
        self, graphene_client, tenant_sso_connection_factory
    ):
        connection = tenant_sso_connection_factory(status="active", allowed_domains=[DOMAIN])
        query = "query($email: String!) { ssoDiscover(email: $email) { ssoAvailable } }"

        def discover():
            return graphene_client.query(query, variable_values={"email": EMAIL})["data"]["ssoDiscover"]["ssoAvailable"]

        assert discover() is False
        verify(connection.tenant)
        assert discover() is True


class TestVerifyDomain:
    MUTATION = """
        mutation($tenantId: ID!, $domain: String!) {
          verifySsoDomain(tenantId: $tenantId, domain: $domain) {
            ssoDomain { domain isVerified recordName recordValue }
          }
        }
    """

    @pytest.fixture
    def connection(self, tenant_sso_connection_factory):
        return tenant_sso_connection_factory(allowed_domains=[DOMAIN])

    @pytest.fixture
    def execute(self, connection, graphene_client, user_factory, tenant_membership_factory):
        def execute(domain=DOMAIN, role=TenantUserRole.OWNER):
            user = user_factory()
            tenant_membership_factory(user=user, tenant=connection.tenant, role=role, is_accepted=True)
            graphene_client.force_authenticate(user)
            variables = {"tenantId": to_global_id("TenantType", connection.tenant.id), "domain": domain}
            return graphene_client.mutate(self.MUTATION, variable_values=variables)

        return execute

    def test_record_of_the_tenant_proves_the_ownership(self, execute, connection, dns_records):
        result = execute()["data"]["verifySsoDomain"]["ssoDomain"]
        assert result["isVerified"] is False
        assert result["recordName"] == f"_sso-verification.{DOMAIN}"

        dns_records[result["recordName"]] = ["v=spf1 -all", result["recordValue"]]

        assert execute()["data"]["verifySsoDomain"]["ssoDomain"]["isVerified"] is True
        assert domains.is_trusted_for_email(connection.tenant, EMAIL.upper())
        assert not domains.is_trusted_for_email(connection.tenant, f"x@sub.{DOMAIN}")

    def test_record_of_another_tenant_proves_nothing(self, execute, tenant_factory, dns_records):
        dns_records[domains.get_record_name(DOMAIN)] = [domains.get_record_value(tenant_factory(), DOMAIN)]

        assert execute()["data"]["verifySsoDomain"]["ssoDomain"]["isVerified"] is False

    def test_domain_must_be_configured_on_a_connection(self, execute, dns_records):
        assert "errors" in execute(domain="other.example")

    def test_member_cannot_verify(self, execute, dns_records):
        assert "errors" in execute(role=TenantUserRole.MEMBER)
