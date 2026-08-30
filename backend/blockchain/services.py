import hashlib

from django.db import transaction

from audit.models import AuditLog
from audit.services import AuditService

from .models import BlockchainBlock

from django.db.models import Count
from elections.models import Election
from voting.models import Vote
from .validators import BlockchainValidator


class BlockchainService:

    @staticmethod
    def generate_hash(data):

        return hashlib.sha256(
            data.encode()
        ).hexdigest()

    @staticmethod
    def generate_merkle_root(vote):

        candidate = vote.candidate
        position = candidate.position
        election = position.election
        organization = election.organization

        data = (
            f"{vote.id}"
            f"{vote.voter_id}"
            f"{candidate.id}"
            f"{position.id}"
            f"{election.id}"
            f"{organization.id}"
            f"{vote.voted_at.isoformat()}"
        )

        return BlockchainService.generate_hash(data)

    @staticmethod
    @transaction.atomic
    def create_block(vote, user=None, request=None):
        from audit.services import AuditService

        previous_block = (
            BlockchainBlock.objects
            .order_by("-block_number")
            .first()
        )

        if previous_block:

            block_number = previous_block.block_number + 1

            previous_hash = previous_block.current_hash

        else:

            block_number = 1

            previous_hash = "0" * 64

        merkle_root = BlockchainService.generate_merkle_root(
            vote
        )

        nonce = 0

        block_data = (
            f"{block_number}"
            f"{previous_hash}"
            f"{merkle_root}"
            f"{vote.id}"
            f"{vote.voted_at.isoformat()}"
            f"{nonce}"
        )

        current_hash = BlockchainService.generate_hash(
            block_data
        )

        block = BlockchainBlock.objects.create(
            block_number=block_number,
            vote=vote,
            previous_hash=previous_hash,
            current_hash=current_hash,
            nonce=nonce,
            merkle_root=merkle_root,
        )

        AuditService.log(
            user=user,
            action=AuditLog.Action.BLOCK_CREATED,
            module="Blockchain",
            description=(
                f"Blockchain block #{block.block_number} "
                f"created successfully."
            ),
            request=request,
            object_id=str(block.id),
        )

        return block


    @staticmethod
    def verify_election_blockchain(election):
        
        """
        Verify blockchain integrity for one election.
        Uses BlockchainValidator.
        """

        return BlockchainValidator.verify_election(election)


    @staticmethod
    def generate_election_audit_report(election):
        """
        Generate blockchain audit summary for one election.
        """

        verification = BlockchainValidator.verify_election(election)

        verified_percentage = 0

        if verification["total_blocks"] > 0:
            verified_percentage = round(
                verification["verified_blocks"]
                * 100
                / verification["total_blocks"],
                2,
            )

        return {
            "election_id": election.id,
            "election_title": election.title,
            "organization": election.organization.name,
            "total_blocks": verification["total_blocks"],
            "verified_blocks": verification["verified_blocks"],
            "invalid_blocks": verification["invalid_blocks"],
            "verified_percentage": verified_percentage,
            "blockchain_valid": verification["blockchain_valid"],
            "report": verification["report"],
        }


    @staticmethod
    def verify_single_block(block_number):
        """
        Verify one blockchain block by block number.
        """

        block = BlockchainBlock.objects.select_related(
            "vote",
            "vote__candidate",
        ).get(block_number=block_number)

        verified, reason = BlockchainValidator.verify_block(block)

        return {
            "block_number": block.block_number,
            "block_hash": block.current_hash,
            "previous_hash": block.previous_hash,
            "verified": verified,
            "reason": reason,
            "vote_id": block.vote.id,
            "candidate": (
                f"{block.vote.candidate.first_name} "
                f"{block.vote.candidate.last_name}"
            ),
        }