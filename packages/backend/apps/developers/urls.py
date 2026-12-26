from django.urls import path

from . import api

urlpatterns = [
    path("organization", api.OrganizationView.as_view(), name="public-api-organization"),
    path("members", api.MembersView.as_view(), name="public-api-members"),
    path("items", api.ItemsView.as_view(), name="public-api-items"),
    path("items/<str:pk>", api.ItemView.as_view(), name="public-api-item"),
]
