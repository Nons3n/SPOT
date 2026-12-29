from django.urls import path

from . import views

urlpatterns = [
    path(
        "places/<int:pk>/photos/",
        views.PlacePhotoListView.as_view(),
        name="place-photos",
    ),
    path("photos/<int:pk>/like/", views.PhotoLikeView.as_view(), name="photo-like"),
    path(
        "photos/<int:pk>/report/", views.PhotoReportView.as_view(), name="photo-report"
    ),
    path("me/photos/", views.OwnPhotoListView.as_view(), name="own-photos"),
    path("me/photos/<int:pk>/", views.OwnPhotoDetailView.as_view(), name="own-photo"),
    path(
        "moderation/photos/",
        views.ModerationPhotoListView.as_view(),
        name="moderation-photos",
    ),
    path(
        "moderation/photos/<int:pk>/review/",
        views.ModerationPhotoReviewView.as_view(),
        name="moderation-photo-review",
    ),
]
