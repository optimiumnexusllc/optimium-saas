"""
Database-enforced tenant isolation (PostgreSQL Row-Level Security).

``tenant_guard`` protects the GraphQL API. ``TenantUserRoleMiddleware`` opens it around every root field that has a
``tenant_id``: the code keeps access to all tables, but the rows of other tenants do not exist for it.

``tenant_scope`` is stricter and protects the public REST API. Inside it every query runs as the restricted role
``app_tenant``. That role only sees rows of the given tenant, and only the tables and columns granted to it in a
migration (see ``apps/developers/migrations/0002_tenant_isolation.py``). A forgotten
``.filter(tenant=...)`` returns nothing from another tenant instead of leaking it, and a write to another tenant fails.

Code outside a scope keeps the application role and is not restricted.
"""

from contextlib import contextmanager
from contextvars import ContextVar
from typing import Callable, List, Optional

from django.db import Error, connection, transaction
from django.db.migrations.operations import RunSQL

TENANT_ROLE = "app_tenant"
GUARD_ROLE = "app_guard"

_deferred: ContextVar[Optional[List[Callable[[], None]]]] = ContextVar("tenant_scope_deferred", default=None)


@contextmanager
def tenant_scope(tenant):
    """Run a block of queries restricted to one tenant. Always opens a transaction; cannot be nested."""
    if _deferred.get() is not None:
        raise RuntimeError("tenant_scope cannot be nested")

    # Hashid primary keys wrap the integer that is stored in the database
    tenant_pk = int(tenant.pk)
    token = _deferred.set([])
    try:
        with transaction.atomic():
            with connection.cursor() as cursor:
                cursor.execute("SELECT set_config('app.tenant_id', %s, true)", [str(tenant_pk)])
                cursor.execute(f"SET LOCAL ROLE {TENANT_ROLE}")
            yield
            # On an exception the rollback restores both settings, so only the success path resets them
            with connection.cursor() as cursor:
                cursor.execute("RESET ROLE")
                cursor.execute("SELECT set_config('app.tenant_id', '', true)")
            callbacks = _deferred.get()
            _deferred.reset(token)
            token = None
            for callback in callbacks:
                callback()
    finally:
        if token is not None:
            _deferred.reset(token)


def outside_tenant_scope(callback: Callable[[], None]) -> None:
    """
    Run a callback with the application role: now, or when the current scope ends, in the same transaction.
    For signal handlers that touch tables the tenant role has no access to.
    """
    deferred = _deferred.get()
    if deferred is None:
        callback()
    else:
        deferred.append(callback)


@contextmanager
def tenant_guard(tenant):
    """
    Hide the rows of every other tenant from a block of code.

    It does not open a transaction, so that the block commits as it would without the guard. Querysets are lazy:
    evaluate them inside the block.
    """
    with connection.cursor() as cursor:
        cursor.execute(
            "SELECT set_config('role', %s, false), set_config('app.tenant_id', %s, false)",
            [GUARD_ROLE, str(int(tenant.pk))],
        )
    try:
        yield
    finally:
        try:
            # A connection that the block has closed takes its settings with it
            if connection.connection is not None and not connection.closed_in_transaction:
                with connection.cursor() as cursor:
                    cursor.execute("SELECT set_config('role', 'none', false), set_config('app.tenant_id', '', false)")
        except Error:
            # Never hand a connection that is still restricted to the next request. Inside a failed transaction,
            # its rollback restores both settings.
            if not connection.in_atomic_block:
                connection.close()


class EnableTenantIsolation(RunSQL):
    """
    Migration operation: isolate the table of a model that has a ``tenant`` foreign key.

        operations = [EnableTenantIsolation("myapp_invoice")]
    """

    def __init__(self, table: str, column: str = "tenant_id"):
        self.table, self.column = table, column
        super().__init__(
            sql=f"""
                ALTER TABLE "{table}" ENABLE ROW LEVEL SECURITY;
                CREATE POLICY tenant_guard ON "{table}" TO {GUARD_ROLE} USING ("{column}" = current_tenant_id());
            """,
            reverse_sql=f"""DROP POLICY tenant_guard ON "{table}";""",
        )

    def deconstruct(self):
        return self.__class__.__qualname__, [self.table], {"column": self.column}
