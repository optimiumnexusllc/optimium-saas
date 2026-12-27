"""Every field of the API must go through a permission check, however it is declared."""

import graphene
import pytest
from rest_framework.permissions import BasePermission

from common.graphql.acl import permission_classes
from common.graphql.acl.wrappers import wraps_resolver_function
from config.schema import schema

pytestmark = pytest.mark.django_db

CHECK = wraps_resolver_function(lambda root, info: None, perms=[]).__code__


def is_checked(root, name, field):
    resolver = field.resolver or getattr(root, f"resolve_{name}", None)
    while resolver is not None:
        if getattr(resolver, "__code__", None) is CHECK:
            return True
        resolver = getattr(resolver, "__wrapped__", None)
    return False


@pytest.mark.parametrize("name", ["query", "mutation"])
def test_every_field_checks_permissions(name):
    root = getattr(schema, name)
    unchecked = [name for name, field in root._meta.fields.items() if not is_checked(root, name, field)]

    assert unchecked == []


def test_list_keeps_the_permissions_of_its_class():
    class Nobody(BasePermission):
        def has_permission(self, request, view):
            return False

    @permission_classes(Nobody)
    class SecretQuery(graphene.ObjectType):
        secrets = graphene.List(graphene.String)

        @staticmethod
        def resolve_secrets(root, info):
            return ["secret"]

    class Query(SecretQuery, graphene.ObjectType):
        pass

    result = graphene.Schema(query=Query).execute("{ secrets }", context_value={})

    assert result.data == {"secrets": None}
    assert result.errors[0].message == "permission_denied"
