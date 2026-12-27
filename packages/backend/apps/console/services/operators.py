"""Actions of the operators. Every one of them leaves a trace, in the same transaction."""

from django.db import transaction
from django.utils import timezone

from apps.multitenancy.models import Tenant
from apps.users.jwt import blacklist_user_tokens
from apps.users.models import User

from ..constants import OperatorActionType
from ..models import OperatorAction
from ..permissions import is_operator


class OperatorActionError(Exception):
    pass


def record(actor, action: OperatorActionType, target, reason: str = "") -> OperatorAction:
    return OperatorAction.objects.create(
        actor=actor,
        actor_email=actor.email if actor else "",
        action=action,
        target_id=str(target.pk),
        target_label=str(target)[:255],
        reason=reason.strip(),
    )


@transaction.atomic
def set_organization_suspended(actor, organization_id: str, is_suspended: bool, reason: str = "") -> Tenant:
    organization = Tenant.objects.select_for_update().get(pk=organization_id)
    if organization.is_suspended == is_suspended:
        return organization
    organization.suspended_at = timezone.now() if is_suspended else None
    # Not through save(), which computes the slug again
    Tenant.objects.filter(pk=organization.pk).update(suspended_at=organization.suspended_at)
    action = OperatorActionType.SUSPEND_ORGANIZATION if is_suspended else OperatorActionType.REACTIVATE_ORGANIZATION
    record(actor, action, organization, reason)
    return organization


@transaction.atomic
def set_user_suspended(actor, user_id: str, is_suspended: bool, reason: str = "") -> User:
    user = User.objects.select_for_update().get(pk=user_id)
    if is_suspended and is_operator(user):
        # Otherwise one stolen operator account could lock all the others out
        raise OperatorActionError("An operator can only be removed from the server.")
    if bool(user.suspended_at) == is_suspended:
        return user
    user.is_active = not is_suspended
    user.suspended_at = timezone.now() if is_suspended else None
    user.save(update_fields=["is_active", "suspended_at"])
    # On reactivation too: nothing obtained before it may start to work again
    blacklist_user_tokens(user)
    record(actor, OperatorActionType.SUSPEND_USER if is_suspended else OperatorActionType.REACTIVATE_USER, user, reason)
    return user
