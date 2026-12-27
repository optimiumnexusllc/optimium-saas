from datetime import timedelta

import pytest
from django.core import mail
from django.core.cache import cache
from django.utils import timezone

from apps.console.models import ContactMessage
from apps.console.tasks import delete_old_messages, notify_contact_message

pytestmark = pytest.mark.django_db

VALID = {"name": "Claire Moreau", "email": "claire@lumen.example", "company": "Atelier Lumen", "message": "Bonjour"}


@pytest.fixture(autouse=True)
def fresh_rate_limit():
    cache.clear()


def send(client, **changes):
    return client.post("/api/contact/", {**VALID, **changes}, content_type="application/json")


def test_message_is_saved(client):
    assert send(client).status_code == 201
    message = ContactMessage.objects.get()
    assert (message.email, message.company, message.message) == (VALID["email"], VALID["company"], VALID["message"])


@pytest.mark.parametrize("field,value", [("email", "claire"), ("message", ""), ("message", "x" * 5001), ("name", "")])
def test_invalid_message_is_refused(client, field, value):
    response = send(client, **{field: value})

    assert response.status_code == 400
    assert field in response.json()
    assert not ContactMessage.objects.exists()


def test_robot_gets_the_same_answer(client):
    assert send(client, website="https://spam.example").status_code == 201
    assert not ContactMessage.objects.exists()


def test_number_of_messages_is_limited(client):
    statuses = [send(client).status_code for _ in range(6)]

    assert statuses == [201] * 5 + [429]


def test_notification_can_be_answered(settings):
    settings.CONTACT_EMAIL = "hello@example.com"
    settings.EMAIL_FROM_ADDRESS = "noreply@example.com"
    settings.EMAIL_BACKEND = "django.core.mail.backends.locmem.EmailBackend"
    message = ContactMessage.objects.create(**{**VALID, "name": "Claire\nBcc: everybody@example.com"})

    notify_contact_message(str(message.pk))

    assert mail.outbox[0].to == ["hello@example.com"]
    assert mail.outbox[0].reply_to == [VALID["email"]]
    assert "\n" not in mail.outbox[0].subject


def test_mailbox_cannot_be_flooded(settings, mocker):
    settings.CONTACT_EMAIL = "hello@example.com"
    settings.EMAIL_BACKEND = "django.core.mail.backends.locmem.EmailBackend"
    mocker.patch("apps.console.constants.MAX_NOTIFICATIONS_PER_HOUR", 2)

    for _ in range(4):
        notify_contact_message(str(ContactMessage.objects.create(**VALID).pk))

    assert len(mail.outbox) == 2


def test_old_messages_are_deleted():
    old, recent = (ContactMessage.objects.create(**VALID) for _ in range(2))
    ContactMessage.objects.filter(pk=old.pk).update(created_at=timezone.now() - timedelta(days=366))

    delete_old_messages()

    assert list(ContactMessage.objects.all()) == [recent]
