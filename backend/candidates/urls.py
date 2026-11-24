from django.urls import path

from .views import (
    CandidateListCreateView,
    CandidateDetailView,
    CandidateNominationFormListCreateView,
    CandidateNominationFormDetailView,
    CandidateNominationFormPublishView,
    CandidateNominationFormCloseView,
    AvailableCandidateNominationFormsView,
    PublicCandidateNominationFormView,
    CandidateNominationSubmissionView,
    MyCandidateNominationsView,
    AdminCandidateNominationListView,
    AdminCandidateNominationDetailView,
    CandidateNominationStatisticsView,
    CandidateNominationApproveView,
    CandidateNominationRejectView,
    ApprovedElectionCandidatesView,
    CandidateManagementListView,
    CandidateManagementDetailView,
    CandidateActivationView,
    CandidateStatisticsView,
    CandidateEligibilityRuleListCreateView,
    CandidateEligibilityRuleDetailView,
    CandidateEligibilityEvaluateView,
    CandidateEligibilityListView,
    CandidateEligibleVotersView,
)

urlpatterns = [

    path(
        "",
        CandidateListCreateView.as_view(),
        name="candidate_list",
    ),

    path(
        "<uuid:pk>/",
        CandidateDetailView.as_view(),
        name="candidate_detail",
    ),
    path(
        "nomination/forms/",
        CandidateNominationFormListCreateView.as_view(),
    ),

    path(
        "nomination/forms/<uuid:pk>/",
        CandidateNominationFormDetailView.as_view(),
    ),

    path(
        "nomination/forms/<uuid:pk>/publish/",
        CandidateNominationFormPublishView.as_view(),
    ),

    path(
        "nomination/forms/<uuid:pk>/close/",
        CandidateNominationFormCloseView.as_view(),
    ),
    path(
        "nomination/available/",
        AvailableCandidateNominationFormsView.as_view(),
        name="available-candidate-nomination-forms",
    ),
    path(
        "nomination/forms/<uuid:pk>/public/",
        PublicCandidateNominationFormView.as_view(),
    ),

    path(
        "nomination/forms/<uuid:pk>/submit/",
        CandidateNominationSubmissionView.as_view(),
    ),

    path(
        "nomination/my-nominations/",
        MyCandidateNominationsView.as_view(),
    ),
    path(
        "nomination/admin/",
        AdminCandidateNominationListView.as_view(),
    ),

    path(
        "nomination/admin/<uuid:pk>/",
        AdminCandidateNominationDetailView.as_view(),
    ),

    path(
        "nomination/admin/statistics/",
        CandidateNominationStatisticsView.as_view(),
    ),
    path(
        "nomination/admin/<uuid:pk>/approve/",
        CandidateNominationApproveView.as_view(),
    ),

    path(
        "nomination/admin/<uuid:pk>/reject/",
        CandidateNominationRejectView.as_view(),
    ),

    path(
        "elections/<uuid:election_id>/approved/",
        ApprovedElectionCandidatesView.as_view(),
    ),
    path(
        "management/",
        CandidateManagementListView.as_view(),
    ),

    path(
        "management/<uuid:pk>/",
        CandidateManagementDetailView.as_view(),
    ),

    path(
        "management/<uuid:pk>/toggle-status/",
        CandidateActivationView.as_view(),
    ),

    path(
        "management/statistics/",
        CandidateStatisticsView.as_view(),
    ),
    # ============================================================
    # Candidate Eligibility
    # ============================================================

    path(
    "eligibility/positions/<uuid:position_id>/rules/",
    CandidateEligibilityRuleListCreateView.as_view(),
    name="candidate_eligibility_rule_list_create",
    ),

    path(
        "eligibility/positions/<uuid:position_id>/evaluate/",
        CandidateEligibilityEvaluateView.as_view(),
        name="candidate_eligibility_evaluate",
    ),

    path(
        "eligibility/positions/<uuid:position_id>/eligible-voters/",
        CandidateEligibleVotersView.as_view(),
        name="candidate_eligible_voters",
    ),

    path(
        "eligibility/positions/<uuid:position_id>/",
        CandidateEligibilityListView.as_view(),
        name="candidate_eligibility_list",
    ),

    path(
        "eligibility/rules/<int:rule_id>/",
        CandidateEligibilityRuleDetailView.as_view(),
        name="candidate_eligibility_rule_detail",
    ),
]