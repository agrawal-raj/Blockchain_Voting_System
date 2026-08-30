from .models import AuditLog


class AuditService:

    @staticmethod
    def log(
        user,
        action,
        module,
        description,
        request=None,
        object_id="",
    ):

        ip = None
        user_agent = ""

        if request:

            ip = request.META.get(
                "REMOTE_ADDR"
            )

            user_agent = request.META.get(
                "HTTP_USER_AGENT",
                "",
            )

        AuditLog.objects.create(

            user=user,

            action=action,

            module=module,

            object_id=object_id,

            description=description,

            ip_address=ip,

            user_agent=user_agent,

        )


    @staticmethod
    def log_login(user, request=None):

        AuditService.log(
            user=user,
            action=AuditLog.Action.LOGIN,
            module="Authentication",
            description=f"{user.email} logged in.",
            request=request,
        )

    @staticmethod
    def log_logout(user, request=None):

        AuditService.log(
            user=user,
            action=AuditLog.Action.LOGOUT,
            module="Authentication",
            description=f"{user.email} logged out.",
            request=request,
        )


    @staticmethod
    def log_blockchain_verification(
        user,
        election,
        verification,
        request=None,
    ):
        """
        Save blockchain verification result in AuditLog.
        """

        description = (
        f"Blockchain verification completed for election "
        f"'{election.title}'. "
        f"Verified: {verification['verified_blocks']}/"
        f"{verification['total_blocks']} blocks. "
        f"Invalid: {verification['invalid_blocks']}."
        )

        return AuditLog.objects.create(
            user=user,
            action=AuditLog.Action.BLOCKCHAIN_VERIFIED,
            module="BLOCKCHAIN",
            object_id=str(election.id),
            description=description,
            ip_address=getattr(request, "META", {}).get("REMOTE_ADDR") if request else None,
            user_agent=getattr(request, "META", {}).get("HTTP_USER_AGENT", "") if request else "",
        )


    @staticmethod
    def log_results_calculated(user, election, request=None):

        return AuditLog.objects.create(
        user=user,
        action=AuditLog.Action.RESULTS_CALCULATED,
        module="RESULTS",
        object_id=str(election.id),
        description=f"Election results calculated for '{election.title}'.",
        ip_address=getattr(request, "META", {}).get("REMOTE_ADDR") if request else None,
        user_agent=getattr(request, "META", {}).get("HTTP_USER_AGENT", "") if request else "",
    )


    @staticmethod
    def log_results_published(user, election, request=None):

        return AuditLog.objects.create(
        user=user,
        action=AuditLog.Action.RESULTS_PUBLISHED,
        module="RESULTS",
        object_id=str(election.id),
        description=f"Election results published for '{election.title}'.",
        ip_address=getattr(request, "META", {}).get("REMOTE_ADDR") if request else None,
        user_agent=getattr(request, "META", {}).get("HTTP_USER_AGENT", "") if request else "",
    )


    @staticmethod
    def generate_election_audit_report(user, election, request=None):
        from blockchain.services import BlockchainService

        report = BlockchainService.generate_election_audit_report(election)

        AuditLog.objects.create(
            user=user,
            action=AuditLog.Action.AUDIT_REPORT_GENERATED,
            module="AUDIT",
            object_id=str(election.id),
            description=(
                f"Blockchain audit report generated for election "
                f"'{election.title}'. "
                f"Verified blocks: {report['verified_blocks']}, "
                f"Invalid blocks: {report['invalid_blocks']}."
            ),
            ip_address=getattr(request, "META", {}).get("REMOTE_ADDR") if request else None,
            user_agent=getattr(request, "META", {}).get("HTTP_USER_AGENT", "") if request else "",
        )

        return report