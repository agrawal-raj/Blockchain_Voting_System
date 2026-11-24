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

import CandidateEligibilityManager
    from "../../../components/candidates/CandidateEligibilityManager";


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


const toDateTimeLocal = (value) => {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    const localDate = new Date(
        date.getTime() - date.getTimezoneOffset() * 60000
    );
    return localDate.toISOString().slice(0, 16);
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
     * NOMINATION FORM MANAGEMENT STATE
     * ============================================================
     */

    const [
        formManagementOpen,
        setFormManagementOpen,
    ] = useState(false);

    const [
        nominationForms,
        setNominationForms,
    ] = useState([]);

    const [
        formLoading,
        setFormLoading,
    ] = useState(false);

    const [
        formSaving,
        setFormSaving,
    ] = useState(false);

    const [
        editingFormId,
        setEditingFormId,
    ] = useState(null);

    const [
        formData,
        setFormData,
    ] = useState({
        election: "",
        title: "Candidate Nomination Form",
        description: "",
        nomination_open: "",
        nomination_close: "",
        fields: [],
    });


    const loadNominationForms = async () => {

        try {

            setFormLoading(true);

            const data =
                await candidateNominationService
                    .getForms();

            setNominationForms(
                Array.isArray(data) ? data : []
            );

        }
        catch (error) {

            console.error(
                "Failed to load nomination forms:",
                error
            );

            toast.error(
                getErrorMessage(
                    error,
                    "Unable to load nomination forms."
                )
            );

        }
        finally {

            setFormLoading(false);

        }

    };


    const openFormManagement = async () => {

        resetNominationForm();
        setFormManagementOpen(true);
        await loadNominationForms();

    };


    const resetNominationForm = () => {

        setEditingFormId(null);

        setFormData({
            election: selectedElectionId || "",
            title: "Candidate Nomination Form",
            description: "",
            nomination_open: "",
            nomination_close: "",
            fields: [],
        });

    };


    const updateFormData = (key, value) => {

        setFormData((current) => ({
            ...current,
            [key]: value,
        }));

    };


    const addNominationField = () => {

        setFormData((current) => ({
            ...current,
            fields: [
                ...current.fields,
                {
                    field_key: `field_${current.fields.length + 1}`,
                    label: "",
                    field_type: "TEXT",
                    is_required: false,
                    display_order: current.fields.length + 1,
                },
            ],
        }));

    };


    const updateNominationField = (index, key, value) => {

        setFormData((current) => ({
            ...current,
            fields: current.fields.map((field, fieldIndex) =>
                fieldIndex === index
                    ? { ...field, [key]: value }
                    : field
            ),
        }));

    };


    const removeNominationField = (index) => {

        setFormData((current) => ({
            ...current,
            fields: current.fields
                .filter((_, fieldIndex) => fieldIndex !== index)
                .map((field, fieldIndex) => ({
                    ...field,
                    display_order: fieldIndex + 1,
                })),
        }));

    };


    const editNominationForm = async (id) => {
        try {
            setFormSaving(true);
            const form = await candidateNominationService.getForm(id);

            setEditingFormId(id);
            setFormData({
                election: form.election || "",
                title: form.title || "",
                description: form.description || "",
                nomination_open: toDateTimeLocal(form.nomination_open),
                nomination_close: toDateTimeLocal(form.nomination_close),
                fields: Array.isArray(form.fields)
                    ? form.fields.map((field, index) => ({
                        field_key: field.field_key || `field_${index + 1}`,
                        label: field.label || "",
                        field_type: field.field_type || "TEXT",
                        is_required: Boolean(field.is_required),
                        display_order: field.display_order || index + 1,
                    }))
                    : [],
            });
        } catch (error) {
            console.error("Load nomination form for editing error:", error);
            toast.error(
                getErrorMessage(error, "Unable to load nomination form for editing.")
            );
        } finally {
            setFormSaving(false);
        }
    };


    const createNominationForm = async () => {

        if (!formData.election) {
            toast.error("Please select an election.");
            return;
        }

        if (!formData.title.trim()) {
            toast.error("Form title is required.");
            return;
        }

        const invalidField = formData.fields.find(
            (field) => !field.field_key.trim() || !field.label.trim()
        );

        if (invalidField) {
            toast.error("Each nomination field needs a key and label.");
            return;
        }

        try {

            setFormSaving(true);

            const payload = {
                election: formData.election,
                title: formData.title.trim(),
                description: formData.description.trim(),
                nomination_open: formData.nomination_open
                    ? new Date(formData.nomination_open).toISOString()
                    : null,
                nomination_close: formData.nomination_close
                    ? new Date(formData.nomination_close).toISOString()
                    : null,
                fields: formData.fields,
            };

            if (editingFormId) {
                await candidateNominationService.updateForm(editingFormId, payload);
                toast.success("Candidate nomination form updated successfully.");
            } else {
                await candidateNominationService.createForm(payload);
                toast.success("Candidate nomination form created successfully.");
            }

            await loadNominationForms();
            resetNominationForm();

        }
        catch (error) {

            console.error(
                "Save nomination form error:",
                error
            );

            toast.error(
                getErrorMessage(
                    error,
                    "Unable to save nomination form."
                )
            );

        }
        finally {

            setFormSaving(false);

        }

    };


    const publishNominationForm = async (id) => {

        try {

            setFormSaving(true);

            await candidateNominationService
                .publishForm(id);

            toast.success("Nomination form published successfully.");
            await loadNominationForms();

        }
        catch (error) {

            console.error(
                "Publish nomination form error:",
                error
            );

            toast.error(
                getErrorMessage(
                    error,
                    "Unable to publish nomination form."
                )
            );

        }
        finally {

            setFormSaving(false);

        }

    };


    const closeNominationForm = async (id) => {

        try {

            setFormSaving(true);
            await candidateNominationService
                .closeForm(id);

            toast.success("Nomination form closed successfully.");
            await loadNominationForms();

        }
        catch (error) {

            console.error(
                "Close nomination form error:",
                error
            );

            toast.error(
                getErrorMessage(
                    error,
                    "Unable to close nomination form."
                )
            );

        }
        finally {

            setFormSaving(false);

        }

    };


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


            <div className="flex justify-end mb-6">
                <Button
                    type="button"
                    onClick={openFormManagement}
                >
                    Manage Nomination Forms
                </Button>
            </div>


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
                NOMINATION FORM MANAGEMENT MODAL
            ===================================================== */}

            <Modal
                open={formManagementOpen}
                title="Candidate Nomination Forms"
                onClose={() => {
                    if (!formSaving) {
                        setFormManagementOpen(false);
                        resetNominationForm();
                    }
                }}
            >
                <div className="space-y-6">

                    <div className="border rounded-lg p-4 bg-gray-50">
                        <h3 className="font-semibold text-gray-900 mb-4">
                            {editingFormId ? "Edit Nomination Form" : "Create Nomination Form"}
                        </h3>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium mb-2">Election</label>
                                <select
                                    value={formData.election}
                                    onChange={(event) => updateFormData("election", event.target.value)}
                                    className="w-full border rounded-lg px-3 py-2 bg-white"
                                >
                                    <option value="">Select Election</option>
                                    {elections.map((election) => (
                                        <option key={election.id} value={election.id}>
                                            {election.title}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-medium mb-2">Form Title</label>
                                <input
                                    value={formData.title}
                                    onChange={(event) => updateFormData("title", event.target.value)}
                                    className="w-full border rounded-lg px-3 py-2"
                                    placeholder="Candidate Nomination Form"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium mb-2">Nomination Opens</label>
                                <input
                                    type="datetime-local"
                                    value={formData.nomination_open}
                                    onChange={(event) => updateFormData("nomination_open", event.target.value)}
                                    className="w-full border rounded-lg px-3 py-2"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium mb-2">Nomination Closes</label>
                                <input
                                    type="datetime-local"
                                    value={formData.nomination_close}
                                    onChange={(event) => updateFormData("nomination_close", event.target.value)}
                                    className="w-full border rounded-lg px-3 py-2"
                                />
                            </div>
                        </div>

                        <div className="mt-4">
                            <label className="block text-sm font-medium mb-2">Description</label>
                            <textarea
                                rows="3"
                                value={formData.description}
                                onChange={(event) => updateFormData("description", event.target.value)}
                                className="w-full border rounded-lg px-3 py-2"
                                placeholder="Explain the nomination process and requirements."
                            />
                        </div>

                        <div className="mt-6">
                            <div className="flex items-center justify-between mb-3">
                                <h4 className="font-medium text-gray-900">Dynamic Nomination Fields</h4>
                                <Button type="button" onClick={addNominationField}>
                                    Add Field
                                </Button>
                            </div>

                            <div className="space-y-3">
                                {formData.fields.map((field, index) => (
                                    <div key={index} className="grid grid-cols-1 md:grid-cols-12 gap-2 items-end bg-white border rounded-lg p-3">
                                        <div className="md:col-span-3">
                                            <label className="block text-xs font-medium mb-1">Field Key</label>
                                            <input
                                                value={field.field_key}
                                                onChange={(event) => updateNominationField(index, "field_key", event.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "_"))}
                                                className="w-full border rounded px-2 py-2"
                                            />
                                        </div>
                                        <div className="md:col-span-3">
                                            <label className="block text-xs font-medium mb-1">Label</label>
                                            <input
                                                value={field.label}
                                                onChange={(event) => updateNominationField(index, "label", event.target.value)}
                                                className="w-full border rounded px-2 py-2"
                                                placeholder="Field label"
                                            />
                                        </div>
                                        <div className="md:col-span-3">
                                            <label className="block text-xs font-medium mb-1">Type</label>
                                            <select
                                                value={field.field_type}
                                                onChange={(event) => updateNominationField(index, "field_type", event.target.value)}
                                                className="w-full border rounded px-2 py-2 bg-white"
                                            >
                                                {['TEXT','TEXTAREA','NUMBER','EMAIL','PHONE','DATE','FILE','IMAGE','BOOLEAN'].map((type) => (
                                                    <option key={type} value={type}>{type}</option>
                                                ))}
                                            </select>
                                        </div>
                                        <label className="md:col-span-2 flex items-center gap-2 pb-2 text-sm">
                                            <input
                                                type="checkbox"
                                                checked={field.is_required}
                                                onChange={(event) => updateNominationField(index, "is_required", event.target.checked)}
                                            />
                                            Required
                                        </label>
                                        <Button
                                            type="button"
                                            onClick={() => removeNominationField(index)}
                                            className="md:col-span-1"
                                        >
                                            Remove
                                        </Button>
                                    </div>
                                ))}

                                {formData.fields.length === 0 && (
                                    <p className="text-sm text-gray-500">No dynamic fields added. You can still create the form.</p>
                                )}
                            </div>
                        </div>

                        <div className="flex justify-end gap-3 mt-6">
                            <Button type="button" disabled={formSaving} onClick={resetNominationForm}>
                                {editingFormId ? "Cancel Edit" : "Clear"}
                            </Button>
                            <Button type="button" disabled={formSaving} onClick={createNominationForm}>
                                {formSaving ? "Saving..." : editingFormId ? "Save Changes" : "Create Form"}
                            </Button>
                        </div>
                    </div>

                    <div>
                        <h3 className="font-semibold text-gray-900 mb-3">Existing Forms</h3>
                        {formLoading ? (
                            <p className="text-sm text-gray-500">Loading nomination forms...</p>
                        ) : nominationForms.length === 0 ? (
                            <p className="text-sm text-gray-500">No nomination forms have been created yet.</p>
                        ) : (
                            <div className="space-y-3">
                                {nominationForms.map((form) => (
                                    <div key={form.id} className="border rounded-lg p-4">
                                        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                                            <div>
                                                <div className="font-medium">{form.title}</div>
                                                <div className="text-sm text-gray-500">
                                                    {form.election_title || elections.find((e) => e.id === form.election)?.title || "Election"}
                                                </div>
                                                <div className="text-xs text-gray-500 mt-1">
                                                    {form.fields?.length || 0} field(s) · {form.status}
                                                </div>
                                            </div>
                                            <div className="flex gap-2 flex-wrap">
                                                {form.status === "DRAFT" && (
                                                    <Button type="button" disabled={formSaving} onClick={() => editNominationForm(form.id)}>
                                                        Edit
                                                    </Button>
                                                )}
                                                {form.status === "DRAFT" && (
                                                    <Button type="button" disabled={formSaving} onClick={() => publishNominationForm(form.id)}>
                                                        Publish
                                                    </Button>
                                                )}
                                                {form.status === "PUBLISHED" && (
                                                    <Button type="button" disabled={formSaving} onClick={() => closeNominationForm(form.id)}>
                                                        Close
                                                    </Button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </Modal>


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



            {selectedElectionId && (
                <CandidateEligibilityManager
                    electionId={selectedElectionId}
                />
            )}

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