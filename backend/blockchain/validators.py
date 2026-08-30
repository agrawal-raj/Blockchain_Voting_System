from .models import BlockchainBlock


class BlockchainValidator:

    @staticmethod
    def verify():
        from .services import BlockchainService

        previous_hash = "0" * 64

        blocks = BlockchainBlock.objects.select_related(
            "vote",
            "vote__candidate",
            "vote__candidate__position",
            "vote__candidate__position__election",
            "vote__candidate__position__election__organization",
        ).order_by("block_number")

        for block in blocks:

            recalculated_merkle = (
                BlockchainService.generate_merkle_root(
                    block.vote
                )
            )

            if recalculated_merkle != block.merkle_root:
                return False

            block_data = (
                f"{block.block_number}"
                f"{block.previous_hash}"
                f"{block.merkle_root}"
                f"{block.vote.id}"
                f"{block.vote.voted_at.isoformat()}"
                f"{block.nonce}"
            )

            recalculated_hash = (
                BlockchainService.generate_hash(
                    block_data
                )
            )

            if recalculated_hash != block.current_hash:
                return False

            if previous_hash != block.previous_hash:
                return False

            previous_hash = block.current_hash

        return True


    @staticmethod
    def verify_block(block):
        """
        Verify one blockchain block.
        Returns (bool, reason)
        """
        from .services import BlockchainService

        recalculated_merkle = BlockchainService.generate_merkle_root(
            block.vote
        )

        if recalculated_merkle != block.merkle_root:
            return False, "Merkle root mismatch."

        block_data = (
            f"{block.block_number}"
            f"{block.previous_hash}"
            f"{block.merkle_root}"
            f"{block.vote.id}"
            f"{block.vote.voted_at.isoformat()}"
            f"{block.nonce}"
        )

        recalculated_hash = BlockchainService.generate_hash(block_data)

        if recalculated_hash != block.current_hash:
            return False, "Current hash mismatch."

        return True, "Block verified successfully."


    @staticmethod
    def verify_election(election):
        """
        Verify blockchain only for one election.
        Returns detailed report.
        """

        blocks = BlockchainBlock.objects.select_related(
            "vote",
            "vote__candidate",
            "vote__candidate__position",
        ).filter(
            vote__candidate__position__election=election
        ).order_by("block_number")

        report = []

        verified = 0
        invalid = 0

        for block in blocks:

            status, reason = BlockchainValidator.verify_block(block)

            if status:
                verified += 1
            else:
                invalid += 1

            report.append({
                "block_number": block.block_number,
                "vote_id": block.vote.id,
                "candidate": (
                    f"{block.vote.candidate.first_name} "
                    f"{block.vote.candidate.last_name}"
                ),
                "verified": status,
                "reason": reason,
            })

        return {
            "blockchain_valid": invalid == 0,
            "verified_blocks": verified,
            "invalid_blocks": invalid,
            "total_blocks": blocks.count(),
            "report": report,
        }