from django.shortcuts import get_object_or_404
from django.db import transaction
from django.utils import timezone

# Create your views here.
from rest_framework.permissions import AllowAny, IsAdminUser, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from audit.services import AuditService
from results.models import ElectionResult
from positions.models import Position
from elections.models import Election

from .serializers import CandidateRankingSerializer, PositionResultSerializer, ElectionResultSerializer
from .services import ResultService
from drf_spectacular.utils import extend_schema



@extend_schema(
    summary="Get Position Result",
    description="Retrieve the result for a specific position.",
    tags=["Results"],
)

class PositionResultView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, position_id):
        position = get_object_or_404(
            Position,
            id=position_id,
        )

        result = ResultService.position_result(
            position.id,
            user=request.user,
        )

        return Response(result)

@extend_schema(
    summary="Get Election Result",
    description="Retrieve the result for a specific election.",
    tags=["Results"],
)
class ElectionResultView(APIView):

    permission_classes = [
        IsAuthenticated
    ]

    def get(self, request, election_id):

        election = get_object_or_404(
            Election,
            id=election_id,
        )

        results = ElectionResult.objects.filter(
            election=election
        ).select_related(
            "position",
            "winner",
        )

        serializer = ElectionResultSerializer(
            results,
            many=True,
        )

        return Response({
            **ResultService.election_result(
            election_id,
                user=request.user,
            ),
            "success": True,
            "election": election.title,
            "status": election.status,
            "published": results.filter(
                is_published=True
            ).exists(),
            "results": serializer.data,
        })


@extend_schema(
    summary="Get Organization Result",
    description="Retrieve the result for a specific organization.",
    tags=["Results"],
)
class OrganizationResultView(APIView):

    permission_classes = [
        IsAuthenticated
    ]

    def get(self, request, organization_id):

        return Response(

            ResultService.organization_result(
                organization_id, user=request.user
            )

        )


@extend_schema(
    summary="Get Dashboard Result",
    description="Retrieve the dashboard result.",
    tags=["Results"],
)
class DashboardView(APIView):

    permission_classes = [
        IsAuthenticated
    ]

    def get(self, request):

        return Response(

            ResultService.dashboard()

        )



@extend_schema(
    summary="Get Published Results",
    description="Retrieve all published election results for voters.",
    tags=["Results"],
)
class PublishedResultsView(APIView):

    permission_classes = [AllowAny]

    def get(self, request):

        results = ElectionResult.objects.filter(
            is_published=True
        ).select_related(
            "election",
            "position",
            "winner",
        )

        serializer = ElectionResultSerializer(
            results,
            many=True,
        )

        return Response({
            "success": True,
            "count": results.count(),
            "results": serializer.data,
        })



class CalculateElectionResultsView(APIView):

    permission_classes = [
        IsAuthenticated,
        IsAdminUser,
    ]

    def post(self, request, election_id):

        election = get_object_or_404(
            Election,
            id=election_id,
        )

        try:
            results = ResultService.calculate_election_results(
                election
            )

            AuditService.log_results_calculated(
                request.user,
                election,
                request,
            )

        except ValueError as exc:

            return Response(
                {
                    "success": False,
                    "message": str(exc),
                },
                status=400,
            )

        serializer = ElectionResultSerializer(
            results,
            many=True,
        )

        return Response(
            {
                "success": True,
                "message": "Election results calculated successfully.",
                "results": serializer.data,
            }
        )


class PublishElectionResultsView(APIView):

    permission_classes = [
        IsAuthenticated,
        IsAdminUser,
    ]

    def post(self, request, election_id):

        election = get_object_or_404(
            Election,
            id=election_id,
        )

        results = ElectionResult.objects.filter(
            election=election
        )

        with transaction.atomic():
            results.update(is_published=True)

            election.is_result_published = True
            election.result_published_at = timezone.now()

            election.save(
                update_fields=[
                    "is_result_published",
                    "result_published_at",
                ]
            )

        if not results.exists():
            return Response(
                {
                    "success": False,
                    "message": "Results have not been calculated."
                },
                status=400,
            )

        results.update(is_published=True)

        AuditService.log_results_published(
            request.user,
            election,
            request,
        )

        return Response({
            "success": True,
            "message": "Election results published successfully.",
            "timestamp": timezone.now(),
        })