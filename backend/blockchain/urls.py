from django.urls import path

from .views import (
    BlockchainListView,
    BlockchainDetailView,
    BlockchainVerifyView,
    ElectionBlockchainVerificationView,
    ElectionAuditReportView,
    VerifySingleBlockView,
)

urlpatterns = [

    path(
        "",
        BlockchainListView.as_view(),
        name="blockchain_list",
    ),

    path(
        "<int:block_number>/",
        BlockchainDetailView.as_view(), 
        name="block_detail",
    ),
    path(
        "verify/",
        BlockchainVerifyView.as_view(),
        name="verify_blockchain",
    ),

    path(
        "election/<uuid:election_id>/verify/",
        ElectionBlockchainVerificationView.as_view(),
    ),

    path(
        "election/<uuid:election_id>/audit/",
        ElectionAuditReportView.as_view(),
    ),

    path(
        "block/<int:block_number>/verify/",
        VerifySingleBlockView.as_view(),
    ),
]