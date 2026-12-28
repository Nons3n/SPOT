from django.urls import path

from . import views

urlpatterns = [
    path("categories/", views.CategoryListView.as_view(), name="categories"),
    path("places/", views.PlaceListView.as_view(), name="places"),
    path("places/<int:pk>/", views.PlaceDetailView.as_view(), name="place"),
    path("me/proposals/", views.ProposalListView.as_view(), name="proposals"),
    path(
        "me/proposals/<int:pk>/", views.ProposalDetailView.as_view(), name="proposal"
    ),
    path(
        "moderation/places/",
        views.ModerationListView.as_view(),
        name="moderation-places",
    ),
    path(
        "moderation/places/<int:pk>/review/",
        views.ModerationReviewView.as_view(),
        name="moderation-place-review",
    ),
]
