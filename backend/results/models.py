from elections.models import Election
from candidates.models import Candidate, Position
from common.models import BaseModel
from django.db import models


class ElectionResult(BaseModel):
    """
    Official result snapshot for one position in one election.
    Created only once after election completion.
    """

    election = models.ForeignKey(
        Election,
        on_delete=models.CASCADE,
        related_name="results",
    )

    position = models.ForeignKey(
        Position,
        on_delete=models.CASCADE,
        related_name="results",
    )

    winner = models.ForeignKey(
        Candidate,
        on_delete=models.SET_NULL,
        related_name="won_results",
        null=True,
        blank=True,
    )

    is_tie = models.BooleanField(default=False)

    total_votes_cast = models.PositiveIntegerField(default=0)

    winner_votes = models.PositiveIntegerField(default=0)

    winner_percentage = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        default=0,
    )

    turnout_percentage = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        default=0,
    )

    is_published = models.BooleanField(default=False)

    calculated_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["position__title"]
        constraints = [
            models.UniqueConstraint(
                fields=["election", "position"],
                name="unique_result_per_position",
            )
        ]

    def __str__(self):
        return (
            f"{self.election.title} - "
            f"{self.position.title}"
        )