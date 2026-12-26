"""
Proof that a tenant owns an e-mail domain.

The administrator of a tenant chooses its identity provider, and that provider can claim any e-mail address. So an
identity provider is only believed for the domains that its tenant has proven to own, with a DNS record. Without this
rule, a tenant could open the account of a user of another tenant.
"""

import logging

import dns.exception
import dns.resolver
from django.conf import settings
from django.utils import timezone
from django.utils.crypto import constant_time_compare, salted_hmac

from ..models import VerifiedDomain

logger = logging.getLogger(__name__)

RECORD_PREFIX = "_sso-verification"
LOOKUP_TIMEOUT_SECONDS = 5


def normalize_domain(domain: str) -> str:
    return (domain or "").strip().rstrip(".").lower()


def get_record_name(domain: str) -> str:
    return f"{RECORD_PREFIX}.{normalize_domain(domain)}"


def get_record_value(tenant, domain: str) -> str:
    """The value is bound to the tenant: a record published for one tenant proves nothing for another."""
    message = f"{int(tenant.pk)}:{normalize_domain(domain)}"
    return f"sso-verification={salted_hmac('apps.sso.domains', message, algorithm='sha256').hexdigest()}"


def _read_txt_records(name: str) -> list[str]:
    try:
        answer = dns.resolver.resolve(name, "TXT", lifetime=LOOKUP_TIMEOUT_SECONDS)
    except (dns.exception.DNSException, ValueError) as error:
        logger.info("TXT lookup of %s failed: %s", name, error)
        return []
    return [b"".join(record.strings).decode("utf-8", "replace") for record in answer]


def verify_domain(tenant, domain: str) -> bool:
    """Look for the DNS record of the tenant and remember the domain when the record is there."""
    domain = normalize_domain(domain)
    expected = get_record_value(tenant, domain)
    if not any(constant_time_compare(value.strip(), expected) for value in _read_txt_records(get_record_name(domain))):
        return False
    VerifiedDomain.objects.update_or_create(tenant=tenant, domain=domain, defaults={"verified_at": timezone.now()})
    return True


def get_verified_domains(tenant) -> set[str]:
    return set(VerifiedDomain.objects.filter(tenant=tenant).values_list("domain", flat=True))


def is_trusted_for_email(tenant, email: str) -> bool:
    """Whether the identity provider of the tenant may speak for this address."""
    if not settings.SSO_REQUIRE_VERIFIED_DOMAIN:
        return True
    _, separator, domain = (email or "").rpartition("@")
    return bool(separator) and VerifiedDomain.objects.filter(tenant=tenant, domain=normalize_domain(domain)).exists()
