from django.contrib.auth.models import Group
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from apps.users.models import User
from common.acl.helpers import CommonGroups

from ...constants import OperatorActionType
from ...services.operators import record


class Command(BaseCommand):
    help = "Give or remove access to the operator console. Only possible from the server, on purpose."

    def add_arguments(self, parser):
        parser.add_argument("action", choices=["add", "remove", "list"])
        parser.add_argument("email", nargs="?")

    def handle(self, *args, action, email, **options):
        if action == "list":
            for user in User.objects.filter_admins().order_by("email"):
                self.stdout.write(user.email)
            return
        if not email:
            raise CommandError("Give the e-mail address of the account.")
        user = User.objects.filter(email=email).first()
        if user is None:
            raise CommandError(f"No account uses {email}. Sign up in the app first.")
        if action == "add":
            self.check_account(user)

        group = Group.objects.get(name=CommonGroups.Admin)
        with transaction.atomic():
            if action == "add":
                user.groups.add(group)
            else:
                user.groups.remove(group)
            is_added = action == "add"
            record(None, OperatorActionType.GRANT_OPERATOR if is_added else OperatorActionType.REVOKE_OPERATOR, user)
        self.stdout.write(self.style.SUCCESS(f"{user.email}: {'operator' if is_added else 'no longer an operator'}"))
        if is_added:
            self.stdout.write("Sign out, then sign in again with the second factor to open the console.")

    @staticmethod
    def check_account(user):
        if not user.is_active or not user.is_confirmed:
            raise CommandError("The account must be active, with a confirmed address.")
        # A passkey alone is not enough: the password would still open the account, and turn on a second factor
        if not user.has_otp:
            raise CommandError("Turn on two-factor authentication in the profile first.")
