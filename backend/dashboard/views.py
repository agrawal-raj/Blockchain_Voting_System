from django.shortcuts import render, get_object_or_404

# Create your views here.
from rest_framework.views import APIView
from rest_framework.response import Response

from .permissions import IsAdminOnly
from .serializers import BlockchainHealthSerializer, CandidatePerformanceSerializer, ClassDistributionSerializer, DashboardSerializer, ElectionOverviewSerializer, ElectionTurnoutSerializer, GenderDistributionSerializer, HourlyTurnoutSerializer, LiveElectionStatusSerializer, PositionVoteSerializer
from .services import DashboardService, AnalyticsService

from elections.models import Election


class DashboardView(APIView):

    permission_classes = [
        IsAdminOnly
    ]

    def get(self, request):

        data = DashboardService.dashboard()

        serializer = DashboardSerializer(
            instance=data
        )

        return Response(serializer.data)


class ElectionOverviewView(APIView):

    permission_classes = [
        IsAdminOnly,
    ]

    def get(self, request, election_id):

        election = get_object_or_404(
            Election,
            id=election_id,
        )

        overview = AnalyticsService.get_election_overview(
            election
        )

        serializer = ElectionOverviewSerializer(
            overview
        )

        return Response({
            "success": True,
            "overview": serializer.data,
        })


class ElectionTurnoutView(APIView):

    permission_classes = [
        IsAdminOnly,
    ]

    def get(self, request, election_id):

        election = get_object_or_404(
            Election,
            id=election_id,
        )

        turnout = AnalyticsService.get_turnout_statistics(
            election
        )

        serializer = ElectionTurnoutSerializer(turnout)

        return Response({
            "success": True,
            "turnout": serializer.data,
        })


class VotesByPositionView(APIView):

    permission_classes = [
        IsAdminOnly,
    ]

    def get(self, request, election_id):

        election = get_object_or_404(
            Election,
            id=election_id,
        )

        positions = AnalyticsService.get_votes_by_position(
            election
        )

        serializer = PositionVoteSerializer(
            positions,
            many=True,
        )

        return Response({
            "success": True,
            "positions": serializer.data,
        })

class CandidatePerformanceView(APIView):

    permission_classes = [
        IsAdminOnly,
    ]

    def get(self, request, election_id):

        election = get_object_or_404(
            Election,
            id=election_id,
        )

        performance = AnalyticsService.get_candidate_performance(
            election
        )

        serializer = CandidatePerformanceSerializer(
            performance,
            many=True,
        )

        return Response({
            "success": True,
            "candidates": serializer.data,
        })


class HourlyTurnoutView(APIView):

    permission_classes = [
        IsAdminOnly,
    ]

    def get(self, request, election_id):

        election = get_object_or_404(
            Election,
            id=election_id,
        )

        turnout = AnalyticsService.get_hourly_turnout(
            election
        )

        serializer = HourlyTurnoutSerializer(
            turnout,
            many=True,
        )

        return Response({
            "success": True,
            "hourly_turnout": serializer.data,
        })    


class GenderDistributionView(APIView):

    permission_classes = [IsAdminOnly]

    def get(self, request, election_id):

        election = get_object_or_404(Election, id=election_id)

        data = AnalyticsService.get_gender_distribution(
            election
        )

        serializer = GenderDistributionSerializer(
            data,
            many=True,
        )

        return Response({
            "success": True,
            "gender_distribution": serializer.data,
        })


class ClassDistributionView(APIView):

        permission_classes = [IsAdminOnly]

        def get(self, request, election_id):

            election = get_object_or_404(
                Election,
                id=election_id,
            )

            data = AnalyticsService.get_class_distribution(
                election
            )

            serializer = ClassDistributionSerializer(
                data["distribution"],
                many=True,
            )

            return Response({
                "success": True,
                "grouping_fields": data["grouping_fields"],
                "class_distribution": serializer.data,
            })

    

class LiveElectionStatusView(APIView):

    permission_classes = [
        IsAdminOnly,
    ]

    def get(self, request, election_id):

        election = get_object_or_404(
            Election,
            id=election_id,
        )

        status_data = AnalyticsService.get_live_status(
            election
        )

        serializer = LiveElectionStatusSerializer(
            status_data
        )

        return Response({
            "success": True,
            "live_status": serializer.data,
        })


class BlockchainHealthView(APIView):

    permission_classes = [
        IsAdminOnly,
    ]

    def get(self, request, election_id):

        election = get_object_or_404(
            Election,
            id=election_id,
        )

        health = AnalyticsService.get_blockchain_health(
            election
        )

        serializer = BlockchainHealthSerializer(
            health
        )

        return Response({
            "success": True,
            "blockchain_health": serializer.data,
        })