from django.db import models

from common.models import BaseModel
from voting.models import Vote


class BlockchainBlock(BaseModel):

    block_number = models.PositiveIntegerField(
        unique=True,
    )

    vote = models.OneToOneField(
        Vote,
        on_delete=models.PROTECT,
        related_name="block",
    )

    previous_hash = models.CharField(
        max_length=64,
    )

    current_hash = models.CharField(
        max_length=64,
        unique=True,
    )

    nonce = models.PositiveIntegerField(
        default=0,
    )

    merkle_root = models.CharField(
        max_length=64,
    )
    vote_snapshot = models.JSONField(
        null=True,
        blank=True,
        editable=False,
    )

    class Meta:
        ordering = [
            "block_number"
        ]

    def __str__(self):
        return f"Block #{self.block_number}"



class BlockchainState(models.Model):
    """
    Maintains the latest blockchain position.
    A single row is locked during block creation.
    """

    id = models.PositiveSmallIntegerField(
        primary_key=True,
        default=1,
        editable=False,
    )

    latest_block_number = models.PositiveIntegerField(default=0)

    latest_block_hash = models.CharField(
        max_length=64,
        default="0" * 64,
    )

    def __str__(self):
        return (
            f"Blockchain State - "
            f"Block #{self.latest_block_number}"
        )