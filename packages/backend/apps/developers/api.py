"""
Public REST API, authenticated with an API key.

To expose a new resource: subclass TenantApiView, set ``scopes``, add the route in urls.py, and grant its table to
the ``app_tenant`` role in a migration.
"""

from datetime import timedelta

from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import serializers
from rest_framework.authentication import BaseAuthentication, get_authorization_header
from rest_framework.exceptions import AuthenticationFailed
from rest_framework.pagination import LimitOffsetPagination
from rest_framework.permissions import BasePermission
from rest_framework.renderers import JSONRenderer
from rest_framework.response import Response
from rest_framework.throttling import SimpleRateThrottle
from rest_framework.views import APIView

from apps.demo.models import CrudDemoItem
from apps.multitenancy.models import Tenant, TenantMembership
from common.rls import tenant_scope

from .constants import ApiScope
from .models import ApiKey


class ApiKeyUser:
    """Stands for the key in ``request.user``: a key belongs to a tenant, not to a person."""

    is_authenticated = True
    is_anonymous = False
    pk = None
    id = None


class ApiKeyAuthentication(BaseAuthentication):
    def authenticate_header(self, request):
        return "Bearer"

    def authenticate(self, request):
        parts = get_authorization_header(request).split()
        if len(parts) != 2 or parts[0].lower() != b"bearer":
            return None
        try:
            raw_key = parts[1].decode("ascii")
        except UnicodeDecodeError as error:
            raise AuthenticationFailed("Invalid API key.") from error
        key = ApiKey.objects.usable().select_related("tenant").filter(key_hash=ApiKey.hash_key(raw_key)).first()
        if key is None:
            raise AuthenticationFailed("Invalid API key.")
        now = timezone.now()
        # At most one write per minute and per key
        if key.last_used_at is None or key.last_used_at < now - timedelta(minutes=1):
            ApiKey.objects.filter(pk=key.pk).update(last_used_at=now)
        return ApiKeyUser(), key


class HasApiScope(BasePermission):
    message = "This API key does not have the required scope."

    def has_permission(self, request, view):
        # A method without a declared scope is refused
        scope = view.scopes.get(request.method)
        return isinstance(request.auth, ApiKey) and scope is not None and scope in request.auth.scopes


class ApiKeyThrottle(SimpleRateThrottle):
    scope = "public_api"

    def get_cache_key(self, request, view):
        ident = f"key-{request.auth.pk}" if isinstance(request.auth, ApiKey) else self.get_ident(request)
        return self.cache_format % {"scope": self.scope, "ident": ident}


class Pagination(LimitOffsetPagination):
    default_limit = 50
    max_limit = 200


class TenantApiView(APIView):
    authentication_classes = [ApiKeyAuthentication]
    permission_classes = [HasApiScope]
    throttle_classes = [ApiKeyThrottle]
    renderer_classes = [JSONRenderer]
    scopes: dict = {}

    def scope(self):
        """Every query of a view goes inside this block: the database then enforces the tenant."""
        return tenant_scope(self.request.auth.tenant)

    def paginate(self, queryset, serialize):
        paginator = Pagination()
        with self.scope():
            page = paginator.paginate_queryset(queryset, self.request, view=self)
            results = [serialize(row) for row in page]
        return paginator.get_paginated_response(results)


class OrganizationView(TenantApiView):
    scopes = {"GET": ApiScope.ORGANIZATION_READ}

    def get(self, request):
        with self.scope():
            tenant = Tenant.objects.values("name", "slug", "created_at").get()
        return Response({"id": str(request.auth.tenant.pk), **tenant})


class MembersView(TenantApiView):
    scopes = {"GET": ApiScope.MEMBERS_READ}

    def get(self, request):
        members = (
            TenantMembership.objects.filter(tenant=request.auth.tenant, is_accepted=True, user__isnull=False)
            .order_by("pk")
            .values("pk", "role", "user__email", "invitation_accepted_at")
        )
        return self.paginate(
            members,
            lambda member: {
                "id": str(member["pk"]),
                "email": member["user__email"],
                "role": member["role"],
                "joined_at": member["invitation_accepted_at"],
            },
        )


class ItemSerializer(serializers.ModelSerializer):
    id = serializers.CharField(read_only=True)

    class Meta:
        model = CrudDemoItem
        fields = ("id", "name")


class ItemsView(TenantApiView):
    scopes = {"GET": ApiScope.ITEMS_READ, "POST": ApiScope.ITEMS_WRITE}

    def get(self, request):
        items = CrudDemoItem.objects.filter(tenant=request.auth.tenant).order_by("pk")
        return self.paginate(items, lambda item: ItemSerializer(item).data)

    def post(self, request):
        serializer = ItemSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        with self.scope():
            serializer.save(tenant=request.auth.tenant)
        return Response(serializer.data, status=201)


class ItemView(TenantApiView):
    scopes = {"GET": ApiScope.ITEMS_READ, "PATCH": ApiScope.ITEMS_WRITE, "DELETE": ApiScope.ITEMS_WRITE}

    def get_item(self, pk):
        return get_object_or_404(CrudDemoItem, pk=pk, tenant=self.request.auth.tenant)

    def get(self, request, pk):
        with self.scope():
            return Response(ItemSerializer(self.get_item(pk)).data)

    def patch(self, request, pk):
        with self.scope():
            serializer = ItemSerializer(self.get_item(pk), data=request.data, partial=True)
            serializer.is_valid(raise_exception=True)
            serializer.save()
        return Response(serializer.data)

    def delete(self, request, pk):
        with self.scope():
            self.get_item(pk).delete()
        return Response(status=204)
