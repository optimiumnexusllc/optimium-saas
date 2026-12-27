from django.db import models


class OperatorActionType(models.TextChoices):
    SUSPEND_ORGANIZATION = "suspend_organization", "Organization suspended"
    REACTIVATE_ORGANIZATION = "reactivate_organization", "Organization reactivated"
    SUSPEND_USER = "suspend_user", "User suspended"
    REACTIVATE_USER = "reactivate_user", "User reactivated"
    GRANT_OPERATOR = "grant_operator", "Operator added"
    REVOKE_OPERATOR = "revoke_operator", "Operator removed"


# Announced in the privacy policy of the website: change both together
CONTACT_RETENTION_DAYS = 365

# E-mails announcing a message: beyond, the messages are only in the console
MAX_NOTIFICATIONS_PER_HOUR = 30

MAX_PAGE_SIZE = 100
