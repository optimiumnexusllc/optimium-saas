from django.db import migrations

from common.rls import EnableTenantIsolation

# See common/rls.py. app_guard can use every table, but it only sees the rows of the current tenant.
CREATE_ROLE = """
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_guard') THEN
        CREATE ROLE app_guard NOLOGIN NOBYPASSRLS;
    END IF;
    EXECUTE format('GRANT app_guard TO %I', current_user);
END $$;

GRANT USAGE ON SCHEMA public TO app_guard;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app_guard;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO app_guard;
-- The tables that later migrations create
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO app_guard;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO app_guard;

-- Accounts are shared by tenants: a member can be invited by e-mail, whatever other tenants they belong to
CREATE POLICY tenant_guard ON users_user TO app_guard USING (true);
"""

DROP_ROLE = """
DROP POLICY tenant_guard ON users_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM app_guard;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM app_guard;
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM app_guard;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM app_guard;
"""

TABLES = [
    "backup_backupconfig",
    "backup_backuprecord",
    "backup_backuptenantencryptionkey",
    "backup_restorerecord",
    "demo_cruddemoitem",
    "developers_apikey",
    "developers_webhookendpoint",
    "multitenancy_actionlog",
    "multitenancy_actionlogexport",
    "multitenancy_organizationrole",
    "multitenancy_tenantmembership",
    "sso_scimtoken",
    "sso_ssoauditlog",
    "sso_tenantssoconnection",
]


class Migration(migrations.Migration):
    dependencies = [
        ("developers", "0003_seed_permission"),
        ("backup", "0003_alter_restorerecord_created_at_and_more"),
        ("sso", "0005_alter_ssoauditlog_event_type"),
    ]

    operations = [
        migrations.RunSQL(CREATE_ROLE, DROP_ROLE),
        EnableTenantIsolation("multitenancy_tenant", column="id"),
        *[EnableTenantIsolation(table) for table in TABLES],
    ]
