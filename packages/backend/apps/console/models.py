import hashid_field
from django.conf import settings
from django.db import models

from common.models import TimestampedMixin

from .constants import OperatorActionType


class OperatorAction(models.Model):
    """
    What the operators did. Rows are only added: the console has no way to change or delete them.

    The target is copied instead of referenced, so that the trace outlives the organization or the user.
    """

    id = hashid_field.HashidAutoField(primary_key=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    actor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name="+")
    # Empty for an action made from the server, with a management command
    actor_email = models.CharField(max_length=255, blank=True)
    action = models.CharField(max_length=40, choices=OperatorActionType.choices)
    target_id = models.CharField(max_length=40)
    target_label = models.CharField(max_length=255)
    reason = models.CharField(max_length=500, blank=True)

    class Meta:
        ordering = ["-created_at", "-id"]

    def __str__(self) -> str:
        return f"{self.action} {self.target_label}"


class ContactMessage(TimestampedMixin, models.Model):
    """Message sent from the contact form of the website."""

    id = hashid_field.HashidAutoField(primary_key=True)
    name = models.CharField(max_length=100)
    email = models.EmailField()
    company = models.CharField(max_length=100, blank=True)
    message = models.TextField(max_length=5000)
    handled_at = models.DateTimeField(null=True, blank=True)
    handled_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name="+"
    )

    class Meta:
        ordering = ["-created_at", "-id"]

    def __str__(self) -> str:
        return self.email
