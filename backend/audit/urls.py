from django.urls import path

from .views import AuditLogListView, ElectionAuditReportView

urlpatterns = [

    path(
        "logs/",
        AuditLogListView.as_view(),
        name="audit_logs",
    ),
    path(
    "elections/<uuid:election_id>/report/",
    ElectionAuditReportView.as_view(),
    name="election_audit_report",
    ),

]