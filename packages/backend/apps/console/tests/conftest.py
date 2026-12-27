import pytest
from django.contrib.auth.models import Group

from common.acl.helpers import CommonGroups


@pytest.fixture
def make_operator():
    def make_operator(user):
        user.groups.add(Group.objects.get_or_create(name=CommonGroups.Admin)[0])
        return user

    return make_operator


@pytest.fixture
def operator_user(user_factory, make_operator):
    return make_operator(user_factory(otp_enabled=True, otp_verified=True))


@pytest.fixture
def sign_in(graphene_client):
    def sign_in(user, is_mfa=True):
        graphene_client.force_authenticate(user)
        graphene_client.execute_options["context_value"].auth = {"mfa": is_mfa}
        return graphene_client

    return sign_in
