from django.db import migrations

# See common/rls.py. The policies apply to the app_tenant role: the owner of the tables keeps its access.
# To open another table to the public API, copy the demo_cruddemoitem lines in a migration of its app.
FORWARD = """
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_tenant') THEN
        CREATE ROLE app_tenant NOLOGIN NOBYPASSRLS;
    END IF;
    EXECUTE format('GRANT app_tenant TO %I', current_user);
END $$;

GRANT USAGE ON SCHEMA public TO app_tenant;

CREATE FUNCTION current_tenant_id() RETURNS integer LANGUAGE sql STABLE
    AS $$ SELECT nullif(current_setting('app.tenant_id', true), '')::integer $$;

ALTER TABLE multitenancy_tenant ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON multitenancy_tenant TO app_tenant USING (id = current_tenant_id());
GRANT SELECT (id, name, slug, type, created_at) ON multitenancy_tenant TO app_tenant;

ALTER TABLE multitenancy_tenantmembership ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON multitenancy_tenantmembership TO app_tenant USING (tenant_id = current_tenant_id());
GRANT SELECT ON multitenancy_tenantmembership TO app_tenant;

ALTER TABLE users_user ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON users_user TO app_tenant USING (
    EXISTS (
        SELECT 1 FROM multitenancy_tenantmembership m
        WHERE m.user_id = users_user.id AND m.tenant_id = current_tenant_id() AND m.is_accepted
    )
);
GRANT SELECT (id, email, is_active) ON users_user TO app_tenant;

ALTER TABLE demo_cruddemoitem ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON demo_cruddemoitem TO app_tenant USING (tenant_id = current_tenant_id());
GRANT SELECT, INSERT, UPDATE, DELETE ON demo_cruddemoitem TO app_tenant;
"""

# The role is shared by every database of the server, so it is not dropped
REVERSE = """
REVOKE ALL ON multitenancy_tenant, multitenancy_tenantmembership, users_user, demo_cruddemoitem FROM app_tenant;
DROP POLICY tenant_isolation ON multitenancy_tenant;
DROP POLICY tenant_isolation ON multitenancy_tenantmembership;
DROP POLICY tenant_isolation ON users_user;
DROP POLICY tenant_isolation ON demo_cruddemoitem;
ALTER TABLE multitenancy_tenant DISABLE ROW LEVEL SECURITY;
ALTER TABLE multitenancy_tenantmembership DISABLE ROW LEVEL SECURITY;
ALTER TABLE users_user DISABLE ROW LEVEL SECURITY;
ALTER TABLE demo_cruddemoitem DISABLE ROW LEVEL SECURITY;
DROP FUNCTION current_tenant_id();
"""


class Migration(migrations.Migration):
    dependencies = [
        ("developers", "0001_initial"),
        ("demo", "0003_cruddemoitem_tenant"),
        ("multitenancy", "0023_alter_permission_category"),
        ("users", "0003_alter_useravatar_original_alter_useravatar_thumbnail"),
    ]

    operations = [migrations.RunSQL(FORWARD, REVERSE)]
