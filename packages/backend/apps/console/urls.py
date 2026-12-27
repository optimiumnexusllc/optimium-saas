from django.urls import path

from .api import ContactView

urlpatterns = [path("", ContactView.as_view(), name="contact")]
