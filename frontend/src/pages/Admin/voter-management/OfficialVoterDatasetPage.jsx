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

import ConfirmModal
    from "../../../components/common/ConfirmModal";

import StatusBadge
    from "../../../components/common/StatusBadge";

import voterDatasetService
    from "../../../services/voterDatasetService";

import electionService
    from "../../../services/electionService";


export default function OfficialVoterDatasetPage() {

    const [datasets, setDatasets] =
        useState([]);

    const [elections, setElections] =
        useState([]);

    const [loading, setLoading] =
        useState(true);

    const [uploading, setUploading] =
        useState(false);

    const [processingId, setProcessingId] =
        useState(null);

    const [uploadModalOpen, setUploadModalOpen] =
        useState(false);

    const [detailsDataset, setDetailsDataset] =
        useState(null);

    const [processTarget, setProcessTarget] =
        useState(null);

    const [search, setSearch] =
        useState("");

    const [electionId, setElectionId] =
        useState("");

    const [file, setFile] =
        useState(null);

    const [
        deleteTarget,
        setDeleteTarget,
    ] = useState(null);

    const [
        deleting,
        setDeleting,
    ] = useState(false);


    const loadDatasets = async () => {

        try {

            setLoading(true);

            const data =
                await voterDatasetService
                    .getDatasets();

            setDatasets(
                Array.isArray(data)
                    ? data
                    : Array.isArray(data?.results)
                        ? data.results
                        : []
            );

        }
        catch (error) {

            console.error(
                "Failed to load datasets:",
                error
            );

            setDatasets([]);

            toast.error(
                error.response?.data?.message ||
                error.response?.data?.detail ||
                "Unable to load official voter datasets."
            );

        }
        finally {

            setLoading(false);
        }
    };


    const loadElections = async () => {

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
                "Unable to load elections:",
                error
            );

            setElections([]);
        }
    };


    useEffect(() => {

        loadDatasets();
        loadElections();

    }, []);


    const getElectionTitle = (
        id
    ) => {

        const election =
            elections.find(
                (item) =>
                    String(item.id) ===
                    String(id)
            );

        return (
            election?.title ||
            id ||
            "—"
        );
    };


    const filteredDatasets =
        useMemo(() => {

            const value =
                search
                    .trim()
                    .toLowerCase();

            if (!value) {
                return datasets;
            }

            return datasets.filter(
                (dataset) => {

                    const election =
                        getElectionTitle(
                            dataset.election
                        );

                    return (
                        dataset.original_filename
                            ?.toLowerCase()
                            .includes(value) ||

                        dataset.status
                            ?.toLowerCase()
                            .includes(value) ||

                        election
                            ?.toLowerCase()
                            .includes(value)
                    );
                }
            );

        }, [
            datasets,
            elections,
            search,
        ]);


    const resetUploadForm = () => {

        setElectionId("");
        setFile(null);
    };


    const closeUploadModal = () => {

        if (uploading) {
            return;
        }

        setUploadModalOpen(false);
        resetUploadForm();
    };


    const validateFile = (
        selectedFile
    ) => {

        if (!selectedFile) {
            return false;
        }

        const name =
            selectedFile.name
                .toLowerCase();

        const allowed =
            name.endsWith(".csv") ||
            name.endsWith(".xlsx") ||
            name.endsWith(".xls");

        if (!allowed) {

            toast.error(
                "Only CSV, XLSX and XLS files are allowed."
            );

            return false;
        }


        const maxSize =
            10 * 1024 * 1024;

        if (
            selectedFile.size >
            maxSize
        ) {

            toast.error(
                "Dataset file cannot exceed 10 MB."
            );

            return false;
        }


        return true;
    };


    const handleUpload = async (
        event
    ) => {

        event.preventDefault();


        if (!electionId) {

            toast.error(
                "Please select an election."
            );

            return;
        }


        if (!file) {

            toast.error(
                "Please select a dataset file."
            );

            return;
        }


        if (!validateFile(file)) {
            return;
        }


        const formData =
            new FormData();

        formData.append(
            "election",
            electionId
        );

        formData.append(
            "file",
            file
        );


        try {

            setUploading(true);

            await voterDatasetService
                .uploadDataset(
                    formData
                );

            toast.success(
                "Official voter dataset uploaded successfully."
            );

            closeUploadModal();

            await loadDatasets();

        }
        catch (error) {

            console.error(
                "Dataset upload error:",
                error
            );


            const data =
                error.response?.data;


            let message =
                data?.message ||
                data?.detail;


            if (
                !message &&
                data &&
                typeof data === "object"
            ) {

                const firstValue =
                    Object.values(data)[0];

                if (
                    Array.isArray(firstValue)
                ) {

                    message =
                        firstValue[0];
                }
                else if (
                    typeof firstValue ===
                    "string"
                ) {

                    message =
                        firstValue;
                }
            }


            toast.error(
                message ||
                "Unable to upload voter dataset."
            );

        }
        finally {

            setUploading(false);
        }
    };


    const openDatasetDetails = async (
        dataset
    ) => {

        try {

            const detail =
                await voterDatasetService
                    .getDataset(
                        dataset.id
                    );

            setDetailsDataset(
                detail
            );

        }
        catch (error) {

            toast.error(
                error.response?.data?.message ||
                error.response?.data?.detail ||
                "Unable to load dataset details."
            );
        }
    };


    const confirmProcess = (
        dataset
    ) => {

        setProcessTarget(
            dataset
        );
    };


    const processDataset =
        async () => {

            if (!processTarget) {
                return;
            }


            try {

                setProcessingId(
                    processTarget.id
                );

                const result =
                    await voterDatasetService
                        .processDataset(
                            processTarget.id
                        );

                toast.success(
                    result?.message ||
                    "Dataset processed successfully."
                );

                setProcessTarget(null);

                await loadDatasets();

            }
            catch (error) {

                console.error(
                    "Dataset processing error:",
                    error
                );

                toast.error(
                    error.response?.data?.message ||
                    error.response?.data?.detail ||
                    "Unable to process dataset."
                );

            }
            finally {

                setProcessingId(null);
            }
        };

    const deleteDataset =
        async () => {

            if (!deleteTarget) {
                return;
            }

            try {

                setDeleting(true);

                const result =
                    await voterDatasetService
                        .deleteDataset(
                            deleteTarget.id
                        );

                toast.success(
                    result?.message ||
                    "Official voter dataset deleted successfully."
                );

                if (
                    detailsDataset?.id ===
                    deleteTarget.id
                ) {

                    setDetailsDataset(
                        null
                    );
                }

                setDeleteTarget(
                    null
                );

                await loadDatasets();

            }
            catch (error) {

                console.error(
                    "Dataset deletion error:",
                    error
                );

                toast.error(
                    error.response?.data?.message ||
                    error.response?.data?.detail ||
                    "Unable to delete official voter dataset."
                );

            }
            finally {

                setDeleting(false);
            }
        };


    const columns = [

        {
            key: "original_filename",
            label: "File Name",

            render: (row) =>
                row.original_filename ||
                "—",
        },

        {
            key: "election",
            label: "Election",

            render: (row) =>
                getElectionTitle(
                    row.election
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
            key: "total_records",
            label: "Total",

            render: (row) =>
                row.total_records ?? 0,
        },

        {
            key: "processed_records",
            label: "Processed",

            render: (row) =>
                row.processed_records ?? 0,
        },

        {
            key: "failed_records",
            label: "Failed",

            render: (row) =>
                row.failed_records ?? 0,
        },

        {
            key: "created_at",
            label: "Uploaded At",

            render: (row) =>
                row.created_at
                    ? new Date(
                        row.created_at
                    ).toLocaleString()
                    : "—",
        },
    ];


    return (

        <DashboardLayout>

            <PageHeader
                title="Official Voter Datasets"
                subtitle="Upload and process official voter records used for verification"
            />


            <Card>

                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">

                    <input
                        type="text"
                        value={search}
                        onChange={(event) =>
                            setSearch(
                                event.target.value
                            )
                        }
                        placeholder="Search datasets..."
                        className="border rounded px-3 py-2 w-full md:w-80"
                    />


                    <Button
                        onClick={() =>
                            setUploadModalOpen(
                                true
                            )
                        }
                    >
                        + Upload Dataset
                    </Button>

                </div>


                <Table
                    columns={columns}
                    data={filteredDatasets}
                    loading={loading}
                    renderActions={(dataset) => (

                        <div className="flex flex-wrap gap-2">

                            <Button
                                variant="secondary"
                                onClick={() =>
                                    openDatasetDetails(
                                        dataset
                                    )
                                }
                            >
                                View
                            </Button>


                            {
                                dataset.status ===
                                "UPLOADED" && (

                                    <Button
                                        onClick={() =>
                                            confirmProcess(
                                                dataset
                                            )
                                        }
                                        disabled={
                                            processingId ===
                                            dataset.id
                                        }
                                    >
                                        {
                                            processingId ===
                                                dataset.id
                                                ? "Processing..."
                                                : "Process"
                                        }
                                    </Button>
                                )
                            }


                            {
                                dataset.status ===
                                "FAILED" && (

                                    <Button
                                        variant="warning"
                                        onClick={() =>
                                            confirmProcess(
                                                dataset
                                            )
                                        }
                                    >
                                        Retry Process
                                    </Button>
                                )
                            }

                            {
                                dataset.status !==
                                "PROCESSING" && (

                                    <Button
                                        variant="danger"
                                        onClick={() =>
                                            setDeleteTarget(
                                                dataset
                                            )
                                        }
                                    >
                                        Delete
                                    </Button>
                                )
                            }

                        </div>
                    )}
                />

            </Card>


            {/* ===============================
                UPLOAD DATASET MODAL
            =============================== */}

            <Modal
                open={uploadModalOpen}
                title="Upload Official Voter Dataset"
                onClose={
                    closeUploadModal
                }
            >

                <form
                    onSubmit={
                        handleUpload
                    }
                    className="space-y-5"
                >

                    <div>

                        <label className="block text-sm font-medium mb-1">
                            Election *
                        </label>

                        <select
                            value={
                                electionId
                            }
                            onChange={(event) =>
                                setElectionId(
                                    event.target.value
                                )
                            }
                            className="w-full border rounded px-3 py-2 bg-white"
                        >

                            <option value="">
                                Select Election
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


                    <div>

                        <label className="block text-sm font-medium mb-1">
                            Dataset File *
                        </label>

                        <input
                            type="file"
                            accept=".csv,.xlsx,.xls"
                            onChange={(event) => {

                                const selectedFile =
                                    event.target
                                        .files?.[0] ||
                                    null;

                                if (
                                    selectedFile &&
                                    !validateFile(
                                        selectedFile
                                    )
                                ) {

                                    event.target.value =
                                        "";

                                    setFile(null);

                                    return;
                                }

                                setFile(
                                    selectedFile
                                );
                            }}
                            className="w-full border rounded px-3 py-2 bg-white"
                        />


                        <p className="text-xs text-gray-500 mt-2">
                            Supported formats:
                            CSV, XLSX and XLS.
                            Maximum size: 10 MB.
                        </p>

                    </div>


                    {
                        file && (

                            <div className="bg-gray-50 border rounded p-3 text-sm">

                                Selected file:
                                {" "}
                                <strong>
                                    {file.name}
                                </strong>

                            </div>
                        )
                    }


                    <div className="flex justify-end gap-3">

                        <Button
                            type="button"
                            variant="secondary"
                            onClick={
                                closeUploadModal
                            }
                            disabled={
                                uploading
                            }
                        >
                            Cancel
                        </Button>


                        <Button
                            type="submit"
                            disabled={
                                uploading
                            }
                        >
                            {
                                uploading
                                    ? "Uploading..."
                                    : "Upload Dataset"
                            }
                        </Button>

                    </div>

                </form>

            </Modal>


            {/* ===============================
                DATASET DETAILS MODAL
            =============================== */}

            <Modal
                open={
                    Boolean(
                        detailsDataset
                    )
                }
                title="Dataset Details"
                onClose={() =>
                    setDetailsDataset(
                        null
                    )
                }
            >

                {
                    detailsDataset && (

                        <div className="space-y-4">

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                                <Detail
                                    label="File Name"
                                    value={
                                        detailsDataset
                                            .original_filename
                                    }
                                />

                                <Detail
                                    label="Election"
                                    value={
                                        getElectionTitle(
                                            detailsDataset
                                                .election
                                        )
                                    }
                                />

                                <Detail
                                    label="Status"
                                    value={
                                        detailsDataset
                                            .status
                                    }
                                />

                                <Detail
                                    label="Total Records"
                                    value={
                                        detailsDataset
                                            .total_records ??
                                        0
                                    }
                                />

                                <Detail
                                    label="Processed Records"
                                    value={
                                        detailsDataset
                                            .processed_records ??
                                        0
                                    }
                                />

                                <Detail
                                    label="Failed Records"
                                    value={
                                        detailsDataset
                                            .failed_records ??
                                        0
                                    }
                                />

                                <Detail
                                    label="Processed At"
                                    value={
                                        detailsDataset
                                            .processed_at
                                            ? new Date(
                                                detailsDataset
                                                    .processed_at
                                            ).toLocaleString()
                                            : "—"
                                    }
                                />

                                <Detail
                                    label="Uploaded At"
                                    value={
                                        detailsDataset
                                            .created_at
                                            ? new Date(
                                                detailsDataset
                                                    .created_at
                                            ).toLocaleString()
                                            : "—"
                                    }
                                />

                            </div>


                            {
                                detailsDataset
                                    .error_message && (

                                    <div>

                                        <p className="text-sm font-medium mb-1 text-red-700">
                                            Processing Error
                                        </p>

                                        <div className="border border-red-200 bg-red-50 text-red-700 rounded p-3 whitespace-pre-wrap text-sm">
                                            {
                                                detailsDataset
                                                    .error_message
                                            }
                                        </div>

                                    </div>
                                )
                            }


                            <div className="flex justify-end border-t pt-4">

                                <Button
                                    variant="secondary"
                                    onClick={() =>
                                        setDetailsDataset(
                                            null
                                        )
                                    }
                                >
                                    Close
                                </Button>

                            </div>

                        </div>
                    )
                }

            </Modal>


            {/* ===============================
                PROCESS CONFIRMATION
            =============================== */}

            <ConfirmModal
                open={
                    Boolean(
                        processTarget
                    )
                }
                title="Process Official Voter Dataset"
                message={
                    processTarget
                        ? (
                            `Process "${processTarget.original_filename}"? ` +
                            "The uploaded file will be validated and converted " +
                            "into official voter records for verification."
                        )
                        : ""
                }
                confirmText="Process"
                onConfirm={
                    processDataset
                }
                onCancel={() => {

                    if (
                        processingId
                    ) {
                        return;
                    }

                    setProcessTarget(
                        null
                    );
                }}
            />

            <ConfirmModal
                open={
                    Boolean(
                        deleteTarget
                    )
                }
                title="Delete Official Voter Dataset"
                message={
                    deleteTarget
                        ? (
                            `Delete "${deleteTarget.original_filename}"? ` +
                            "Its processed official voter records will also be removed. " +
                            "Voter registrations and other election data will not be deleted. " +
                            "Deletion will be blocked if this dataset has already been used " +
                            "for voter verification."
                        )
                        : ""
                }
                confirmText={
                    deleting
                        ? "Deleting..."
                        : "Delete"
                }
                confirmVariant="danger"
                onConfirm={
                    deleteDataset
                }
                onCancel={() => {

                    if (deleting) {
                        return;
                    }

                    setDeleteTarget(
                        null
                    );
                }}
            />

        </DashboardLayout>
    );
}


function Detail({
    label,
    value,
}) {

    return (

        <div>

            <p className="text-xs text-gray-500">
                {label}
            </p>

            <p className="font-medium break-words">
                {
                    value === null ||
                        value === undefined ||
                        value === ""
                        ? "—"
                        : value
                }
            </p>

        </div>
    );
}