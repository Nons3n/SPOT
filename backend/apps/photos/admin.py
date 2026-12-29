from django.contrib import admin, messages
from django.core.exceptions import ValidationError
from django.utils.html import format_html

from .models import PhotoReport, PhotoReview, PlacePhoto
from .services import review_photo


class ReportedFilter(admin.SimpleListFilter):
    title = "reportes"
    parameter_name = "reported"

    def lookups(self, request, model_admin):
        return [("open", "Con reportes abiertos")]

    def queryset(self, request, queryset):
        return queryset.reported() if self.value() == "open" else queryset


class PhotoReportInline(admin.TabularInline):
    model = PhotoReport
    extra = 0
    readonly_fields = ["reporter", "reason", "details", "created_at", "resolved_by"]
    can_delete = False

    def has_add_permission(self, request, obj=None):
        return False


class PhotoReviewInline(admin.TabularInline):
    """El estado cambia al agregar una revisión, para que quede registrada."""

    model = PhotoReview
    extra = 0
    max_num = None
    readonly_fields = ["reviewer", "created_at"]

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(PlacePhoto)
class PlacePhotoAdmin(admin.ModelAdmin):
    list_display = ["preview", "place", "uploaded_by", "status", "created_at"]
    list_display_links = ["preview", "place"]
    list_filter = ["status", ReportedFilter]
    list_select_related = ["place", "uploaded_by"]
    search_fields = ["place__name"]
    fields = ["preview", "place", "uploaded_by", "status", "created_at"]
    readonly_fields = fields
    inlines = [PhotoReportInline, PhotoReviewInline]
    actions = ["approve"]

    def has_add_permission(self, request):
        return False

    @admin.display(description="foto")
    def preview(self, photo):
        return format_html(
            '<img src="{}" alt="" style="max-height:220px;max-width:220px">',
            photo.thumbnail.url,
        )

    @admin.action(description="Aprobar las fotos elegidas", permissions=["change"])
    def approve(self, request, queryset):
        approved = 0
        for photo in queryset:
            try:
                review_photo(
                    photo=photo,
                    reviewer=request.user,
                    decision=PhotoReview.Decision.APPROVE,
                )
            except ValidationError as error:
                self.message_user(
                    request, f"{photo}: {error.messages[0]}", messages.WARNING
                )
            else:
                approved += 1
        self.message_user(request, f"Fotos aprobadas: {approved}")

    def save_formset(self, request, form, formset, change):
        if formset.model is not PhotoReview:
            return super().save_formset(request, form, formset, change)
        formset.save(commit=False)
        for review in formset.new_objects:
            review_photo(
                photo=form.instance,
                reviewer=request.user,
                decision=review.decision,
                reason=review.reason,
            )
