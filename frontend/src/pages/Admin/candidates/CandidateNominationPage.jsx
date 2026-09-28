import {
    useEffect,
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

import candidateNominationService
    from "../../../services/candidateNominationService";


const STATUS_OPTIONS = [
    {
        value: "",
        label: "All Statuses",
    },
    {
        value: "PENDING",
        label: "Pending",
    },
    {
        value: "APPROVED",
        label: "Approved",
    },
    {
        value: "REJECTED",
        label: "Rejected",
    },
    {
        value: "WITHDRAWN",
        label: "Withdrawn",
    },
];


const formatDateTime = (value) => {

    if (!value) {
        return "—";
    }

    const date = new Date(value);

    if (Number.isNaN(
        date.getTime()
    )) {
        return value;
    }

    return date.toLocaleString();
};


const getErrorMessage = (
    error,
    fallback
) => {

    return (
        error.response?.data?.message
        || error.response?.data?.detail
        || fallback
    );
};


export default function CandidateNominationPage() {

    /*
     * ============================================================
     * DATA STATE
     * ============================================================
     */

    const [
        elections,
        setElections,
    ] = useState([]);

    const [
        nominations,
        setNominations,
    ] = useState([]);

    const [
        statistics,
        setStatistics,
    ] = useState({
        total: 0,
        pending: 0,
        approved: 0,
        rejected: 0,
        withdrawn: 0,
    });


    /*
     * ============================================================
     * FILTER STATE
     * ============================================================
     */

    const [
        selectedElectionId,
        setSelectedElectionId,
    ] = useState("");

    const [
        selectedStatus,
        setSelectedStatus,
    ] = useState("");

    const [
        search,
        setSearch,
    ] = useState("");


    /*
     * ============================================================
     * LOADING STATE
     * ============================================================
     */

    const [
        loading,
        setLoading,
    ] = useState(false);

    const [
        statisticsLoading,
        setStatisticsLoading,
    ] = useState(false);

    const [
        detailLoading,
        setDetailLoading,
    ] = useState(false);

    const [
        actionLoading,
        setActionLoading,
    ] = useState(false);


    /*
     * ============================================================
     * DETAIL MODAL STATE
     * ============================================================
     */

    const [
        selectedNomination,
        setSelectedNomination,
    ] = useState(null);

    const [
        detailModalOpen,
        setDetailModalOpen,
    ] = useState(false);


    /*
     * ============================================================
     * REJECTION MODAL STATE
     * ============================================================
     */

    const [
        rejectModalOpen,
        setRejectModalOpen,
    ] = useState(false);

    const [
        rejectionReason,
        setRejectionReason,
    ] = useState("");


    /*
     * ============================================================
     * INITIAL LOAD
     * ============================================================
     */

    useEffect(() => {

        loadElectionOptions();

    }, []);


    /*
     * ============================================================
     * FILTERED DATA LOAD
     * ============================================================
     */

    useEffect(() => {

        loadNominations();
        loadStatistics();

    }, [
        selectedElectionId,
        selectedStatus,
    ]);


    /*
     * ============================================================
     * SEARCH DEBOUNCE
     * ============================================================
     */

    useEffect(() => {

        const timer = setTimeout(
            () => {

                loadNominations();

            },
            350
        );

        return () => {
            clearTimeout(timer);
        };

    }, [search]);


    /*
     * ============================================================
     * LOAD ELECTION OPTIONS
     * ============================================================
     */

    const loadElectionOptions = async () => {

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
                "Failed to load elections:",
                error
            );

            setElections([]);

            toast.error(
                "Unable to load elections."
            );

        }

    };


    /*
     * ============================================================
     * LOAD NOMINATIONS
     * ============================================================
     */

    const loadNominations = async () => {

        try {

            setLoading(true);

            const params = {};

            if (selectedElectionId) {

                params.election =
                    selectedElectionId;

            }

            if (selectedStatus) {

                params.status =
                    selectedStatus;

            }

            if (search.trim()) {

                params.search =
                    search.trim();

            }

            const data =
                await candidateNominationService
                    .getNominations(
                        params
                    );

            setNominations(
                Array.isArray(data)
                    ? data
                    : []
            );

        }
        catch (error) {

            console.error(
                "Failed to load candidate nominations:",
                error
            );

            setNominations([]);

            toast.error(
                getErrorMessage(
                    error,
                    "Unable to load candidate nominations."
                )
            );

        }
        finally {

            setLoading(false);

        }

    };


    /*
     * ============================================================
     * LOAD STATISTICS
     * ============================================================
     */

    const loadStatistics = async () => {

        try {

            setStatisticsLoading(true);

            const params = {};

            if (selectedElectionId) {

                params.election =
                    selectedElectionId;

            }

            const data =
                await candidateNominationService
                    .getStatistics(
                        params
                    );

            setStatistics({
                total:
                    data?.total ?? 0,

                pending:
                    data?.pending ?? 0,

                approved:
                    data?.approved ?? 0,

                rejected:
                    data?.rejected ?? 0,

                withdrawn:
                    data?.withdrawn ?? 0,
            });

        }
        catch (error) {

            console.error(
                "Failed to load nomination statistics:",
                error
            );

            setStatistics({
                total: 0,
                pending: 0,
                approved: 0,
                rejected: 0,
                withdrawn: 0,
            });

        }
        finally {

            setStatisticsLoading(false);

        }

    };


    /*
     * ============================================================
     * OPEN NOMINATION DETAILS
     * ============================================================
     */

    const openNominationDetails = async (
        nominationId
    ) => {

        try {

            setDetailLoading(true);

            setSelectedNomination(
                null
            );

            setDetailModalOpen(
                true
            );

            const data =
                await candidateNominationService
                    .getNomination(
                        nominationId
                    );

            setSelectedNomination(
                data
            );

        }
        catch (error) {

            console.error(
                "Failed to load nomination details:",
                error
            );

            toast.error(
                getErrorMessage(
                    error,
                    "Unable to load nomination details."
                )
            );

            setDetailModalOpen(
                false
            );

        }
        finally {

            setDetailLoading(
                false
            );

        }

    };
        /*
     * ============================================================
     * CLOSE DETAIL MODAL
     * ============================================================
     */

    const closeDetailModal = () => {

        if (
            detailLoading
            || actionLoading
        ) {
            return;
        }

        setDetailModalOpen(
            false
        );

        setSelectedNomination(
            null
        );

        setRejectionReason(
            ""
        );

    };


    /*
     * ============================================================
     * APPROVE NOMINATION
     * ============================================================
     */

    const handleApproveNomination = async (
        nomination
    ) => {

        if (
            !nomination?.id
            || nomination.status !== "PENDING"
        ) {
            return;
        }

        const confirmed =
            window.confirm(
                `Approve the nomination for ` +
                `"${nomination.voter_name}"?\n\n` +
                `A Candidate record will be created automatically.`
            );

        if (!confirmed) {
            return;
        }

        try {

            setActionLoading(
                true
            );

            await candidateNominationService
                .approveNomination(
                    nomination.id
                );

            toast.success(
                "Candidate nomination approved successfully."
            );

            await Promise.all([
                loadNominations(),
                loadStatistics(),
            ]);

            /*
             * If approval was performed from
             * the detail modal, refresh the
             * displayed nomination too.
             */
            if (
                detailModalOpen
                && selectedNomination?.id
                    === nomination.id
            ) {

                const refreshed =
                    await candidateNominationService
                        .getNomination(
                            nomination.id
                        );

                setSelectedNomination(
                    refreshed
                );

            }

        }
        catch (error) {

            console.error(
                "Approve nomination error:",
                error
            );

            toast.error(
                getErrorMessage(
                    error,
                    "Unable to approve nomination."
                )
            );

        }
        finally {

            setActionLoading(
                false
            );

        }

    };


    /*
     * ============================================================
     * OPEN REJECTION MODAL
     * ============================================================
     */

    const openRejectModal = (
        nomination
    ) => {

        if (
            !nomination?.id
            || nomination.status !== "PENDING"
        ) {
            return;
        }

        setSelectedNomination(
            nomination
        );

        setRejectionReason(
            ""
        );

        setRejectModalOpen(
            true
        );

    };


    /*
     * ============================================================
     * CLOSE REJECTION MODAL
     * ============================================================
     */

    const closeRejectModal = () => {

        if (actionLoading) {
            return;
        }

        setRejectModalOpen(
            false
        );

        setRejectionReason(
            ""
        );

    };


    /*
     * ============================================================
     * REJECT NOMINATION
     * ============================================================
     */

    const handleRejectNomination = async () => {

        if (
            !selectedNomination?.id
        ) {
            return;
        }

        const reason =
            rejectionReason.trim();

        if (!reason) {

            toast.error(
                "Please enter a rejection reason."
            );

            return;
        }

        try {

            setActionLoading(
                true
            );

            await candidateNominationService
                .rejectNomination(
                    selectedNomination.id,
                    reason
                );

            toast.success(
                "Candidate nomination rejected successfully."
            );

            setRejectModalOpen(
                false
            );

            setRejectionReason(
                ""
            );

            await Promise.all([
                loadNominations(),
                loadStatistics(),
            ]);

            /*
             * Refresh detail if the detail
             * modal is still open underneath.
             */
            if (detailModalOpen) {

                const refreshed =
                    await candidateNominationService
                        .getNomination(
                            selectedNomination.id
                        );

                setSelectedNomination(
                    refreshed
                );

            }
            else {

                setSelectedNomination(
                    null
                );

            }

        }
        catch (error) {

            console.error(
                "Reject nomination error:",
                error
            );

            toast.error(
                getErrorMessage(
                    error,
                    "Unable to reject nomination."
                )
            );

        }
        finally {

            setActionLoading(
                false
            );

        }

    };


    /*
     * ============================================================
     * TABLE COLUMNS
     * ============================================================
     */

    const columns = [

        {
            key: "voter_name",
            label: "Applicant",

            render: (row) => (

                <div>

                    <div className="font-medium text-gray-900">
                        {
                            row.voter_name
                            || "—"
                        }
                    </div>

                    <div className="text-xs text-gray-500 mt-1">
                        {
                            row.voter_email
                            || "—"
                        }
                    </div>

                </div>

            ),
        },

        {
            key: "election_title",
            label: "Election",

            render: (row) => (
                <span>
                    {
                        row.election_title
                        || "—"
                    }
                </span>
            ),
        },

        {
            key: "position_title",
            label: "Position",

            render: (row) => (
                <span>
                    {
                        row.position_title
                        || "—"
                    }
                </span>
            ),
        },

        {
            key: "status",
            label: "Status",

            render: (row) => (

                <StatusBadge
                    status={
                        row.status
                    }
                />

            ),
        },

        {
            key: "submitted_at",
            label: "Submitted",

            render: (row) => (
                <span className="whitespace-nowrap">
                    {
                        formatDateTime(
                            row.submitted_at
                        )
                    }
                </span>
            ),
        },

    ];


    /*
     * ============================================================
     * SUMMARY CARDS
     * ============================================================
     */

    const summaryCards = [

        {
            label: "Total",
            value:
                statistics.total,
        },

        {
            label: "Pending",
            value:
                statistics.pending,
        },

        {
            label: "Approved",
            value:
                statistics.approved,
        },

        {
            label: "Rejected",
            value:
                statistics.rejected,
        },

        {
            label: "Withdrawn",
            value:
                statistics.withdrawn,
        },

    ];
        /*
     * ============================================================
     * PAGE UI
     * ============================================================
     */

    return (

        <DashboardLayout>

            <PageHeader
                title="Candidate Nominations"
                subtitle={
                    "Review candidate nomination applications, " +
                    "approve eligible candidates, or reject applications."
                }
            />


            {/* =====================================================
                SUMMARY
            ===================================================== */}

            <div className="
                grid
                grid-cols-1
                sm:grid-cols-2
                lg:grid-cols-5
                gap-4
                mb-6
            ">

                {
                    summaryCards.map(
                        (item) => (

                            <div
                                key={item.label}
                                className="
                                    bg-white
                                    border
                                    rounded-xl
                                    shadow-sm
                                    p-5
                                "
                            >

                                <div className="
                                    text-sm
                                    text-gray-500
                                ">
                                    {item.label}
                                </div>

                                <div className="
                                    text-2xl
                                    font-bold
                                    mt-2
                                    text-gray-900
                                ">
                                    {
                                        statisticsLoading
                                            ? "..."
                                            : item.value
                                    }
                                </div>

                            </div>

                        )
                    )
                }

            </div>


            {/* =====================================================
                FILTERS + TABLE
            ===================================================== */}

            <Card>

                <div className="
                    grid
                    grid-cols-1
                    md:grid-cols-3
                    gap-4
                    mb-6
                ">

                    {/* Election Filter */}

                    <div>

                        <label className="
                            block
                            text-sm
                            font-medium
                            text-gray-700
                            mb-2
                        ">
                            Election
                        </label>

                        <select
                            value={
                                selectedElectionId
                            }
                            onChange={
                                (event) =>
                                    setSelectedElectionId(
                                        event.target.value
                                    )
                            }
                            className="
                                w-full
                                border
                                rounded-lg
                                px-3
                                py-2
                                bg-white
                            "
                        >

                            <option value="">
                                All Elections
                            </option>

                            {
                                elections.map(
                                    (election) => (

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

                    </div>


                    {/* Status Filter */}

                    <div>

                        <label className="
                            block
                            text-sm
                            font-medium
                            text-gray-700
                            mb-2
                        ">
                            Status
                        </label>

                        <select
                            value={
                                selectedStatus
                            }
                            onChange={
                                (event) =>
                                    setSelectedStatus(
                                        event.target.value
                                    )
                            }
                            className="
                                w-full
                                border
                                rounded-lg
                                px-3
                                py-2
                                bg-white
                            "
                        >

                            {
                                STATUS_OPTIONS.map(
                                    (option) => (

                                        <option
                                            key={
                                                option.value
                                                || "ALL"
                                            }
                                            value={
                                                option.value
                                            }
                                        >
                                            {
                                                option.label
                                            }
                                        </option>

                                    )
                                )
                            }

                        </select>

                    </div>


                    {/* Search */}

                    <div>

                        <label className="
                            block
                            text-sm
                            font-medium
                            text-gray-700
                            mb-2
                        ">
                            Search Applicant
                        </label>

                        <input
                            type="text"
                            value={search}
                            onChange={
                                (event) =>
                                    setSearch(
                                        event.target.value
                                    )
                            }
                            placeholder={
                                "Search by name or email..."
                            }
                            className="
                                w-full
                                border
                                rounded-lg
                                px-3
                                py-2
                            "
                        />

                    </div>

                </div>


                <Table
                    columns={columns}
                    data={nominations}
                    loading={loading}
                    renderActions={
                        (nomination) => (

                            <div className="
                                flex
                                flex-wrap
                                gap-2
                            ">

                                <Button
                                    onClick={
                                        () =>
                                            openNominationDetails(
                                                nomination.id
                                            )
                                    }
                                >
                                    View
                                </Button>


                                {
                                    nomination.status
                                    === "PENDING"
                                    && (

                                        <>

                                            <Button
                                                variant="success"
                                                disabled={
                                                    actionLoading
                                                }
                                                onClick={
                                                    () =>
                                                        handleApproveNomination(
                                                            nomination
                                                        )
                                                }
                                            >
                                                Approve
                                            </Button>


                                            <Button
                                                variant="danger"
                                                disabled={
                                                    actionLoading
                                                }
                                                onClick={
                                                    () =>
                                                        openRejectModal(
                                                            nomination
                                                        )
                                                }
                                            >
                                                Reject
                                            </Button>

                                        </>

                                    )
                                }

                            </div>

                        )
                    }
                />


                {
                    !loading
                    && nominations.length === 0
                    && (

                        <div className="
                            text-center
                            text-gray-500
                            py-8
                        ">
                            No candidate nominations found.
                        </div>

                    )
                }

            </Card>


            {/* =====================================================
                NOMINATION DETAIL MODAL
            ===================================================== */}

            <Modal
                open={detailModalOpen}
                title="Candidate Nomination Details"
                onClose={
                    closeDetailModal
                }
            >

                {
                    detailLoading
                    ? (

                        <div className="
                            py-10
                            text-center
                            text-gray-500
                        ">
                            Loading nomination details...
                        </div>

                    )
                    : selectedNomination
                    ? (

                        <div className="
                            space-y-6
                        ">

                            {/* Applicant */}

                            <div className="
                                grid
                                grid-cols-1
                                md:grid-cols-2
                                gap-4
                            ">

                                <div>

                                    <div className="
                                        text-xs
                                        uppercase
                                        text-gray-500
                                        font-medium
                                    ">
                                        Applicant
                                    </div>

                                    <div className="
                                        mt-1
                                        font-semibold
                                    ">
                                        {
                                            selectedNomination
                                                .voter_name
                                            || "—"
                                        }
                                    </div>

                                </div>


                                <div>

                                    <div className="
                                        text-xs
                                        uppercase
                                        text-gray-500
                                        font-medium
                                    ">
                                        Email
                                    </div>

                                    <div className="
                                        mt-1
                                    ">
                                        {
                                            selectedNomination
                                                .voter_email
                                            || "—"
                                        }
                                    </div>

                                </div>


                                <div>

                                    <div className="
                                        text-xs
                                        uppercase
                                        text-gray-500
                                        font-medium
                                    ">
                                        Election
                                    </div>

                                    <div className="
                                        mt-1
                                    ">
                                        {
                                            selectedNomination
                                                .election_title
                                            || "—"
                                        }
                                    </div>

                                </div>


                                <div>

                                    <div className="
                                        text-xs
                                        uppercase
                                        text-gray-500
                                        font-medium
                                    ">
                                        Position
                                    </div>

                                    <div className="
                                        mt-1
                                    ">
                                        {
                                            selectedNomination
                                                .position_title
                                            || "—"
                                        }
                                    </div>

                                </div>


                                <div>

                                    <div className="
                                        text-xs
                                        uppercase
                                        text-gray-500
                                        font-medium
                                    ">
                                        Status
                                    </div>

                                    <div className="
                                        mt-2
                                    ">

                                        <StatusBadge
                                            status={
                                                selectedNomination
                                                    .status
                                            }
                                        />

                                    </div>

                                </div>


                                <div>

                                    <div className="
                                        text-xs
                                        uppercase
                                        text-gray-500
                                        font-medium
                                    ">
                                        Submitted At
                                    </div>

                                    <div className="
                                        mt-1
                                    ">
                                        {
                                            formatDateTime(
                                                selectedNomination
                                                    .submitted_at
                                            )
                                        }
                                    </div>

                                </div>


                                {
                                    selectedNomination
                                        .approved_at
                                    && (

                                        <div>

                                            <div className="
                                                text-xs
                                                uppercase
                                                text-gray-500
                                                font-medium
                                            ">
                                                Decision Date
                                            </div>

                                            <div className="
                                                mt-1
                                            ">
                                                {
                                                    formatDateTime(
                                                        selectedNomination
                                                            .approved_at
                                                    )
                                                }
                                            </div>

                                        </div>

                                    )
                                }

                            </div>


                            {/* Rejection Reason */}

                            {
                                selectedNomination
                                    .status === "REJECTED"
                                && (

                                    <div className="
                                        border
                                        border-red-200
                                        bg-red-50
                                        rounded-lg
                                        p-4
                                    ">

                                        <div className="
                                            font-semibold
                                            text-red-700
                                            mb-1
                                        ">
                                            Rejection Reason
                                        </div>

                                        <div className="
                                            text-sm
                                            text-red-700
                                        ">
                                            {
                                                selectedNomination
                                                    .rejection_reason
                                                || "—"
                                            }
                                        </div>

                                    </div>

                                )
                            }


                            {/* Submitted Dynamic Responses */}

                            <div>

                                <h3 className="
                                    text-lg
                                    font-semibold
                                    mb-3
                                ">
                                    Submitted Information
                                </h3>


                                {
                                    Array.isArray(
                                        selectedNomination
                                            .responses
                                    )
                                    && selectedNomination
                                        .responses.length > 0
                                    ? (

                                        <div className="
                                            space-y-3
                                        ">

                                            {
                                                selectedNomination
                                                    .responses
                                                    .map(
                                                        (
                                                            response
                                                        ) => (

                                                            <div
                                                                key={
                                                                    response.id
                                                                    || response
                                                                        .field_key
                                                                }
                                                                className="
                                                                    border
                                                                    rounded-lg
                                                                    p-4
                                                                    bg-gray-50
                                                                "
                                                            >

                                                                <div className="
                                                                    text-sm
                                                                    font-medium
                                                                    text-gray-700
                                                                ">
                                                                    {
                                                                        response
                                                                            .label
                                                                        || response
                                                                            .field_key
                                                                    }
                                                                </div>


                                                                <div className="
                                                                    mt-2
                                                                    text-gray-900
                                                                    break-words
                                                                ">

                                                                    {
                                                                        typeof response
                                                                            .value
                                                                        === "boolean"
                                                                            ? (
                                                                                response
                                                                                    .value
                                                                                    ? "Yes"
                                                                                    : "No"
                                                                            )
                                                                            : (
                                                                                response
                                                                                    .value
                                                                                ?? "—"
                                                                            )
                                                                    }

                                                                </div>

                                                            </div>

                                                        )
                                                    )
                                            }

                                        </div>

                                    )
                                    : (

                                        <div className="
                                            border
                                            border-dashed
                                            rounded-lg
                                            p-6
                                            text-center
                                            text-gray-500
                                        ">
                                            No nomination responses available.
                                        </div>

                                    )
                                }

                            </div>


                            {/* Detail Actions */}

                            {
                                selectedNomination
                                    .status === "PENDING"
                                && (

                                    <div className="
                                        flex
                                        justify-end
                                        gap-3
                                        pt-4
                                        border-t
                                    ">

                                        <Button
                                            variant="danger"
                                            disabled={
                                                actionLoading
                                            }
                                            onClick={
                                                () =>
                                                    openRejectModal(
                                                        selectedNomination
                                                    )
                                            }
                                        >
                                            Reject
                                        </Button>


                                        <Button
                                            variant="success"
                                            disabled={
                                                actionLoading
                                            }
                                            onClick={
                                                () =>
                                                    handleApproveNomination(
                                                        selectedNomination
                                                    )
                                            }
                                        >
                                            {
                                                actionLoading
                                                    ? "Processing..."
                                                    : "Approve"
                                            }
                                        </Button>

                                    </div>

                                )
                            }

                        </div>

                    )
                    : (

                        <div className="
                            py-8
                            text-center
                            text-gray-500
                        ">
                            Nomination details are unavailable.
                        </div>

                    )
                }

            </Modal>


            {/* =====================================================
                REJECTION MODAL
            ===================================================== */}

            <Modal
                open={rejectModalOpen}
                title="Reject Candidate Nomination"
                onClose={
                    closeRejectModal
                }
            >

                <div className="
                    space-y-5
                ">

                    <div>

                        <p className="
                            text-sm
                            text-gray-600
                        ">
                            You are rejecting the nomination
                            {
                                selectedNomination
                                    ?.voter_name
                                    ? (
                                        <>
                                            {" "}submitted by{" "}
                                            <strong>
                                                {
                                                    selectedNomination
                                                        .voter_name
                                                }
                                            </strong>
                                        </>
                                    )
                                    : ""
                            }.
                        </p>

                        <p className="
                            text-sm
                            text-gray-500
                            mt-2
                        ">
                            Please provide a clear reason.
                            This reason will be stored with
                            the nomination decision.
                        </p>

                    </div>


                    <div>

                        <label className="
                            block
                            text-sm
                            font-medium
                            text-gray-700
                            mb-2
                        ">
                            Rejection Reason
                        </label>

                        <textarea
                            rows={5}
                            value={
                                rejectionReason
                            }
                            disabled={
                                actionLoading
                            }
                            onChange={
                                (event) =>
                                    setRejectionReason(
                                        event.target.value
                                    )
                            }
                            placeholder={
                                "Enter the reason for rejection..."
                            }
                            className="
                                w-full
                                border
                                rounded-lg
                                px-3
                                py-2
                                resize-y
                            "
                        />

                    </div>


                    <div className="
                        flex
                        justify-end
                        gap-3
                        pt-4
                        border-t
                    ">

                        <Button
                            disabled={
                                actionLoading
                            }
                            onClick={
                                closeRejectModal
                            }
                        >
                            Cancel
                        </Button>


                        <Button
                            variant="danger"
                            disabled={
                                actionLoading
                                || !rejectionReason
                                    .trim()
                            }
                            onClick={
                                handleRejectNomination
                            }
                        >
                            {
                                actionLoading
                                    ? "Rejecting..."
                                    : "Reject Nomination"
                            }
                        </Button>

                    </div>

                </div>

            </Modal>

        </DashboardLayout>

    );

}