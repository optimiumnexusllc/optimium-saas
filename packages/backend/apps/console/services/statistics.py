from collections import Counter
from datetime import timedelta
from typing import Dict, Iterable, List, Tuple

from django.db.models import Count
from django.db.models.functions import TruncDate
from django.utils import timezone
from djstripe import enums as djstripe_enums
from djstripe import models as djstripe_models

from apps.finances.services import subscriptions
from apps.users.models import User

SIGNUP_DAYS = 30


def signups_by_day() -> List[Tuple[str, int]]:
    today = timezone.localdate()
    start = today - timedelta(days=SIGNUP_DAYS - 1)
    counts = dict(
        User.objects.filter(created__date__gte=start)
        .annotate(day=TruncDate("created"))
        .values_list("day")
        .annotate(count=Count("id"))
    )
    days = [start + timedelta(days=offset) for offset in range(SIGNUP_DAYS)]
    return [(day.isoformat(), counts.get(day, 0)) for day in days]


def get_plans(tenant_ids: Iterable = None) -> Dict[str, str]:
    """Name of the current plan of each organization, read from the local copy of the Stripe data."""
    schedules = djstripe_models.SubscriptionSchedule.objects.filter(
        status=djstripe_enums.SubscriptionScheduleStatus.active, customer__subscriber__isnull=False
    ).select_related("customer")
    if tenant_ids is not None:
        schedules = schedules.filter(customer__subscriber__in=list(tenant_ids))

    price_by_tenant = {}
    for schedule in schedules:
        phases = subscriptions.get_valid_schedule_phases(schedule)
        if phases:
            price_by_tenant[str(schedule.customer.subscriber_id)] = phases[0]["items"][0]["price"]
    names = dict(
        djstripe_models.Price.objects.filter(id__in=set(price_by_tenant.values())).values_list("id", "product__name")
    )
    return {tenant: names[price] for tenant, price in price_by_tenant.items() if price in names}


def count_plans() -> List[Tuple[str, int]]:
    return sorted(Counter(get_plans().values()).items())
