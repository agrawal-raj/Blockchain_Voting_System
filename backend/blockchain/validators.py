
from .models import BlockchainBlock, BlockchainState
from voting.models import Vote


class BlockchainValidator:

    @staticmethod
    def _verify_block_content(block):
        """
        Verify a block's snapshot (new blocks) or live vote data
        (legacy blocks), then recalculate its block hash.
        """

        from .services import BlockchainService

        legacy_block = block.vote_snapshot is None

        if legacy_block:
            # Backward compatibility for blocks created before snapshots.
            # merkle = BlockchainService.generate_merkle_root(
            #     BlockchainService.build_vote_snapshot(block.vote)
            # )
            merkle = BlockchainService.generate_legacy_merkle_root(
                block.vote
            )
            snapshot_valid = True
        else:
            snapshot = block.vote_snapshot

            if not isinstance(snapshot, dict):
                return False, "Invalid vote snapshot format.", False

            if snapshot.get("vote_id") != str(block.vote_id):
                return False, "Snapshot vote ID does not match block vote.", False

            try:
                merkle = BlockchainService.generate_merkle_root(snapshot)
            except (TypeError, ValueError):
                return False, "Unable to calculate snapshot digest.", False

            snapshot_valid = merkle == block.merkle_root

            if not snapshot_valid:
                return False, "Snapshot digest mismatch.", False

        if merkle != block.merkle_root:
            return False, "Merkle root mismatch.", legacy_block

        block_data = (
            f"{block.block_number}"
            f"{block.previous_hash}"
            f"{block.merkle_root}"
            f"{block.vote_id}"
            f"{block.vote.voted_at.isoformat()}"
            f"{block.nonce}"
        )

        recalculated_hash = BlockchainService.generate_hash(block_data)

        if recalculated_hash != block.current_hash:
            return False, "Current block hash mismatch.", legacy_block

        return True, (
            "Legacy block verified using live vote records."
            if legacy_block
            else "Block snapshot and hash verified successfully."
        ), legacy_block

    @staticmethod
    def verify_detailed():
        """
        Verify block contents, chain links, numbering, orphan votes,
        and BlockchainState consistency. This method is read-only.
        """

        blocks = list(
            BlockchainBlock.objects
            .select_related("vote")
            .order_by("block_number")
        )

        blocks_by_number = {
            block.block_number: block for block in blocks
        }

        report = []

        for block in blocks:
            content_valid, content_reason, legacy_block = (
                BlockchainValidator._verify_block_content(block)
            )

            if block.block_number == 1:
                expected_previous_hash = "0" * 64
                predecessor_exists = True
                previous_hash_valid = (
                    block.previous_hash == expected_previous_hash
                )
            else:
                predecessor = blocks_by_number.get(
                    block.block_number - 1
                )
                predecessor_exists = predecessor is not None
                expected_previous_hash = (
                    predecessor.current_hash if predecessor else None
                )
                previous_hash_valid = (
                    predecessor is not None
                    and block.previous_hash == predecessor.current_hash
                )

            block_number_valid = (
                isinstance(block.block_number, int)
                and block.block_number > 0
                and predecessor_exists
            )

            failures = []

            if not content_valid:
                failures.append(content_reason)

            if not predecessor_exists:
                failures.append(
                    f"Missing predecessor block #{block.block_number - 1}."
                )
            elif not previous_hash_valid:
                failures.append(
                    "Previous hash does not match its predecessor."
                )

            verified = (
                content_valid
                and block_number_valid
                and previous_hash_valid
            )

            report.append({
                "block_number": block.block_number,
                "vote_id": str(block.vote_id),
                "verified": verified,
                "content_valid": content_valid,
                "previous_hash_valid": previous_hash_valid,
                "block_number_valid": block_number_valid,
                "legacy_block": legacy_block,
                "reason": (
                    "Block verified successfully."
                    if verified else " ".join(failures)
                ),
                "expected_previous_hash": expected_previous_hash,
            })

        existing_numbers = set(blocks_by_number)

        missing_numbers = (
            [
                number
                for number in range(1, max(existing_numbers) + 1)
                if number not in existing_numbers
            ]
            if existing_numbers else []
        )

        # Find votes that do not have a corresponding blockchain block.
        orphan_vote_ids = list(
            Vote.objects
            .filter(block__isnull=True)
            .values_list("id", flat=True)
        )

        # Compare BlockchainState against the actual chain tip.
        state = BlockchainState.objects.filter(pk=1).first()

        if blocks:
            actual_latest_number = blocks[-1].block_number
            actual_latest_hash = blocks[-1].current_hash
        else:
            actual_latest_number = 0
            actual_latest_hash = "0" * 64

        state_exists = state is not None

        state_valid = (
            state_exists
            and state.latest_block_number == actual_latest_number
            and state.latest_block_hash == actual_latest_hash
        )

        invalid_blocks = sum(
            not item["verified"] for item in report
        )

        chain_valid = (
            invalid_blocks == 0
            and not missing_numbers
            and not orphan_vote_ids
            and state_valid
        )

        return {
            "chain_valid": chain_valid,
            "total_blocks": len(report),
            "invalid_blocks": invalid_blocks,
            "missing_block_numbers": missing_numbers,
            "orphan_vote_count": len(orphan_vote_ids),
            "orphan_vote_ids": [
                str(vote_id) for vote_id in orphan_vote_ids
            ],
            "state_exists": state_exists,
            "state_valid": state_valid,
            "actual_latest_block_number": actual_latest_number,
            "actual_latest_block_hash": actual_latest_hash,
            "blocks": report,
        }

    @staticmethod
    def verify():
        """Compatibility method for existing callers."""
        return BlockchainValidator.verify_detailed()["chain_valid"]

    @staticmethod
    def verify_block(block):
        """
        Verify one block's contents.
        Chain linkage is checked only by verify_detailed().
        """

        verified, reason, legacy_block = (
            BlockchainValidator._verify_block_content(block)
        )

        return verified, reason

    @staticmethod
    def verify_election(election):
        """
        Verify blocks belonging to one election and also check
        the integrity of the complete blockchain.
        """

        chain_verification = BlockchainValidator.verify_detailed()

        blocks = (
            BlockchainBlock.objects
            .select_related("vote", "vote__candidate")
            .filter(
                vote__candidate__position__election=election
            )
            .order_by("block_number")
        )

        report = []

        for block in blocks:
            verified, reason = BlockchainValidator.verify_block(block)

            report.append({
                "block_number": block.block_number,
                "vote_id": str(block.vote_id),
                "candidate": str(block.vote.candidate),
                "verified": verified,
                "reason": reason,
            })

        verified_blocks = sum(
            item["verified"] for item in report
        )
        invalid_blocks = len(report) - verified_blocks

        blockchain_valid = (
            chain_verification["chain_valid"]
            and invalid_blocks == 0
        )

        return {
            "blockchain_valid": blockchain_valid,
            "verified_blocks": verified_blocks,
            "invalid_blocks": invalid_blocks,
            "total_blocks": len(report),
            "global_chain_valid": chain_verification["chain_valid"],
            "missing_block_numbers": (
                chain_verification["missing_block_numbers"]
            ),
            "orphan_vote_count": (
                chain_verification["orphan_vote_count"]
            ),
            "state_valid": chain_verification["state_valid"],
            "report": report,
        }





