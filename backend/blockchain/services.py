import hashlib
import json
from django.utils import timezone
from django.db import transaction

from audit.models import AuditLog
from audit.services import AuditService

from .models import BlockchainBlock, BlockchainState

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
    def build_vote_snapshot(vote):
        candidate = vote.candidate
        position = candidate.position
        election = position.election
        organization = election.organization

        return {
            "vote_id": str(vote.id),
            "voter_id": str(vote.voter_id),
            "candidate_id": str(candidate.id),
            "candidate_name": (
                f"{candidate.first_name} {candidate.last_name}".strip()
            ),
            "position_id": str(position.id),
            "position_title": position.title,
            "election_id": str(election.id),
            "election_title": election.title,
            "organization_id": str(organization.id),
            "organization_name": organization.name,
            "voted_at": vote.voted_at.isoformat(),
        }

    @staticmethod
    def generate_merkle_root(snapshot):
        canonical_data = json.dumps(
            snapshot,
            sort_keys=True,
            separators=(",", ":"),
            ensure_ascii=False,
        )

        return BlockchainService.generate_hash(canonical_data)

    @staticmethod
    def generate_legacy_merkle_root(vote):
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

        # Lock the single blockchain state row.
        state = (
            BlockchainState.objects
            .select_for_update()
            .get(pk=1)
        )

        # Prevent creating multiple blocks for the same vote.
        if BlockchainBlock.objects.filter(vote=vote).exists():
            raise ValueError(
                f"Blockchain block already exists for vote {vote.id}."
            )

        block_number = state.latest_block_number + 1
        previous_hash = state.latest_block_hash

   

        vote_snapshot = BlockchainService.build_vote_snapshot(vote)

        merkle_root = BlockchainService.generate_merkle_root(
            vote_snapshot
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

        current_hash = BlockchainService.generate_hash(block_data)

        block = BlockchainBlock.objects.create(
            block_number=block_number,
            vote=vote,
            previous_hash=previous_hash,
            current_hash=current_hash,
            nonce=nonce,
            merkle_root=merkle_root,
            vote_snapshot=vote_snapshot,
        )

        # Update the chain state while holding the lock.
        state.latest_block_number = block_number
        state.latest_block_hash = current_hash

        state.save(
            update_fields=[
                "latest_block_number",
                "latest_block_hash",
            ]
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


