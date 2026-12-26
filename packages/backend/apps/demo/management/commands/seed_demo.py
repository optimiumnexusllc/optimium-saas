import base64
import secrets
from datetime import timedelta

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone
from graphql_relay import to_global_id

from apps.demo.models import CrudDemoItem
from apps.developers.constants import ApiScope, DeliveryStatus, WebhookEvent
from apps.developers.models import ApiKey, WebhookDelivery, WebhookEndpoint
from apps.multitenancy.constants import ActionEntityType, ActionType, RoleColor, TenantType, TenantUserRole
from apps.multitenancy.models import (
    ActionLog,
    OrganizationRole,
    Permission,
    Tenant,
    TenantMembership,
    TenantMembershipRole,
)
from apps.multitenancy.permissions import create_system_roles_for_tenant
from apps.notifications.models import Notification
from apps.sso.models import TenantSSOConnection, VerifiedDomain
from apps.users.models import User, UserProfile

ORGANIZATION = "Atelier Lumen"
DOMAIN = "atelier-lumen.example"
# (first name, last name, role in the organization, custom role)
PEOPLE = [
    ("Claire", "Moreau", TenantUserRole.OWNER, None),
    ("Karim", "Benali", TenantUserRole.ADMIN, None),
    ("Julie", "Lambert", TenantUserRole.ADMIN, None),
    ("Thomas", "Girard", TenantUserRole.MEMBER, "Support"),
    ("Inès", "Dupuis", TenantUserRole.MEMBER, "Comptabilité"),
    ("Hugo", "Perrin", TenantUserRole.MEMBER, None),
]
ITEMS = [
    "Refonte du site",
    "Catalogue de printemps",
    "Devis Hôtel Mistral",
    "Campagne de rentrée",
    "Audit d'accessibilité",
]
CUSTOM_ROLES = {
    "Support": ("Répond aux clients et suit leurs demandes", RoleColor.TEAL, ["members.view", "features.crud.view"]),
    "Comptabilité": ("Consulte et gère la facturation", RoleColor.ORANGE, ["billing.view", "billing.manage"]),
}


class Command(BaseCommand):
    help = "Create a fictional organization to try the application or take screenshots. Refused in production."

    def add_arguments(self, parser):
        parser.add_argument("--password", required=True, help="Password of every fictional account")

    def handle(self, *args, **options):
        if settings.ENVIRONMENT_NAME not in ("local", "test"):
            raise CommandError("Demo accounts are only created when ENVIRONMENT_NAME is local or test.")
        with transaction.atomic():
            User.objects.filter(email__endswith=f"@{DOMAIN}").delete()
            tenant, people = self.create_organization(options["password"])
            self.create_content(tenant, people)
            self.create_developer_data(tenant, people[0])
            self.create_audit_trail(tenant, people)
            self.create_sso(tenant)
        self.stdout.write(self.style.SUCCESS(f"Sign in as {people[0].email}"))

    def create_organization(self, password):
        users = []
        for first_name, last_name, *_ in PEOPLE:
            email = f"{first_name}.{last_name}@{DOMAIN}".lower().replace("è", "e")
            user = User.objects.create_user(email=email, password=password)
            user.is_confirmed = True
            user.save()
            UserProfile.objects.update_or_create(
                user=user, defaults={"first_name": first_name, "last_name": last_name, "language": "fr"}
            )
            users.append(user)
        owner = users[0]

        tenant = Tenant.objects.create(
            creator=owner, name=ORGANIZATION, type=TenantType.ORGANIZATION, action_logging_enabled=True
        )
        create_system_roles_for_tenant(tenant)
        roles = {role.system_role_type: role for role in tenant.organization_roles.all()}
        for name, (description, color, permissions) in CUSTOM_ROLES.items():
            roles[name] = OrganizationRole.objects.create(
                tenant=tenant, name=name, description=description, color=color
            )
            roles[name].permissions.set(Permission.objects.filter(code__in=permissions))

        now = timezone.now()
        for user, (_, _, role, custom_role) in zip(users, PEOPLE, strict=True):
            membership = TenantMembership.objects.create(
                user=user, tenant=tenant, role=role, creator=owner, is_accepted=True, invitation_accepted_at=now
            )
            for assigned in filter(None, [role, custom_role]):
                TenantMembershipRole.objects.get_or_create(membership=membership, role=roles[assigned])
        invitation = TenantMembership.objects.create(
            tenant=tenant, role=TenantUserRole.MEMBER, creator=owner, invitee_email_address=f"lea.fontaine@{DOMAIN}"
        )
        TenantMembershipRole.objects.get_or_create(membership=invitation, role=roles[TenantUserRole.MEMBER])
        return tenant, users

    def create_content(self, tenant, people):
        now = timezone.now()
        items = [
            CrudDemoItem.objects.create(tenant=tenant, name=name, created_by=people[index % len(people)])
            for index, name in enumerate(ITEMS)
        ]
        Notification.objects.filter(user__in=people).delete()
        for days_ago, count in enumerate([3, 1, 4, 2, 5, 2, 1]):
            for index in range(count):
                item = items[(days_ago + index) % len(items)]
                notification = Notification.objects.create(
                    user=people[0],
                    issuer=people[1 + (days_ago + index) % (len(people) - 1)],
                    type="CRUD_ITEM_UPDATED" if index % 2 else "CRUD_ITEM_CREATED",
                    data={"id": to_global_id("CrudDemoItemType", str(item.id)), "name": item.name},
                    read_at=now if days_ago else None,
                )
                Notification.objects.filter(pk=notification.pk).update(
                    created_at=now - timedelta(days=days_ago, minutes=17 * index + 4)
                )

    def create_developer_data(self, tenant, owner):
        now = timezone.now()
        for name, scopes, last_used in [
            ("Site vitrine", [ApiScope.ITEMS_READ], timedelta(minutes=6)),
            (
                "Synchronisation CRM",
                [ApiScope.MEMBERS_READ, ApiScope.ITEMS_READ, ApiScope.ITEMS_WRITE],
                timedelta(hours=3),
            ),
        ]:
            key, _ = ApiKey.issue(tenant=tenant, name=name, scopes=scopes, created_by=owner, expires_in_days=365)
            ApiKey.objects.filter(pk=key.pk).update(last_used_at=now - last_used)

        # No delivery is really sent: the address is reserved for examples and the rows below are already finished
        endpoint = WebhookEndpoint(tenant=tenant, url=f"https://crm.{DOMAIN}/webhooks", events=WebhookEvent.values)
        endpoint.secret = f"whsec_{base64.b64encode(secrets.token_bytes(24)).decode()}"
        endpoint.save()
        for minutes, event, status, code, attempts in [
            (4, WebhookEvent.ITEM_CREATED, DeliveryStatus.SUCCEEDED, 200, 1),
            (52, WebhookEvent.MEMBER_ADDED, DeliveryStatus.SUCCEEDED, 200, 2),
            (190, WebhookEvent.ITEM_UPDATED, DeliveryStatus.SUCCEEDED, 204, 1),
            (1500, WebhookEvent.ITEM_DELETED, DeliveryStatus.FAILED, 503, 7),
        ]:
            moment = now - timedelta(minutes=minutes)
            delivery = WebhookDelivery.objects.create(
                endpoint=endpoint, event_type=event, payload={}, status=status, attempts=attempts, response_status=code
            )
            WebhookDelivery.objects.filter(pk=delivery.pk).update(created_at=moment, delivered_at=moment)

    def create_audit_trail(self, tenant, people):
        now = timezone.now()
        ActionLog.objects.filter(tenant=tenant).delete()
        for hours, actor, action, entity, name, changes in [
            (
                1,
                0,
                ActionType.UPDATE,
                ActionEntityType.TENANT_MEMBERSHIP,
                "Inès Dupuis",
                {"role": ("MEMBER", "Comptabilité")},
            ),
            (3, 1, ActionType.CREATE, ActionEntityType.TENANT_MEMBERSHIP, f"lea.fontaine@{DOMAIN}", {}),
            (22, 0, ActionType.ACTIVATE, ActionEntityType.SSO_CONNECTION, "Okta", {"status": ("inactive", "active")}),
            (27, 2, ActionType.REVOKE, ActionEntityType.PASSKEY, "MacBook de Julie", {}),
            (
                50,
                0,
                ActionType.SETTINGS_CHANGE,
                ActionEntityType.TENANT,
                ORGANIZATION,
                {"name": ("Lumen", ORGANIZATION)},
            ),
        ]:
            log = ActionLog.objects.create(
                tenant=tenant,
                action_type=action,
                entity_type=entity,
                entity_id=str(tenant.pk),
                entity_name=name,
                actor_user=people[actor],
                actor_email=people[actor].email,
                changes={field: {"old": old, "new": new} for field, (old, new) in changes.items()},
            )
            ActionLog.objects.filter(pk=log.pk).update(created_at=now - timedelta(hours=hours))

    def create_sso(self, tenant):
        TenantSSOConnection.objects.create(
            tenant=tenant,
            name="Okta",
            connection_type="oidc",
            status="active",
            allowed_domains=[DOMAIN, "lumen-studio.example"],
            oidc_issuer=f"https://sso.{DOMAIN}",
            oidc_client_id="demo",
        )
        VerifiedDomain.objects.create(tenant=tenant, domain=DOMAIN, verified_at=timezone.now())
