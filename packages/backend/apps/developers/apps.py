from django.apps import AppConfig


class DevelopersConfig(AppConfig):
    """API keys, public REST API and outgoing webhooks for the tenants' own developers."""

    name = "apps.developers"
    verbose_name = "Developers"

    def ready(self):
        from . import permissions, signals  # noqa: F401
