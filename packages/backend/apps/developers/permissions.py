"""Permission for the developers settings, registered so that the roles UI can show it."""

from apps.multitenancy.constants import PermissionCategory, SystemRoleType
from apps.multitenancy.permissions import (
    PermissionDefinition,
    register_app_permissions,
    register_system_role_permissions,
)

from .constants import MANAGE_PERMISSION

# OWNER gets every permission
register_system_role_permissions(SystemRoleType.ADMIN, [MANAGE_PERMISSION])

DEVELOPERS_PERMISSIONS = [
    PermissionDefinition(
        code=MANAGE_PERMISSION,
        name="Manage API Keys and Webhooks",
        description="Create and revoke API keys, configure webhooks and view deliveries",
        category=PermissionCategory.SECURITY,
        sort_order=60,
    ),
]

register_app_permissions(DEVELOPERS_PERMISSIONS)
