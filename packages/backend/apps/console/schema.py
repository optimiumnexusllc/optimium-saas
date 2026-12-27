from datetime import timedelta

import graphene
from django.db.models import Count, Q
from django.db.models.functions import Collate
from django.utils import timezone
from graphql import GraphQLError

from apps.multitenancy.constants import TenantType
from apps.multitenancy.models import Tenant, TenantMembership
from apps.users.jwt import is_mfa_session
from apps.users.models import User
from common.acl.helpers import CommonGroups
from common.acl.policies import IsAuthenticatedFullAccess
from common.graphql.acl.decorators import permission_classes

from .constants import MAX_PAGE_SIZE
from .models import ContactMessage, OperatorAction
from .permissions import IsOperator, is_operator
from .services import health, operators, statistics

# The arguments are named organizationId, and never tenantId: TenantUserRoleMiddleware would then look for a
# membership of the operator, and hide the other organizations.


class OperatorAccessType(graphene.ObjectType):
    is_operator = graphene.Boolean(required=True)
    has_strong_session = graphene.Boolean(required=True, description="The session was opened with a second factor")


class DailyCountType(graphene.ObjectType):
    day = graphene.String(required=True)
    count = graphene.Int(required=True)


class PlanCountType(graphene.ObjectType):
    plan = graphene.String(required=True)
    count = graphene.Int(required=True)


class ServiceStatusType(graphene.ObjectType):
    name = graphene.String(required=True)
    status = graphene.String(required=True, description="ok, warning or error")
    value = graphene.Int(required=True)


class OperatorOverviewType(graphene.ObjectType):
    organization_count = graphene.Int(required=True)
    suspended_organization_count = graphene.Int(required=True)
    user_count = graphene.Int(required=True)
    recent_user_count = graphene.Int(required=True, description="Signed up in the last 30 days")
    new_message_count = graphene.Int(required=True)
    signups = graphene.List(graphene.NonNull(DailyCountType), required=True)
    plans = graphene.List(graphene.NonNull(PlanCountType), required=True)


class OperatorMemberType(graphene.ObjectType):
    user_id = graphene.ID(required=True)
    email = graphene.String(required=True)
    role = graphene.String(required=True)


class OperatorOrganizationType(graphene.ObjectType):
    id = graphene.ID(required=True)
    name = graphene.String(required=True)
    is_personal = graphene.Boolean(required=True)
    created_at = graphene.DateTime(required=True)
    suspended_at = graphene.DateTime()
    owner_email = graphene.String(required=True)
    member_count = graphene.Int(required=True)
    plan = graphene.String()
    members = graphene.List(graphene.NonNull(OperatorMemberType), required=True)

    @staticmethod
    def resolve_is_personal(parent, info):
        return parent.type == TenantType.DEFAULT

    @staticmethod
    def resolve_owner_email(parent, info):
        return parent.creator.email

    @staticmethod
    def resolve_member_count(parent, info):
        if hasattr(parent, "member_count"):
            return parent.member_count
        return TenantMembership.objects.filter(tenant=parent, is_accepted=True).count()

    @staticmethod
    def resolve_plan(parent, info):
        if hasattr(parent, "plan"):
            return parent.plan
        return statistics.get_plans([parent.pk]).get(str(parent.pk))

    @staticmethod
    def resolve_members(parent, info):
        memberships = (
            TenantMembership.objects.filter(tenant=parent, is_accepted=True, user__isnull=False)
            .select_related("user")
            .order_by("user__email")[:MAX_PAGE_SIZE]
        )
        return [
            OperatorMemberType(user_id=str(item.user_id), email=item.user.email, role=item.role) for item in memberships
        ]


class OperatorUserType(graphene.ObjectType):
    id = graphene.ID(required=True)
    email = graphene.String(required=True)
    full_name = graphene.String(required=True)
    created_at = graphene.DateTime(required=True)
    is_active = graphene.Boolean(required=True)
    suspended_at = graphene.DateTime()
    is_confirmed = graphene.Boolean(required=True)
    has_two_factor = graphene.Boolean(required=True)
    is_operator = graphene.Boolean(required=True)

    @staticmethod
    def resolve_full_name(parent, info):
        profile = getattr(parent, "profile", None)
        return f"{profile.first_name} {profile.last_name}".strip() if profile else ""

    @staticmethod
    def resolve_created_at(parent, info):
        return parent.created

    @staticmethod
    def resolve_has_two_factor(parent, info):
        return parent.has_otp

    @staticmethod
    def resolve_is_operator(parent, info):
        return any(group.name == CommonGroups.Admin for group in parent.groups.all())


class OperatorActionEntryType(graphene.ObjectType):
    id = graphene.ID(required=True)
    created_at = graphene.DateTime(required=True)
    actor_email = graphene.String(required=True)
    action = graphene.String(required=True)
    target_label = graphene.String(required=True)
    reason = graphene.String(required=True)


class ContactMessageType(graphene.ObjectType):
    id = graphene.ID(required=True)
    created_at = graphene.DateTime(required=True)
    name = graphene.String(required=True)
    email = graphene.String(required=True)
    company = graphene.String(required=True)
    message = graphene.String(required=True)
    handled_at = graphene.DateTime()


def page_type(name, item_type):
    return type(
        name,
        (graphene.ObjectType,),
        {
            "total": graphene.Int(required=True),
            "items": graphene.List(graphene.NonNull(item_type), required=True),
        },
    )


OrganizationPage = page_type("OperatorOrganizationPage", OperatorOrganizationType)
UserPage = page_type("OperatorUserPage", OperatorUserType)
ActionPage = page_type("OperatorActionPage", OperatorActionEntryType)
MessagePage = page_type("ContactMessagePage", ContactMessageType)

PAGE_ARGUMENTS = {
    "offset": graphene.Int(default_value=0),
    "limit": graphene.Int(default_value=20),
}


def paginate(page, queryset, offset: int, limit: int):
    offset, limit = max(offset, 0), min(max(limit, 1), MAX_PAGE_SIZE)
    return page(total=queryset.count(), items=list(queryset[offset : offset + limit]))


def search_emails(queryset, term: str, *fields: str):
    """E-mail columns ignore the case with a collation that LIKE does not support: give it another one."""
    condition = Q()
    for index, field in enumerate(fields):
        if field.endswith("email"):
            queryset = queryset.annotate(**{f"_search_{index}": Collate(field, "C")})
            condition |= Q(**{f"_search_{index}__icontains": term})
        else:
            condition |= Q(**{f"{field}__icontains": term})
    return queryset.filter(condition)


@permission_classes(IsAuthenticatedFullAccess)
class Query(graphene.ObjectType):
    operator_access = graphene.Field(OperatorAccessType, required=True)

    @staticmethod
    def resolve_operator_access(root, info):
        return OperatorAccessType(
            is_operator=is_operator(info.context.user),
            has_strong_session=info.context.user.has_otp and is_mfa_session(info.context),
        )


@permission_classes(IsOperator)
class OperatorQuery(graphene.ObjectType):
    operator_overview = graphene.Field(OperatorOverviewType)
    operator_services = graphene.List(graphene.NonNull(ServiceStatusType))
    operator_organizations = graphene.Field(
        OrganizationPage,
        search=graphene.String(default_value=""),
        only_suspended=graphene.Boolean(default_value=False),
        **PAGE_ARGUMENTS,
    )
    operator_organization = graphene.Field(OperatorOrganizationType, organization_id=graphene.ID(required=True))
    operator_users = graphene.Field(
        UserPage,
        search=graphene.String(default_value=""),
        only_suspended=graphene.Boolean(default_value=False),
        **PAGE_ARGUMENTS,
    )
    operator_actions = graphene.Field(ActionPage, **PAGE_ARGUMENTS)
    contact_messages = graphene.Field(MessagePage, only_new=graphene.Boolean(default_value=False), **PAGE_ARGUMENTS)

    @staticmethod
    def resolve_operator_overview(root, info):
        month_ago = timezone.now() - timedelta(days=statistics.SIGNUP_DAYS)
        users = User.objects.aggregate(total=Count("id"), recent=Count("id", filter=Q(created__gte=month_ago)))
        organizations = Tenant.objects.aggregate(
            total=Count("id"), suspended=Count("id", filter=Q(suspended_at__isnull=False))
        )
        return OperatorOverviewType(
            organization_count=organizations["total"],
            suspended_organization_count=organizations["suspended"],
            user_count=users["total"],
            recent_user_count=users["recent"],
            new_message_count=ContactMessage.objects.filter(handled_at__isnull=True).count(),
            signups=[DailyCountType(day=day, count=count) for day, count in statistics.signups_by_day()],
            plans=[PlanCountType(plan=plan, count=count) for plan, count in statistics.count_plans()],
        )

    @staticmethod
    def resolve_operator_services(root, info):
        return [ServiceStatusType(**check._asdict()) for check in health.run_checks()]

    @staticmethod
    def resolve_operator_organizations(root, info, search, only_suspended, offset, limit):
        organizations = (
            Tenant.objects.select_related("creator")
            .annotate(member_count=Count("user_memberships", filter=Q(user_memberships__is_accepted=True)))
            .order_by("-created_at", "-id")
        )
        if only_suspended:
            organizations = organizations.filter(suspended_at__isnull=False)
        if search.strip():
            organizations = search_emails(organizations, search.strip(), "name", "creator__email")
        page = paginate(OrganizationPage, organizations, offset, limit)
        # One query for the whole page
        plans = statistics.get_plans([organization.pk for organization in page.items])
        for organization in page.items:
            organization.plan = plans.get(str(organization.pk))
        return page

    @staticmethod
    def resolve_operator_organization(root, info, organization_id):
        return Tenant.objects.select_related("creator").filter(pk=organization_id).first()

    @staticmethod
    def resolve_operator_users(root, info, search, only_suspended, offset, limit):
        users = User.objects.select_related("profile").prefetch_related("groups").order_by("-created", "-id")
        if only_suspended:
            users = users.filter(suspended_at__isnull=False)
        if search.strip():
            users = search_emails(users, search.strip(), "email", "profile__first_name", "profile__last_name")
        return paginate(UserPage, users, offset, limit)

    @staticmethod
    def resolve_operator_actions(root, info, offset, limit):
        return paginate(ActionPage, OperatorAction.objects.all(), offset, limit)

    @staticmethod
    def resolve_contact_messages(root, info, only_new, offset, limit):
        messages = ContactMessage.objects.all()
        if only_new:
            messages = messages.filter(handled_at__isnull=True)
        return paginate(MessagePage, messages, offset, limit)


class SetOrganizationSuspendedMutation(graphene.Mutation):
    class Arguments:
        organization_id = graphene.ID(required=True)
        is_suspended = graphene.Boolean(required=True)
        reason = graphene.String(required=True)

    organization = graphene.Field(OperatorOrganizationType, required=True)

    @staticmethod
    def mutate(root, info, organization_id, is_suspended, reason):
        check_reason(reason)
        try:
            organization = operators.set_organization_suspended(
                info.context.user, organization_id, is_suspended, reason
            )
        except Tenant.DoesNotExist as error:
            raise GraphQLError("This organization does not exist.") from error
        return SetOrganizationSuspendedMutation(organization=organization)


class SetUserSuspendedMutation(graphene.Mutation):
    class Arguments:
        user_id = graphene.ID(required=True)
        is_suspended = graphene.Boolean(required=True)
        reason = graphene.String(required=True)

    user = graphene.Field(OperatorUserType, required=True)

    @staticmethod
    def mutate(root, info, user_id, is_suspended, reason):
        check_reason(reason)
        try:
            user = operators.set_user_suspended(info.context.user, user_id, is_suspended, reason)
        except User.DoesNotExist as error:
            raise GraphQLError("This user does not exist.") from error
        except operators.OperatorActionError as error:
            raise GraphQLError(str(error)) from error
        return SetUserSuspendedMutation(user=user)


class SetContactMessageHandledMutation(graphene.Mutation):
    class Arguments:
        message_id = graphene.ID(required=True)
        is_handled = graphene.Boolean(required=True)

    contact_message = graphene.Field(ContactMessageType, required=True)

    @staticmethod
    def mutate(root, info, message_id, is_handled):
        message = ContactMessage.objects.filter(pk=message_id).first()
        if message is None:
            raise GraphQLError("This message does not exist.")
        message.handled_at = timezone.now() if is_handled else None
        message.handled_by = info.context.user if is_handled else None
        message.save(update_fields=["handled_at", "handled_by", "updated_at"])
        return SetContactMessageHandledMutation(contact_message=message)


def check_reason(reason: str) -> None:
    max_length = OperatorAction._meta.get_field("reason").max_length
    if not reason.strip() or len(reason) > max_length:
        raise GraphQLError(f"Give a reason, in {max_length} characters at most.")


@permission_classes(IsOperator)
class OperatorMutation(graphene.ObjectType):
    set_organization_suspended = SetOrganizationSuspendedMutation.Field()
    set_user_suspended = SetUserSuspendedMutation.Field()
    set_contact_message_handled = SetContactMessageHandledMutation.Field()
