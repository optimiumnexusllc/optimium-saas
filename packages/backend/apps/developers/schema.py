import graphene
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from django.utils import timezone
from graphene_django import DjangoObjectType
from rest_framework.exceptions import NotFound, PermissionDenied

from apps.multitenancy.constants import ActionType
from apps.multitenancy.models import Tenant
from common.acl import policies
from common.action_logging.service import log_action
from common.graphql.acl.decorators import permission_classes, requires
from common.graphql.exceptions import GraphQlValidationError

from . import constants, models, serializers
from .services import webhooks


class ApiKeyType(DjangoObjectType):
    id = graphene.ID(required=True)
    scopes = graphene.List(graphene.NonNull(graphene.String), required=True)
    created_by_email = graphene.String()

    class Meta:
        model = models.ApiKey
        fields = ("name", "key_prefix", "created_at", "expires_at", "revoked_at", "last_used_at")

    @staticmethod
    def resolve_created_by_email(root, info):
        return root.created_by.email if root.created_by else None


class WebhookEndpointType(DjangoObjectType):
    id = graphene.ID(required=True)
    events = graphene.List(graphene.NonNull(graphene.String), required=True)

    class Meta:
        model = models.WebhookEndpoint
        fields = ("url", "is_active", "created_at")


class WebhookDeliveryType(DjangoObjectType):
    id = graphene.ID(required=True)
    status = graphene.String(required=True)
    endpoint_url = graphene.String(required=True)

    class Meta:
        model = models.WebhookDelivery
        fields = ("event_type", "attempts", "response_status", "error", "created_at", "next_attempt_at")
        convert_choices_to_enum = False

    @staticmethod
    def resolve_endpoint_url(root, info):
        return root.endpoint.url


def _tenant(info) -> Tenant:
    # Resolved by TenantUserRoleMiddleware, which checks the membership and the SSO policy
    tenant = info.context.tenant
    if not tenant:
        raise PermissionDenied("Tenant context is required for this operation")
    return tenant


def _validated(serializer_class, data):
    serializer = serializer_class(data=data)
    serializer.is_valid(raise_exception=True)
    return serializer.validated_data


def _get(queryset, pk):
    try:
        instance = queryset.filter(pk=pk).first()
    except (TypeError, ValueError, DjangoValidationError):
        instance = None
    if instance is None:
        raise NotFound()
    return instance


def _log(info, tenant, action_type, instance, name, entity_type):
    log_action(
        tenant_id=tenant.pk,
        action_type=action_type,
        entity_type=entity_type,
        entity_id=str(instance.pk),
        entity_name=name,
        actor_user=info.context.user,
    )


def _check_limit(tenant, queryset, limit, message):
    # Locks the tenant so that parallel requests cannot exceed the limit
    Tenant.objects.select_for_update().get(pk=tenant.pk)
    if queryset.count() >= limit:
        raise GraphQlValidationError({"nonFieldErrors": [message]})


@permission_classes(policies.IsTenantMemberAccess)
class Query(graphene.ObjectType):
    api_keys = graphene.List(graphene.NonNull(ApiKeyType), tenant_id=graphene.ID(required=True), required=True)
    webhook_endpoints = graphene.List(
        graphene.NonNull(WebhookEndpointType), tenant_id=graphene.ID(required=True), required=True
    )
    webhook_deliveries = graphene.List(
        graphene.NonNull(WebhookDeliveryType),
        tenant_id=graphene.ID(required=True),
        required=True,
        description="The 50 most recent deliveries",
    )

    @staticmethod
    @permission_classes(requires(constants.MANAGE_PERMISSION))
    def resolve_api_keys(root, info, **kwargs):
        return models.ApiKey.objects.filter(tenant=_tenant(info), revoked_at__isnull=True).select_related("created_by")

    @staticmethod
    @permission_classes(requires(constants.MANAGE_PERMISSION))
    def resolve_webhook_endpoints(root, info, **kwargs):
        return models.WebhookEndpoint.objects.filter(tenant=_tenant(info))

    @staticmethod
    @permission_classes(requires(constants.MANAGE_PERMISSION))
    def resolve_webhook_deliveries(root, info, **kwargs):
        return models.WebhookDelivery.objects.filter(endpoint__tenant=_tenant(info)).select_related("endpoint")[:50]


class CreateApiKeyMutation(graphene.Mutation):
    class Arguments:
        tenant_id = graphene.ID(required=True)
        name = graphene.String(required=True)
        scopes = graphene.List(graphene.NonNull(graphene.String), required=True)
        expires_in_days = graphene.Int()

    api_key = graphene.Field(ApiKeyType)
    raw_key = graphene.String(description="Shown only once")

    @classmethod
    @transaction.atomic
    def mutate(cls, root, info, tenant_id, **data):
        tenant = _tenant(info)
        data = _validated(serializers.CreateApiKeySerializer, data)
        _check_limit(
            tenant,
            models.ApiKey.objects.usable().filter(tenant=tenant),
            constants.MAX_ACTIVE_API_KEYS,
            "This organization has reached its limit of API keys.",
        )
        api_key, raw_key = models.ApiKey.issue(tenant=tenant, created_by=info.context.user, **data)
        _log(info, tenant, ActionType.CREATE, api_key, api_key.name, "api_key")
        return cls(api_key=api_key, raw_key=raw_key)


class RevokeApiKeyMutation(graphene.Mutation):
    class Arguments:
        tenant_id = graphene.ID(required=True)
        id = graphene.ID(required=True)

    ok = graphene.Boolean()

    @classmethod
    def mutate(cls, root, info, tenant_id, id):
        tenant = _tenant(info)
        api_key = _get(models.ApiKey.objects.filter(tenant=tenant, revoked_at__isnull=True), id)
        api_key.revoked_at = timezone.now()
        api_key.save(update_fields=["revoked_at", "updated_at"])
        _log(info, tenant, ActionType.REVOKE, api_key, api_key.name, "api_key")
        return cls(ok=True)


class CreateWebhookEndpointMutation(graphene.Mutation):
    class Arguments:
        tenant_id = graphene.ID(required=True)
        url = graphene.String(required=True)
        events = graphene.List(graphene.NonNull(graphene.String), required=True)

    webhook_endpoint = graphene.Field(WebhookEndpointType)
    secret = graphene.String(description="Signing secret, shown only once")

    @classmethod
    @transaction.atomic
    def mutate(cls, root, info, tenant_id, **data):
        tenant = _tenant(info)
        data = _validated(serializers.WebhookEndpointSerializer, data)
        _check_limit(
            tenant,
            models.WebhookEndpoint.objects.filter(tenant=tenant),
            constants.MAX_WEBHOOK_ENDPOINTS,
            "This organization has reached its limit of webhooks.",
        )
        endpoint = models.WebhookEndpoint(tenant=tenant, **data)
        endpoint.secret = webhooks.generate_secret()
        endpoint.save()
        _log(info, tenant, ActionType.CREATE, endpoint, endpoint.url, "webhook_endpoint")
        return cls(webhook_endpoint=endpoint, secret=endpoint.secret)


class SetWebhookEndpointActiveMutation(graphene.Mutation):
    class Arguments:
        tenant_id = graphene.ID(required=True)
        id = graphene.ID(required=True)
        is_active = graphene.Boolean(required=True)

    webhook_endpoint = graphene.Field(WebhookEndpointType)

    @classmethod
    def mutate(cls, root, info, tenant_id, id, is_active):
        tenant = _tenant(info)
        endpoint = _get(models.WebhookEndpoint.objects.filter(tenant=tenant), id)
        endpoint.is_active = is_active
        endpoint.save(update_fields=["is_active", "updated_at"])
        action = ActionType.ACTIVATE if is_active else ActionType.DEACTIVATE
        _log(info, tenant, action, endpoint, endpoint.url, "webhook_endpoint")
        return cls(webhook_endpoint=endpoint)


class DeleteWebhookEndpointMutation(graphene.Mutation):
    class Arguments:
        tenant_id = graphene.ID(required=True)
        id = graphene.ID(required=True)

    ok = graphene.Boolean()

    @classmethod
    def mutate(cls, root, info, tenant_id, id):
        tenant = _tenant(info)
        endpoint = _get(models.WebhookEndpoint.objects.filter(tenant=tenant), id)
        _log(info, tenant, ActionType.DELETE, endpoint, endpoint.url, "webhook_endpoint")
        endpoint.delete()
        return cls(ok=True)


class SendTestWebhookMutation(graphene.Mutation):
    class Arguments:
        tenant_id = graphene.ID(required=True)
        id = graphene.ID(required=True)

    ok = graphene.Boolean()

    @classmethod
    def mutate(cls, root, info, tenant_id, id):
        endpoint = _get(models.WebhookEndpoint.objects.filter(tenant=_tenant(info), is_active=True), id)
        webhooks.create_delivery(endpoint, constants.TEST_EVENT, {"message": "It works!"})
        return cls(ok=True)


class RetryWebhookDeliveryMutation(graphene.Mutation):
    class Arguments:
        tenant_id = graphene.ID(required=True)
        id = graphene.ID(required=True)

    ok = graphene.Boolean()

    @classmethod
    def mutate(cls, root, info, tenant_id, id):
        deliveries = models.WebhookDelivery.objects.filter(
            endpoint__tenant=_tenant(info), status=constants.DeliveryStatus.FAILED
        )
        webhooks.retry(_get(deliveries, id))
        return cls(ok=True)


_manage = permission_classes(requires(constants.MANAGE_PERMISSION))


@permission_classes(policies.IsTenantMemberAccess)
class Mutation(graphene.ObjectType):
    create_api_key = _manage(CreateApiKeyMutation.Field())
    revoke_api_key = _manage(RevokeApiKeyMutation.Field())
    create_webhook_endpoint = _manage(CreateWebhookEndpointMutation.Field())
    set_webhook_endpoint_active = _manage(SetWebhookEndpointActiveMutation.Field())
    delete_webhook_endpoint = _manage(DeleteWebhookEndpointMutation.Field())
    send_test_webhook = _manage(SendTestWebhookMutation.Field())
    retry_webhook_delivery = _manage(RetryWebhookDeliveryMutation.Field())
