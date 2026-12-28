from django.contrib import admin
from django.contrib.gis.admin import GISModelAdmin

from .models import Category, Place, PlaceReview
from .services import review_place


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ["name", "is_active"]
    prepopulated_fields = {"slug": ["name"]}


class PlaceReviewInline(admin.TabularInline):
    """El estado cambia al agregar una revisión, para que quede registrada."""

    model = PlaceReview
    extra = 0
    max_num = None
    readonly_fields = ["reviewer", "created_at"]

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(Place)
class PlaceAdmin(GISModelAdmin):
    list_display = ["name", "city", "status", "created_at"]
    list_filter = ["status", "city", "categories"]
    search_fields = ["name", "description"]
    filter_horizontal = ["categories"]
    readonly_fields = ["status", "proposed_by"]
    inlines = [PlaceReviewInline]

    def save_model(self, request, obj, form, change):
        if not change:
            obj.proposed_by = request.user
        super().save_model(request, obj, form, change)

    def save_formset(self, request, form, formset, change):
        if formset.model is not PlaceReview:
            return super().save_formset(request, form, formset, change)
        formset.save(commit=False)
        for review in formset.new_objects:
            review_place(
                place=form.instance,
                reviewer=request.user,
                decision=review.decision,
                reason=review.reason,
            )
