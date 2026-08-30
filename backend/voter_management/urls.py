from django.urls import path

from .views import (
    ElectionEligibilityEvaluationView,
    EligibleVotersView,
    RegistrationEligibilityEvaluationView,
    RegistrationFormListCreateView,
    RegistrationFormDetailView,
    RegistrationFormPublishView,
    RegistrationFormCloseView,
    VoterRegistrationCreateView,
    PublicRegistrationFormView,
    OfficialVoterDatasetListCreateView,
    OfficialVoterDatasetDetailView,
    ProcessOfficialDatasetView,
    ElectionRegistrationListView,
    RegistrationAutoVerifyView,
    ElectionBulkAutoVerifyView,
    RegistrationApproveRejectView,
    VerificationSummaryView,
)


urlpatterns = [

    path(
        "forms/",
        RegistrationFormListCreateView.as_view(),
        name="registration_form_list_create",
    ),

    path(
        "forms/<uuid:pk>/",
        RegistrationFormDetailView.as_view(),
        name="registration_form_detail",
    ),

    path(
        "forms/<uuid:pk>/publish/",
        RegistrationFormPublishView.as_view(),
        name="registration_form_publish",
    ),

    path(
        "forms/<uuid:pk>/close/",
        RegistrationFormCloseView.as_view(),
        name="registration_form_close",
    ),
    path(
        "registrations/",
        VoterRegistrationCreateView.as_view(),
        name="voter_registration_create",
    ),
    path(
        "public/forms/<uuid:pk>/",
        PublicRegistrationFormView.as_view(),
        name="public-registration-form",
    ),

    path(
    "datasets/",
    OfficialVoterDatasetListCreateView.as_view(),
    name="official_voter_dataset_list_create",
    ),

    path(
        "datasets/<uuid:pk>/",
        OfficialVoterDatasetDetailView.as_view(),
        name="official_voter_dataset_detail",
    ),
    path(
        "datasets/<uuid:pk>/process/",
        ProcessOfficialDatasetView.as_view(),
        name="process_official_dataset",
    ),
]

urlpatterns += [

    path(
        "elections/<uuid:election_id>/registrations/",
        ElectionRegistrationListView.as_view(),
    ),

    path(
        "registrations/<uuid:registration_id>/auto-verify/",
        RegistrationAutoVerifyView.as_view(),
    ),

    path(
        "elections/<uuid:election_id>/auto-verify/",
        ElectionBulkAutoVerifyView.as_view(),
    ),

    path(
        "registrations/<uuid:registration_id>/approve/",
        RegistrationApproveRejectView.as_view(),
    ),

    path(
        "registrations/<uuid:registration_id>/reject/",
        RegistrationApproveRejectView.as_view(),
    ),

    path(
        "elections/<uuid:election_id>/verification-summary/",
        VerificationSummaryView.as_view(),
    ),

]

urlpatterns += [

    path(
        "registrations/<uuid:registration_id>/evaluate-eligibility/",
        RegistrationEligibilityEvaluationView.as_view(),
    ),

    path(
        "elections/<uuid:election_id>/evaluate-eligibility/",
        ElectionEligibilityEvaluationView.as_view(),
    ),

    path(
        "elections/<uuid:election_id>/eligible-voters/",
        EligibleVotersView.as_view(),
    ),

]