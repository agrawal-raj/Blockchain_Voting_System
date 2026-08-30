from rest_framework import generics
from rest_framework.permissions import IsAdminUser, IsAuthenticated
from rest_framework.views import APIView
from rest_framework.response import Response

from django.shortcuts import get_object_or_404

from audit.services import AuditService

from elections.models import Election
from .models import AuditLog
from .serializers import AuditLogSerializer, ElectionAuditReportSerializer
from blockchain.services import BlockchainService
from dashboard.permissions import IsAdminOnly
from drf_spectacular.utils import extend_schema, extend_schema_view



@extend_schema_view(
    get=extend_schema(
        summary="List Audit Logs",
        description="Retrieve a list of all audit logs.",
        tags=["Audit"],
    ),
)
class AuditLogListView(generics.ListAPIView):

    serializer_class = AuditLogSerializer

    permission_classes = [
        IsAdminOnly
    ]

    def get_queryset(self):
        queryset = AuditLog.objects.select_related("user").order_by("-created_at")

        election_id = self.request.query_params.get("election")

        if election_id:
            queryset = queryset.filter(object_id=str(election_id))

        return queryset

    filterset_fields = [
    "module",
    "action",
    ]

    search_fields = [
        "description",
    ]

    ordering_fields = [
        "created_at",
    ]


class ElectionAuditReportView(APIView):

    permission_classes = [
        IsAuthenticated,
        IsAdminUser,
    ]

    def get(self, request, election_id):

        election = get_object_or_404(
            Election,
            id=election_id,
        )

        report = AuditService.generate_election_audit_report(
            request.user,
            election,
        )

        serializer = ElectionAuditReportSerializer(report)

        return Response({
            "success": True,
            "audit": serializer.data,
        })