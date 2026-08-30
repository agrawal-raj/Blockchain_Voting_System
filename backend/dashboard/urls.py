from django.urls import path

from .views import BlockchainHealthView, CandidatePerformanceView, ClassDistributionView, DashboardView, ElectionOverviewView, ElectionTurnoutView, GenderDistributionView, HourlyTurnoutView, LiveElectionStatusView, VotesByPositionView

urlpatterns = [

    path(
        "",
        DashboardView.as_view(),
        name="dashboard",
    ),

    path(
        "elections/<uuid:election_id>/overview/",
        ElectionOverviewView.as_view(),
        name="election_overview",
    ),
    path(
        "elections/<uuid:election_id>/turnout/",
        ElectionTurnoutView.as_view(),
        name="election_turnout",
    ),
    path(
        "elections/<uuid:election_id>/votes-by-position/",
        VotesByPositionView.as_view(),
        name="votes_by_position",
    ),

    path(
        "elections/<uuid:election_id>/candidate-performance/",
        CandidatePerformanceView.as_view(),
        name="candidate_performance",
    ),
    path(
        "elections/<uuid:election_id>/hourly-turnout/",
        HourlyTurnoutView.as_view(),
        name="hourly_turnout",
    ),

    path(
        "elections/<uuid:election_id>/gender-distribution/",
        GenderDistributionView.as_view(),
        name="gender_distribution",
    ),

    path(
        "elections/<uuid:election_id>/class-distribution/",
        ClassDistributionView.as_view(),
        name="class_distribution",
    ),
    path(
        "elections/<uuid:election_id>/live-status/",
        LiveElectionStatusView.as_view(),
        name="live_election_status",
    ),
    path(
        "elections/<uuid:election_id>/blockchain-health/",
        BlockchainHealthView.as_view(),
        name="blockchain_health",
    ),

]