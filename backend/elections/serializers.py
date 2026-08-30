from rest_framework import serializers

from .models import Election


class ElectionSerializer(serializers.ModelSerializer):

    created_by_name = serializers.SerializerMethodField()

    organization_name = serializers.CharField(
        source="organization.name",
        read_only=True
    )

    class Meta:
        model = Election
        fields = "__all__"
        read_only_fields = (
            "id",
            "created_by",
            "created_at",
            "updated_at",
        )

    def get_created_by_name(self, obj):
        return f"{obj.created_by.first_name} {obj.created_by.last_name}"


class VoterElectionSerializer(serializers.ModelSerializer):

    organization_name = serializers.CharField(
        source="organization.name",
        read_only=True,
    )

    eligibility_status = serializers.SerializerMethodField()
    eligibility_reason = serializers.SerializerMethodField()

    class Meta:
        model = Election
        fields = [
            "id",
            "title",
            "description",
            "status",
            "start_date",
            "end_date",
            "organization_name",
            "eligibility_status",
            "eligibility_reason",
        ]

    def get_eligibility_status(self, obj):
        eligibility = obj.voter_eligibilities.filter(
            voter=self.context["request"].user
        ).first()

        return eligibility.status if eligibility else None

    def get_eligibility_reason(self, obj):
        eligibility = obj.voter_eligibilities.filter(
            voter=self.context["request"].user
        ).first()

        return eligibility.reason if eligibility else None