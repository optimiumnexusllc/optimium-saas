"""State of the services that the platform needs. Each check is short, and a failure never breaks the page."""

import logging
import time
import uuid
from datetime import timedelta
from typing import Callable, List, NamedTuple

from django.conf import settings
from django.core.cache import cache
from django.db import connection
from django.utils import timezone

from apps.developers.constants import DeliveryStatus
from apps.developers.models import WebhookDelivery
from config.celery import app as celery_app

logger = logging.getLogger(__name__)

OK, WARNING, ERROR = "ok", "warning", "error"


class Check(NamedTuple):
    name: str
    status: str
    # Milliseconds for the database and the cache, a number of items for the others
    value: int


def _elapsed(start: float) -> int:
    return max(round((time.monotonic() - start) * 1000), 1)


def _database() -> Check:
    start = time.monotonic()
    with connection.cursor() as cursor:
        cursor.execute("SELECT 1")
    return Check("database", OK, _elapsed(start))


def _cache() -> Check:
    start = time.monotonic()
    key, value = "console:health", uuid.uuid4().hex
    cache.set(key, value, 10)
    return Check("cache", OK if cache.get(key) == value else ERROR, _elapsed(start))


def _workers() -> Check:
    workers = celery_app.control.ping(timeout=1)
    return Check("workers", OK if workers else ERROR, len(workers))


def _email() -> Check:
    is_configured = not settings.EMAIL_BACKEND.endswith("smtp.EmailBackend") or bool(settings.EMAIL_HOST)
    return Check("email", OK if is_configured else ERROR, 0)


def _webhooks() -> Check:
    failed = WebhookDelivery.objects.filter(
        status=DeliveryStatus.FAILED, updated_at__gte=timezone.now() - timedelta(days=1)
    ).count()
    return Check("webhooks", WARNING if failed else OK, failed)


CHECKS: List[Callable[[], Check]] = [_database, _cache, _workers, _email, _webhooks]


def run_checks() -> List[Check]:
    results = []
    for check in CHECKS:
        try:
            results.append(check())
        except Exception:
            logger.exception("Health check failed: %s", check.__name__)
            results.append(Check(check.__name__.strip("_"), ERROR, 0))
    return results
