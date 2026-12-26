from django.db import migrations

CODE = "developers.manage"


def add_permission(apps, schema_editor):
    """Create the permission and give it to the existing OWNER and ADMIN roles."""
    Permission = apps.get_model("multitenancy", "Permission")
    OrganizationRole = apps.get_model("multitenancy", "OrganizationRole")
    OrganizationRolePermission = apps.get_model("multitenancy", "OrganizationRolePermission")

    permission, _ = Permission.objects.update_or_create(
        code=CODE,
        defaults={
            "name": "Manage API Keys and Webhooks",
            "description": "Create and revoke API keys, configure webhooks and view deliveries",
            "category": "security",
            "sort_order": 60,
            "is_system": True,
        },
    )
    for role in OrganizationRole.objects.filter(system_role_type__in=["OWNER", "ADMIN"]).iterator():
        OrganizationRolePermission.objects.get_or_create(role=role, permission=permission)


class Migration(migrations.Migration):
    dependencies = [("developers", "0002_tenant_isolation")]

    operations = [migrations.RunPython(add_permission, migrations.RunPython.noop)]
