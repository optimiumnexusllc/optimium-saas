from django.db import models


class ApiScope(models.TextChoices):
    ORGANIZATION_READ = "organization:read", "Read the organization"
    MEMBERS_READ = "members:read", "Read members"
    ITEMS_READ = "items:read", "Read items"
    ITEMS_WRITE = "items:write", "Create, update and delete items"


class WebhookEvent(models.TextChoices):
    MEMBER_ADDED = "member.added", "Member added"
    MEMBER_ROLE_UPDATED = "member.role_updated", "Member role updated"
    MEMBER_REMOVED = "member.removed", "Member removed"
    ITEM_CREATED = "item.created", "Item created"
    ITEM_UPDATED = "item.updated", "Item updated"
    ITEM_DELETED = "item.deleted", "Item deleted"


# Sent by the "send test event" button, whatever the endpoint is subscribed to
TEST_EVENT = "webhook.test"


class DeliveryStatus(models.TextChoices):
    PENDING = "PENDING", "Pending"
    SUCCEEDED = "SUCCEEDED", "Succeeded"
    FAILED = "FAILED", "Failed"


MANAGE_PERMISSION = "developers.manage"

MAX_ACTIVE_API_KEYS = 50
MAX_WEBHOOK_ENDPOINTS = 20

# Seconds to wait after each failed attempt; the delivery fails for good when the list is exhausted (about 35 hours)
RETRY_DELAYS = [60, 5 * 60, 30 * 60, 2 * 3600, 8 * 3600, 24 * 3600]
# A worker that dies during an attempt loses its claim after this delay, and the delivery is sent again
CLAIM_SECONDS = 120
DELIVERY_RETENTION_DAYS = 30
