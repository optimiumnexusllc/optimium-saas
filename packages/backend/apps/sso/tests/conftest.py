"""
The factories are registered in fixtures.py, which the main conftest.py loads.
"""

import pytest


@pytest.fixture(autouse=True)
def domain_verification_off(settings):
    """Most tests are not about the ownership of domains. test_domains.py turns the rule on, as in production."""
    settings.SSO_REQUIRE_VERIFIED_DOMAIN = False
