import hashlib
import secrets
import uuid
from datetime import timedelta

import hashid_field
from django.conf import settings
from django.contrib.postgres.fields import ArrayField
from django.db import models
from django.db.models import Q
from django.utils import timezone

from apps.multitenancy.models import Tenant
from common.models import TimestampedMixin

from . import constants
from .services import encryption


class ApiKeyQuerySet(models.QuerySet):
    def usable(self):
        return self.filter(
            Q(expires_at__isnull=True) | Q(expires_at__gt=timezone.now()),
            revoked_at__isnull=True,
            tenant__suspended_at__isnull=True,
        ).exclude(created_by__suspended_at__isnull=False)


class ApiKey(TimestampedMixin, models.Model):
    """
    Access to the public REST API for one tenant. Only a hash of the key is stored.

    The tenant foreign keys of this app have no reverse accessor, so that GraphQL types built on Tenant
    cannot expose these models by accident. They do not use TenantDependentModelMixin, which would add them
    to the tenant's downloadable backups.
    """

    PREFIX = "osk_"

    id = hashid_field.HashidAutoField(primary_key=True)
    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE, related_name="+")
    name = models.CharField(max_length=100)
    key_prefix = models.CharField(max_length=12)
    key_hash = models.CharField(max_length=64, unique=True)
    scopes = ArrayField(models.CharField(max_length=50, choices=constants.ApiScope.choices))
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name="+")
    expires_at = models.DateTimeField(null=True, blank=True)
    revoked_at = models.DateTimeField(null=True, blank=True)
    last_used_at = models.DateTimeField(null=True, blank=True)

    objects = ApiKeyQuerySet.as_manager()

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.name} ({self.key_prefix}…)"

    @staticmethod
    def hash_key(raw_key: str) -> str:
        # A fast hash is enough: the key holds 256 random bits, it cannot be guessed like a password
        return hashlib.sha256(raw_key.encode()).hexdigest()

    @classmethod
    def issue(cls, *, tenant, name, scopes, created_by=None, expires_in_days=None):
        """Create a key. Returns (instance, raw key); the raw key cannot be recovered later."""
        raw_key = cls.PREFIX + secrets.token_urlsafe(32)
        instance = cls.objects.create(
            tenant=tenant,
            name=name,
            scopes=sorted(set(scopes)),
            created_by=created_by,
            key_prefix=raw_key[:12],
            key_hash=cls.hash_key(raw_key),
            expires_at=timezone.now() + timedelta(days=expires_in_days) if expires_in_days else None,
        )
        return instance, raw_key


class WebhookEndpoint(TimestampedMixin, models.Model):
    id = hashid_field.HashidAutoField(primary_key=True)
    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE, related_name="+")
    url = models.URLField(max_length=500)
    events = ArrayField(models.CharField(max_length=50, choices=constants.WebhookEvent.choices))
    encrypted_secret = models.TextField()
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.url

    @property
    def secret(self) -> str:
        return encryption.decrypt(self.encrypted_secret)

    @secret.setter
    def secret(self, value: str):
        self.encrypted_secret = encryption.encrypt(value)


class WebhookDelivery(TimestampedMixin, models.Model):
    """One event for one endpoint. Rows are the queue: a pending row survives a lost broker or worker."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    endpoint = models.ForeignKey(WebhookEndpoint, on_delete=models.CASCADE, related_name="deliveries")
    event_type = models.CharField(max_length=50)
    payload = models.JSONField()
    status = models.CharField(
        max_length=10, choices=constants.DeliveryStatus.choices, default=constants.DeliveryStatus.PENDING
    )
    attempts = models.PositiveSmallIntegerField(default=0)
    next_attempt_at = models.DateTimeField(default=timezone.now)
    response_status = models.PositiveSmallIntegerField(null=True, blank=True)
    error = models.CharField(max_length=300, blank=True, default="")
    delivered_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["next_attempt_at"], condition=Q(status="PENDING"), name="webhook_delivery_due"),
            models.Index(fields=["endpoint", "-created_at"], name="webhook_delivery_recent"),
        ]

    def __str__(self):
        return f"{self.event_type} → {self.endpoint_id} ({self.status})"
