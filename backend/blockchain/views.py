from rest_framework import generics
from rest_framework.permissions import IsAdminUser, IsAuthenticated
from rest_framework.views import APIView
from rest_framework.response import Response

from django.shortcuts import get_object_or_404

from audit.models import AuditLog
from audit.services import AuditService

from .services import BlockchainService
from elections.models import Election
from .models import BlockchainBlock
from .serializers import BlockchainBlockSerializer, BlockchainAuditSerializer, ElectionAuditSummarySerializer
from .validators import BlockchainValidator
from drf_spectacular.utils import extend_schema



@extend_schema(
    summary="List Blockchain Blocks",
    description="Retrieve a list of all blockchain blocks.",
    tags=["Blockchain"],
)
class BlockchainListView(generics.ListAPIView):

    queryset = BlockchainBlock.objects.select_related(
        "vote",
        "vote__candidate",
    )

    serializer_class = BlockchainBlockSerializer

    permission_classes = [IsAuthenticated]


@extend_schema(
    summary="Get Blockchain Block",
    description="Retrieve a single blockchain block.",
    tags=["Blockchain"],
)
class BlockchainDetailView(generics.RetrieveAPIView):

    queryset = BlockchainBlock.objects.select_related(
        "vote",
        "vote__candidate",
    )

    serializer_class = BlockchainBlockSerializer

    permission_classes = [IsAuthenticated]

    lookup_field = "block_number"


@extend_schema(
    summary="Verify Blockchain",
    description="Verify the integrity of the blockchain.",
    tags=["Blockchain"],
)
class BlockchainVerifyView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        valid = BlockchainValidator.verify()

        AuditService.log(
            user=request.user,
            action=AuditLog.Action.VERIFY,
            module="Blockchain",
            description=(
                "Blockchain verified successfully."
                if valid
                else "Blockchain verification failed."
            ),
            request=request,
        )
        return Response(
            {
                "valid": valid,
                "total_blocks": BlockchainBlock.objects.count(),
            }
        )

class ElectionBlockchainVerificationView(APIView):

    permission_classes = [
        IsAuthenticated,
        IsAdminUser,
    ]

    def get(self, request, election_id):

        election = get_object_or_404(
            Election,
            id=election_id,
        )

        # verification = BlockchainService.verify_election_blockchain(
        #     election
        # )

        # summary = ElectionAuditSummarySerializer({
        #     "election_id": election.id,
        #     "election_title": election.title,
        #     "organization": election.organization.name,
        #     "total_blocks": verification["total_blocks"],
        #     "verified_blocks": verification["verified_blocks"],
        #     "invalid_blocks": verification["invalid_blocks"],
        #     "verified_percentage": round(
        #         (
        #             verification["verified_blocks"]
        #             * 100
        #             / verification["total_blocks"]
        #         ) if verification["total_blocks"] else 0,
        #         2,
        #     ),
        #     "blockchain_valid": verification["blockchain_valid"],
        # })

        verification = BlockchainService.verify_election_blockchain(
            election
        )

        AuditService.log_blockchain_verification(
            request.user,
            election,
            verification,
            request,
        )

        return Response({
            "success": True,
            "verification": verification,
        })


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

        report = BlockchainService.generate_election_audit_report(
            election
        )

        summary = ElectionAuditSummarySerializer(report)

        audit = BlockchainAuditSerializer(
            report["report"],
            many=True,
        )

        return Response({
            "summary": summary.data,
            "blocks": audit.data,
        })
    


class VerifySingleBlockView(APIView):

    permission_classes = [
        IsAuthenticated,
        IsAdminUser,
    ]

    def get(self, request, block_number):

        report = BlockchainService.verify_single_block(
            block_number
        )

        return Response(report)