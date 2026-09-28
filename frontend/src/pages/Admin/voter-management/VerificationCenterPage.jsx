import {
    useEffect,
    useMemo,
    useState,
} from "react";

import { toast } from "react-hot-toast";

import DashboardLayout
    from "../../../components/layout/DashboardLayout";

import PageHeader
    from "../../../components/layout/PageHeader";

import Card
    from "../../../components/common/Card";

import Button
    from "../../../components/common/Button";

import Table
    from "../../../components/common/Table";

import Modal
    from "../../../components/common/Modal";

import StatusBadge
    from "../../../components/common/StatusBadge";

import electionService
    from "../../../services/electionService";

import voterRegistrationService
    from "../../../services/voterRegistrationService";

import verificationService
    from "../../../services/verificationService";


const EMPTY_SUMMARY = {
    total_registrations: 0,
    pending: 0,
    auto_verified: 0,
    manual_verified: 0,
    review_required: 0,
    rejected: 0,
};


export default function VerificationCenterPage() {

    const [elections, setElections] =
        useState([]);

    const [
        selectedElection,
        setSelectedElection,
    ] = useState("");

    const [registrations, setRegistrations] =
        useState([]);

    const [summary, setSummary] =
        useState(EMPTY_SUMMARY);

    const [loading, setLoading] =
        useState(false);

    const [
        actionLoading,
        setActionLoading,
    ] = useState(false);

    const [
        statusFilter,
        setStatusFilter,
    ] = useState("");

    const [
        selectedRegistration,
        setSelectedRegistration,
    ] = useState(null);

    const [notes, setNotes] =
        useState("");


    useEffect(() => {

        loadElections();

    }, []);


    useEffect(() => {

        if (!selectedElection) {

            setRegistrations([]);
            setSummary(
                EMPTY_SUMMARY
            );

            return;
        }

        loadVerificationData();

    }, [
        selectedElection,
        statusFilter,
    ]);


    const loadElections =
        async () => {

            try {

                const data =
                    await electionService
                        .getElectionOptions();

                setElections(
                    Array.isArray(data)
                        ? data
                        : []
                );

            }
            catch (error) {

                console.error(
                    error
                );

                toast.error(
                    "Unable to load elections."
                );
            }
        };


    const loadVerificationData =
        async () => {

            if (!selectedElection) {
                return;
            }

            try {

                setLoading(true);

                const [
                    summaryData,
                    registrationData,
                ] = await Promise.all([

                    verificationService
                        .getSummary(
                            selectedElection
                        ),

                    voterRegistrationService
                        .getRegistrations(
                            selectedElection,
                            {
                                verificationStatus:
                                    statusFilter,
                            }
                        ),
                ]);

                setSummary({
                    ...EMPTY_SUMMARY,
                    ...summaryData,
                });

                setRegistrations(
                    Array.isArray(
                        registrationData?.results
                    )
                        ? registrationData.results
                        : []
                );

            }
            catch (error) {

                console.error(
                    error
                );

                toast.error(
                    getErrorMessage(
                        error,
                        "Unable to load verification data."
                    )
                );

            }
            finally {

                setLoading(false);
            }
        };


    const handleAutoVerify =
        async (
            registration
        ) => {

            try {

                setActionLoading(true);

                const result =
                    await verificationService
                        .autoVerifyRegistration(
                            registration.id
                        );

                toast.success(
                    `Verification completed: ${
                        formatStatus(
                            result
                                .verification_status
                        )
                    }`
                );

                await loadVerificationData();

            }
            catch (error) {

                toast.error(
                    getErrorMessage(
                        error,
                        "Automatic verification failed."
                    )
                );

            }
            finally {

                setActionLoading(false);
            }
        };


    const handleBulkVerify =
        async () => {

            if (!selectedElection) {
                return;
            }

            try {

                setActionLoading(true);

                const result =
                    await verificationService
                        .bulkAutoVerify(
                            selectedElection
                        );

                toast.success(
                    `Processed ${result.processed || 0} registration(s).`
                );

                if (
                    Array.isArray(
                        result.errors
                    ) &&
                    result.errors.length
                ) {

                    toast.error(
                        `${result.errors.length} registration(s) could not be processed.`
                    );
                }

                await loadVerificationData();

            }
            catch (error) {

                toast.error(
                    getErrorMessage(
                        error,
                        "Bulk verification failed."
                    )
                );

            }
            finally {

                setActionLoading(false);
            }
        };


    const openReview = (
        registration
    ) => {

        setSelectedRegistration(
            registration
        );

        setNotes(
            registration.notes || ""
        );
    };


    const closeReview = () => {

        if (actionLoading) {
            return;
        }

        setSelectedRegistration(
            null
        );

        setNotes("");
    };


    const handleApprove =
        async () => {

            if (!selectedRegistration) {
                return;
            }

            try {

                setActionLoading(true);

                await verificationService
                    .approve(
                        selectedRegistration.id,
                        notes
                    );

                toast.success(
                    "Voter registration manually verified."
                );

                closeReview();

                await loadVerificationData();

            }
            catch (error) {

                toast.error(
                    getErrorMessage(
                        error,
                        "Unable to approve registration."
                    )
                );

            }
            finally {

                setActionLoading(false);
            }
        };


    const handleReject =
        async () => {

            if (!selectedRegistration) {
                return;
            }

            if (!notes.trim()) {

                toast.error(
                    "Please enter a rejection reason."
                );

                return;
            }

            try {

                setActionLoading(true);

                await verificationService
                    .reject(
                        selectedRegistration.id,
                        notes.trim()
                    );

                toast.success(
                    "Voter registration rejected."
                );

                closeReview();

                await loadVerificationData();

            }
            catch (error) {

                toast.error(
                    getErrorMessage(
                        error,
                        "Unable to reject registration."
                    )
                );

            }
            finally {

                setActionLoading(false);
            }
        };


    const selectedElectionTitle =
        useMemo(() => {

            return (
                elections.find(
                    (election) =>
                        String(
                            election.id
                        ) ===
                        String(
                            selectedElection
                        )
                )?.title ||
                "Selected Election"
            );

        }, [
            elections,
            selectedElection,
        ]);


    const columns = [

        {
            key: "applicant",
            label: "Applicant",

            render: (
                registration
            ) => {

                const responses =
                    registration.responses ||
                    {};

                const name =
                    `${responses.first_name || ""} ${
                        responses.last_name || ""
                    }`.trim();

                return (

                    <div>

                        <p className="font-medium">
                            {
                                name ||
                                registration.voter
                                    ?.full_name ||
                                "Unactivated Voter"
                            }
                        </p>

                        <p className="text-xs text-gray-500">
                            {
                                responses.email ||
                                registration.voter
                                    ?.email ||
                                "—"
                            }
                        </p>

                    </div>
                );
            },
        },

        {
            key: "registration_status",
            label: "Registration",

            render: (
                registration
            ) => (

                <StatusBadge
                    status={
                        registration
                            .registration_status
                    }
                />
            ),
        },

        {
            key: "verification_status",
            label: "Verification",

            render: (
                registration
            ) => (

                <StatusBadge
                    status={
                        registration
                            .verification_status
                    }
                />
            ),
        },

        {
            key: "verification_method",
            label: "Method",

            render: (
                registration
            ) => (
                registration
                    .verification_method ||
                "—"
            ),
        },

        {
            key: "matched",
            label: "Official Match",

            render: (
                registration
            ) => (
                registration.matched_record
                    ? "Yes"
                    : "No"
            ),
        },

    ];


    return (

        <DashboardLayout>

            <PageHeader
                title="Verification Center"
                subtitle="Automatically verify voter registrations and review exceptions"
            />


            <Card>

                <label className="block text-sm font-medium mb-1">
                    Election
                </label>

                <select
                    value={
                        selectedElection
                    }
                    onChange={(
                        event
                    ) => {

                        setSelectedElection(
                            event.target.value
                        );

                        setStatusFilter("");
                    }}
                    className="w-full md:w-96 border rounded px-3 py-2 bg-white"
                >

                    <option value="">
                        Select Election
                    </option>

                    {
                        elections.map(
                            (
                                election
                            ) => (

                                <option
                                    key={
                                        election.id
                                    }
                                    value={
                                        election.id
                                    }
                                >
                                    {
                                        election.title
                                    }
                                </option>
                            )
                        )
                    }

                </select>

            </Card>


            {
                selectedElection && (

                    <>
                        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">

                            <SummaryCard
                                label="Total"
                                value={
                                    summary
                                        .total_registrations
                                }
                            />

                            <SummaryCard
                                label="Pending"
                                value={
                                    summary.pending
                                }
                            />

                            <SummaryCard
                                label="Auto Verified"
                                value={
                                    summary
                                        .auto_verified
                                }
                            />

                            <SummaryCard
                                label="Manual Verified"
                                value={
                                    summary
                                        .manual_verified
                                }
                            />

                            <SummaryCard
                                label="Review Required"
                                value={
                                    summary
                                        .review_required
                                }
                            />

                            <SummaryCard
                                label="Rejected"
                                value={
                                    summary.rejected
                                }
                            />

                        </div>


                        <Card>

                            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-5">

                                <div>

                                    <h2 className="text-lg font-semibold">
                                        {
                                            selectedElectionTitle
                                        }
                                    </h2>

                                    <p className="text-sm text-gray-500">
                                        Verification Queue
                                    </p>

                                </div>


                                <div className="flex gap-2">

                                    <select
                                        value={
                                            statusFilter
                                        }
                                        onChange={(
                                            event
                                        ) =>
                                            setStatusFilter(
                                                event.target.value
                                            )
                                        }
                                        className="border rounded px-3 py-2 bg-white"
                                    >

                                        <option value="">
                                            All Statuses
                                        </option>

                                        <option value="PENDING">
                                            Pending
                                        </option>

                                        <option value="REVIEW_REQUIRED">
                                            Review Required
                                        </option>

                                        <option value="AUTO_VERIFIED">
                                            Auto Verified
                                        </option>

                                        <option value="MANUAL_VERIFIED">
                                            Manual Verified
                                        </option>

                                        <option value="REJECTED">
                                            Rejected
                                        </option>

                                    </select>


                                    <Button
                                        onClick={
                                            handleBulkVerify
                                        }
                                        disabled={
                                            actionLoading
                                        }
                                    >
                                        Auto Verify Pending
                                    </Button>

                                </div>

                            </div>


                            <Table
                                columns={
                                    columns
                                }
                                data={
                                    registrations
                                }
                                loading={
                                    loading
                                }
                                renderActions={(
                                    registration
                                ) => (

                                    <div className="flex gap-2">

                                        {
                                            registration
                                                .verification_status ===
                                                "PENDING" && (

                                                <Button
                                                    onClick={() =>
                                                        handleAutoVerify(
                                                            registration
                                                        )
                                                    }
                                                    disabled={
                                                        actionLoading
                                                    }
                                                >
                                                    Auto Verify
                                                </Button>
                                            )
                                        }


                                        {
                                            registration
                                                .verification_status ===
                                                "REVIEW_REQUIRED" && (

                                                <Button
                                                    variant="secondary"
                                                    onClick={() =>
                                                        openReview(
                                                            registration
                                                        )
                                                    }
                                                >
                                                    Review
                                                </Button>
                                            )
                                        }

                                    </div>
                                )}
                            />

                        </Card>
                    </>
                )
            }


            <Modal
                open={
                    Boolean(
                        selectedRegistration
                    )
                }
                title="Manual Verification Review"
                onClose={
                    closeReview
                }
            >

                {
                    selectedRegistration && (

                        <div className="space-y-5">

                            <div className="grid grid-cols-2 gap-4">

                                <Info
                                    label="Verification Status"
                                    value={
                                        formatStatus(
                                            selectedRegistration
                                                .verification_status
                                        )
                                    }
                                />

                                <Info
                                    label="Official Record Match"
                                    value={
                                        selectedRegistration
                                            .matched_record
                                            ? "Yes"
                                            : "No"
                                    }
                                />

                            </div>


                            <div>

                                <h3 className="font-semibold mb-2">
                                    Submitted Information
                                </h3>

                                <div className="border rounded divide-y">

                                    {
                                        Object.entries(
                                            selectedRegistration
                                                .responses ||
                                            {}
                                        ).map(
                                            ([
                                                key,
                                                value,
                                            ]) => (

                                                <div
                                                    key={
                                                        key
                                                    }
                                                    className="grid grid-cols-3 gap-3 p-3"
                                                >

                                                    <span className="text-sm font-medium text-gray-600">
                                                        {
                                                            formatField(
                                                                key
                                                            )
                                                        }
                                                    </span>

                                                    <span className="col-span-2 text-sm break-words">
                                                        {
                                                            String(
                                                                value ??
                                                                "—"
                                                            )
                                                        }
                                                    </span>

                                                </div>
                                            )
                                        )
                                    }

                                </div>

                            </div>


                            {
                                selectedRegistration
                                    .notes && (

                                    <div>

                                        <p className="text-sm font-medium mb-1">
                                            Automatic Verification Note
                                        </p>

                                        <div className="bg-gray-50 border rounded p-3 text-sm">
                                            {
                                                selectedRegistration
                                                    .notes
                                            }
                                        </div>

                                    </div>
                                )
                            }


                            <div>

                                <label className="block text-sm font-medium mb-1">
                                    Admin Notes
                                </label>

                                <textarea
                                    value={
                                        notes
                                    }
                                    onChange={(
                                        event
                                    ) =>
                                        setNotes(
                                            event.target.value
                                        )
                                    }
                                    rows={4}
                                    className="w-full border rounded px-3 py-2"
                                    placeholder="Enter review notes or rejection reason..."
                                />

                            </div>


                            <div className="flex justify-end gap-2">

                                <Button
                                    variant="danger"
                                    onClick={
                                        handleReject
                                    }
                                    disabled={
                                        actionLoading
                                    }
                                >
                                    Reject
                                </Button>

                                <Button
                                    onClick={
                                        handleApprove
                                    }
                                    disabled={
                                        actionLoading
                                    }
                                >
                                    Approve
                                </Button>

                            </div>

                        </div>
                    )
                }

            </Modal>

        </DashboardLayout>
    );
}


function SummaryCard({
    label,
    value,
}) {

    return (

        <Card>

            <p className="text-sm text-gray-500">
                {label}
            </p>

            <p className="text-2xl font-bold mt-1">
                {value || 0}
            </p>

        </Card>
    );
}


function Info({
    label,
    value,
}) {

    return (

        <div>

            <p className="text-xs text-gray-500">
                {label}
            </p>

            <p className="font-medium">
                {value || "—"}
            </p>

        </div>
    );
}


function formatStatus(
    value
) {

    if (!value) {
        return "—";
    }

    return value
        .replaceAll("_", " ")
        .toLowerCase()
        .replace(
            /\b\w/g,
            (character) =>
                character.toUpperCase()
        );
}


function formatField(
    value
) {

    return String(value)
        .replaceAll("_", " ")
        .replace(
            /\b\w/g,
            (character) =>
                character.toUpperCase()
        );
}


function getErrorMessage(
    error,
    fallback
) {

    return (
        error.response?.data?.message ||
        error.response?.data?.detail ||
        fallback
    );
}