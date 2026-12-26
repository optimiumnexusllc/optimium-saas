"""Turns changes to business models into webhook events. Add your own models here."""

from django.db.models.signals import post_delete, post_save, pre_save
from django.dispatch import receiver

from apps.demo.models import CrudDemoItem
from apps.multitenancy.models import TenantMembership

from .constants import WebhookEvent
from .services import webhooks


def _member_data(membership):
    return {
        "id": str(membership.pk),
        "email": membership.user.email if membership.user else membership.invitee_email_address,
        "role": membership.role,
    }


@receiver(pre_save, sender=TenantMembership)
def remember_previous_membership(sender, instance, raw=False, **kwargs):
    instance._previous = None
    if instance.pk and not raw:
        instance._previous = TenantMembership.objects.filter(pk=instance.pk).values("is_accepted", "role").first()


@receiver(post_save, sender=TenantMembership)
def emit_membership_saved(sender, instance, raw=False, **kwargs):
    # A pending invitation is not a member yet
    if raw or not instance.is_accepted:
        return
    previous = instance._previous
    if not previous or not previous["is_accepted"]:
        webhooks.emit(instance.tenant_id, WebhookEvent.MEMBER_ADDED, _member_data(instance))
    elif previous["role"] != instance.role:
        webhooks.emit(
            instance.tenant_id,
            WebhookEvent.MEMBER_ROLE_UPDATED,
            {**_member_data(instance), "previous_role": previous["role"]},
        )


@receiver(post_delete, sender=TenantMembership)
def emit_membership_deleted(sender, instance, **kwargs):
    if instance.is_accepted:
        webhooks.emit(instance.tenant_id, WebhookEvent.MEMBER_REMOVED, _member_data(instance))


def _item_data(item):
    return {"id": str(item.pk), "name": item.name}


@receiver(post_save, sender=CrudDemoItem)
def emit_item_saved(sender, instance, created, raw=False, **kwargs):
    if instance.tenant_id and not raw:
        event = WebhookEvent.ITEM_CREATED if created else WebhookEvent.ITEM_UPDATED
        webhooks.emit(instance.tenant_id, event, _item_data(instance))


@receiver(post_delete, sender=CrudDemoItem)
def emit_item_deleted(sender, instance, **kwargs):
    if instance.tenant_id:
        webhooks.emit(instance.tenant_id, WebhookEvent.ITEM_DELETED, _item_data(instance))
