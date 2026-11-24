# from django.contrib import admin

# from .models import BlockchainBlock


# @admin.register(BlockchainBlock)
# class BlockchainBlockAdmin(admin.ModelAdmin):

#     list_display = (
#         "block_number",
#         "vote",
#         "current_hash",
#         "created_at",
#     )

#     readonly_fields = (
#         "previous_hash",
#         "current_hash",
#         "merkle_root",
#     )

#     search_fields = (
#         "current_hash",
#     )



from django.contrib import admin

from .models import BlockchainBlock


@admin.register(BlockchainBlock)
class BlockchainBlockAdmin(admin.ModelAdmin):

    list_display = (
        "block_number",
        "vote",
        "current_hash",
        "created_at",
    )

    readonly_fields = (
        "block_number",
        "vote",
        "previous_hash",
        "current_hash",
        "nonce",
        "merkle_root",
        "created_at",
        "updated_at",
    )

    search_fields = (
        "current_hash",
    )

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False
