from datetime import timedelta

from celery import shared_task
from django.conf import settings
from django.core.cache import cache
from django.core.mail import EmailMessage
from django.utils import timezone

from . import constants, models


@shared_task(ignore_result=True, autoretry_for=(OSError,), retry_backoff=60, max_retries=5)
def notify_contact_message(message_id: str):
    message = models.ContactMessage.objects.filter(pk=message_id).first()
    if message is None or not settings.CONTACT_EMAIL:
        return
    # Many addresses together could otherwise flood the mailbox, in spite of the limit of each one
    hour = f"contact-notifications:{timezone.now():%Y%m%d%H}"
    cache.add(hour, 0, 3600)
    if cache.incr(hour) > constants.MAX_NOTIFICATIONS_PER_HOUR:
        return
    company = f" ({message.company})" if message.company else ""
    EmailMessage(
        # Django refuses line breaks in headers, and the field would allow them
        subject=" ".join(f"Contact: {message.name}{company}".split()),
        body=f"{message.message}\n\n-- \n{message.name}{company}\n{message.email}",
        from_email=settings.EMAIL_FROM_ADDRESS,
        to=[settings.CONTACT_EMAIL],
        reply_to=[message.email],
    ).send()


@shared_task(ignore_result=True)
def delete_old_messages():
    cutoff = timezone.now() - timedelta(days=constants.CONTACT_RETENTION_DAYS)
    models.ContactMessage.objects.filter(created_at__lt=cutoff).delete()
