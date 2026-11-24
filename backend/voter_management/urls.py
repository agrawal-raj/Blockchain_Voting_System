from django.urls import path

from .views import (
    ElectionEligibilityEvaluationView,
    EligibleVotersView,
    RegistrationEligibilityEvaluationView,
    RegistrationFormListCreateView,
    RegistrationFormDetailView,
    RegistrationFormPublishView,
    RegistrationFormCloseView,
    RegistrationFormUnpublishView,
    VoterRegistrationCreateView,
    PublicRegistrationFormView,
    PublicRegistrationFormListView,
    OfficialVoterDatasetListCreateView,
    OfficialVoterDatasetDetailView,
    ProcessOfficialDatasetView,
    ElectionRegistrationListView,
    RegistrationAutoVerifyView,
    ElectionBulkAutoVerifyView,
    RegistrationApproveRejectView,
    VerificationSummaryView,
    EligibilityRuleListCreateView,
    EligibilityRuleDetailView,
    VoterAccountActivationView,
    VoterActivationTokenValidationView,
    VoterActivationResendView,
    ElectionEligibilityResultsView,
    ElectionEligibilitySummaryView,
    MyVoterStatusView,  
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
        "registrations/activate-account/",
        VoterAccountActivationView.as_view(),
        name="voter-account-activation",
    ),
    path(
        "registrations/activation/validate/",
        VoterActivationTokenValidationView.as_view(),
        name="voter-activation-token-validate",
    ),

    path(
        "registrations/activation/resend/",
        VoterActivationResendView.as_view(),
        name="voter-activation-resend",
    ),

    path(
        "my-status/",
        MyVoterStatusView.as_view(),
        name="my-voter-status",
    ),

    path(
        "public/forms/<uuid:pk>/",
        PublicRegistrationFormView.as_view(),
        name="public-registration-form",
    ),

    path(
        "public/forms/",
        PublicRegistrationFormListView.as_view(),
        name="public-registration-form-list",
    ),

    # path(
    #     "public/forms/<uuid:pk>/",
    #     PublicRegistrationFormView.as_view(),
    #     name="public-registration-form",
    # ),

    path(
        "forms/<uuid:pk>/unpublish/",
        RegistrationFormUnpublishView.as_view(),
        name="registration_form_unpublish",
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
    path(
        "elections/<uuid:election_id>/eligibilities/",
        ElectionEligibilityResultsView.as_view(),
        name="election-eligibility-results",
    ),

    path(
        "elections/<uuid:election_id>/eligibility-summary/",
        ElectionEligibilitySummaryView.as_view(),
        name="election-eligibility-summary",
    ),
]

urlpatterns += [

    path(
        "forms/<uuid:form_id>/eligibility-rules/",
        EligibilityRuleListCreateView.as_view(),
        name="eligibility-rule-list-create",
    ),

    path(
        "eligibility-rules/<uuid:pk>/",
        EligibilityRuleDetailView.as_view(),
        name="eligibility-rule-detail",
    ),

]