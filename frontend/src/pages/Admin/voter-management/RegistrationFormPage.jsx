import {
    useEffect,
    useMemo,
    useState,
} from "react";

import {
    toast,
} from "react-hot-toast";
import { QRCodeCanvas } from "qrcode.react";

import DashboardLayout from "../../../components/layout/DashboardLayout";
import PageHeader from "../../../components/layout/PageHeader";

import Card from "../../../components/common/Card";
import Button from "../../../components/common/Button";
import Table from "../../../components/common/Table";
import Modal from "../../../components/common/Modal";
import ConfirmModal from "../../../components/common/ConfirmModal";
import StatusBadge from "../../../components/common/StatusBadge";

import RegistrationFormEditor from "./RegistrationFormEditor";
import EligibilityRuleManager from "./EligibilityRuleManager";

import registrationFormService from "../../../services/registrationFormService";
import electionService from "../../../services/electionService";


export default function RegistrationFormPage() {

    const [forms, setForms] =
        useState([]);

    const [elections, setElections] =
        useState([]);

    const [loading, setLoading] =
        useState(true);

    const [saving, setSaving] =
        useState(false);

    const [openModal, setOpenModal] =
        useState(false);

    const [editingForm, setEditingForm] =
        useState(null);

    const [
        lifecycleAction,
        setLifecycleAction,
    ] = useState(null);

    const [search, setSearch] =
        useState("");

    const [
        eligibilityForm,
        setEligibilityForm,
    ] = useState(null);

    const [shareForm, setShareForm] = useState(null);


    const loadForms = async () => {

        try {

            setLoading(true);

            const data =
                await registrationFormService
                    .getForms();

            /*
             * RegistrationFormListCreateView
             * currently returns a plain array.
             *
             * Keep a paginated fallback as well
             * so this page remains compatible if
             * pagination is introduced later.
             */

            if (Array.isArray(data)) {

                setForms(data);

                return;
            }


            if (
                Array.isArray(
                    data?.results
                )
            ) {

                setForms(
                    data.results
                );

                return;
            }


            setForms([]);

        }
        catch (error) {

            console.error(
                "Unable to load registration forms:",
                error
            );

            setForms([]);

            toast.error(
                error.response?.data?.detail ||
                error.response?.data?.message ||
                "Unable to load registration forms."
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
                "Unable to load election options:",
                error
            );

            setElections([]);
        }
    };


    useEffect(() => {

        loadForms();
        loadElections();

    }, []);


    const getElectionTitle = (
        electionId
    ) => {

        const election =
            elections.find(
                (item) =>
                    String(item.id) ===
                    String(electionId)
            );

        return (
            election?.title ||
            electionId ||
            "—"
        );
    };


    const filteredForms =
        useMemo(() => {

            const value =
                search
                    .trim()
                    .toLowerCase();

            if (!value) {
                return forms;
            }

            return forms.filter(
                (form) => {

                    const electionTitle =
                        getElectionTitle(
                            form.election
                        );

                    return (
                        form.title
                            ?.toLowerCase()
                            .includes(value) ||

                        form.status
                            ?.toLowerCase()
                            .includes(value) ||

                        electionTitle
                            ?.toLowerCase()
                            .includes(value)
                    );
                }
            );

        }, [
            forms,
            elections,
            search,
        ]);


    const openCreateModal = () => {

        setEditingForm(null);
        setOpenModal(true);
    };


    const openEditModal = async (
        form
    ) => {

        if (
            form.status !== "DRAFT"
        ) {

            toast.error(
                "Only draft registration forms can be edited."
            );

            return;
        }


        try {

            const detail =
                await registrationFormService
                    .getForm(
                        form.id
                    );

            setEditingForm(
                detail
            );

            setOpenModal(true);

        }
        catch (error) {

            toast.error(
                error.response?.data?.message ||
                error.response?.data?.detail ||
                "Unable to load registration form."
            );
        }
    };


    const handleSubmit = async (
        payload
    ) => {

        try {

            setSaving(true);


            if (editingForm) {

                await registrationFormService
                    .updateForm(
                        editingForm.id,
                        payload
                    );

                toast.success(
                    "Registration form updated successfully."
                );

            }
            else {

                await registrationFormService
                    .createForm(
                        payload
                    );

                toast.success(
                    "Registration form created successfully."
                );
            }


            setOpenModal(false);
            setEditingForm(null);

            await loadForms();

        }
        catch (error) {

            console.error(
                "Registration form save error:",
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

                const firstKey =
                    Object.keys(data)[0];

                const firstValue =
                    data[firstKey];

                if (
                    Array.isArray(
                        firstValue
                    )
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
                "Unable to save registration form."
            );

        }
        finally {

            setSaving(false);
        }
    };


    const requestPublish = (
        form
    ) => {

        setLifecycleAction({
            type: "PUBLISH",
            form,
        });
    };

    const requestUnpublish = (form) => {

        setLifecycleAction({
            type: "UNPUBLISH",
            form,
        });
    };


    const requestClose = (
        form
    ) => {

        setLifecycleAction({
            type: "CLOSE",
            form,
        });
    };


    const confirmLifecycleAction =
        async () => {

            if (
                !lifecycleAction
            ) {
                return;
            }


            const {
                type,
                form,
            } = lifecycleAction;


            try {

                if (
                    type === "PUBLISH"
                ) {

                    await registrationFormService
                        .publishForm(
                            form.id
                        );

                    toast.success(
                        "Registration form published successfully."
                    );
                }

                if (type === "UNPUBLISH") {

                    await registrationFormService
                        .unpublishForm(
                            form.id
                        );

                    toast.success(
                        "Registration form unpublished successfully."
                    );
                }


                if (
                    type === "CLOSE"
                ) {

                    await registrationFormService
                        .closeForm(
                            form.id
                        );

                    toast.success(
                        "Registration form closed successfully."
                    );
                }


                setLifecycleAction(
                    null
                );

                await loadForms();

            }
            catch (error) {

                console.error(
                    "Registration lifecycle error:",
                    error
                );

                toast.error(
                    error.response?.data?.message ||
                    error.response?.data?.detail ||
                    "Unable to update registration form status."
                );
            }
        };


    const columns = [

        {
            key: "title",
            label: "Form Title",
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
            key: "fields",
            label: "Fields",

            render: (row) =>
                Array.isArray(
                    row.fields
                )
                    ? row.fields.length
                    : 0,
        },

        {
            key: "identifier_fields",
            label: "Identifiers",

            render: (row) =>
                Array.isArray(
                    row.fields
                )
                    ? row.fields.filter(
                        (field) =>
                            field.is_identifier
                    ).length
                    : 0,
        },

        {
            key: "registration_open",
            label: "Opens",

            render: (row) =>
                row.registration_open
                    ? new Date(
                        row.registration_open
                    ).toLocaleString()
                    : "—",
        },

        {
            key: "registration_close",
            label: "Closes",

            render: (row) =>
                row.registration_close
                    ? new Date(
                        row.registration_close
                    ).toLocaleString()
                    : "—",
        },
    ];

    const openEligibilityRules = async (
        form
    ) => {

        try {

            /*
             * Load full form details so the rule manager
             * always receives the latest dynamic fields.
             */

            const detail =
                await registrationFormService
                    .getForm(
                        form.id
                    );

            setEligibilityForm(
                detail
            );

        }
        catch (error) {

            toast.error(
                error.response?.data?.message ||
                error.response?.data?.detail ||
                "Unable to load registration form."
            );
        }
    };
    const getRegistrationLink = (form) => {
        return `${window.location.origin}/register-to-vote?form=${encodeURIComponent(form.id)}`;
    };


    const copyRegistrationLink = async (form) => {
        const link = getRegistrationLink(form);

        try {
            await navigator.clipboard.writeText(link);
            toast.success("Registration link copied successfully.");
        } catch (error) {
            console.error("Unable to copy registration link:", error);
            toast.error("Unable to copy the link. Please copy it manually.");
        }
    };

    const downloadQRCode = (form) => {
        const canvas = document.getElementById("registration-qr-code");

        if (!canvas) {
            toast.error("QR code is not available.");
            return;
        }

        const link = document.createElement("a");
        link.href = canvas.toDataURL("image/png");
        link.download = `registration-qr-${form.id}.png`;
        document.body.appendChild(link);
        link.click();
        link.remove();

        toast.success("QR code downloaded successfully.");
    };

    const shareWhatsApp = (form) => {
        const message = `Register for ${form.title}:\n${getRegistrationLink(form)}`;

        window.open(
            `https://wa.me/?text=${encodeURIComponent(message)}`,
            "_blank",
            "noopener,noreferrer"
        );
    };

    const shareEmail = (form) => {
        const subject = `Voter Registration - ${form.title}`;
        const body = `Please use the following link to register:\n\n${getRegistrationLink(form)}`;

        window.location.href =
            `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    };

    const shareNative = async (form) => {
        const link = getRegistrationLink(form);

        if (!navigator.share) {
            await copyRegistrationLink(form);
            toast("Native sharing is unavailable. Link copied instead.");
            return;
        }

        try {
            await navigator.share({
                title: form.title,
                text: "Complete your voter registration using this link.",
                url: link,
            });
        } catch (error) {
            if (error.name !== "AbortError") {
                console.error("Native sharing failed:", error);
                toast.error("Unable to share the registration link.");
            }
        }
    };



    return (

        <DashboardLayout>

            <PageHeader
                title="Registration Forms"
                subtitle="Create and manage voter registration forms and dynamic fields"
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
                        placeholder="Search registration forms..."
                        className="border rounded px-3 py-2 w-full md:w-80"
                    />


                    <Button
                        onClick={
                            openCreateModal
                        }
                    >
                        + Create Registration Form
                    </Button>

                </div>


                <Table
                    columns={columns}
                    data={filteredForms}
                    loading={loading}
                    renderActions={(form) => (

                        <div className="flex flex-wrap gap-2">

                            {
                                form.status ===
                                "DRAFT" && (

                                    <>
                                        <Button
                                            variant="warning"
                                            onClick={() =>
                                                openEditModal(
                                                    form
                                                )
                                            }
                                        >
                                            Edit
                                        </Button>


                                        <Button
                                            onClick={() =>
                                                requestPublish(
                                                    form
                                                )
                                            }
                                        >
                                            Publish
                                        </Button>

                                        <Button
                                            variant="secondary"
                                            onClick={() =>
                                                openEligibilityRules(
                                                    form
                                                )
                                            }
                                        >
                                            Eligibility Rules
                                        </Button>
                                    </>
                                )
                            }


                            {
                                form.status === "PUBLISHED" && (

                                    <>
                                        <Button
                                            variant="warning"
                                            onClick={() =>
                                                requestUnpublish(form)
                                            }
                                        >
                                            Unpublish
                                        </Button>

                                        <Button
                                            variant="danger"
                                            onClick={() =>
                                                requestClose(form)
                                            }
                                        >
                                            Close
                                        </Button>

                                        <Button
                                            variant="secondary"
                                            onClick={() => setShareForm(form)}
                                        >
                                            Share / QR Code
                                        </Button>
                                    </>
                                )
                            }


                            {
                                form.status ===
                                "CLOSED" && (

                                    <span className="text-sm text-gray-500 px-2 py-1">
                                        Closed
                                    </span>
                                )
                            }

                        </div>
                    )}
                />

            </Card>


            {/* =====================================
                CREATE / EDIT MODAL
            ===================================== */}

            <Modal
                open={openModal}
                title={
                    editingForm
                        ? "Edit Registration Form"
                        : "Create Registration Form"
                }
                onClose={() => {

                    if (saving) {
                        return;
                    }

                    setOpenModal(false);
                    setEditingForm(null);
                }}
            >

                <div className="max-h-[75vh] overflow-y-auto pr-1">

                    <RegistrationFormEditor
                        elections={
                            elections
                        }
                        initialData={
                            editingForm
                        }
                        saving={
                            saving
                        }
                        onSubmit={
                            handleSubmit
                        }
                        onCancel={() => {
                            setOpenModal(false);
                            setEditingForm(null);
                        }}
                    />

                </div>

            </Modal>

            {/* =====================================
                Add Eligibility modal
            ===================================== */}

            <Modal
                open={
                    Boolean(
                        eligibilityForm
                    )
                }
                title="Eligibility Rules"
                onClose={() =>
                    setEligibilityForm(
                        null
                    )
                }
            >

                <div className="max-h-[75vh] overflow-y-auto pr-1">

                    {
                        eligibilityForm && (

                            <EligibilityRuleManager
                                registrationForm={
                                    eligibilityForm
                                }
                                onClose={() =>
                                    setEligibilityForm(
                                        null
                                    )
                                }
                            />
                        )
                    }

                </div>

            </Modal>

            {/* =====================================
                Share/ QR Code modal
            ===================================== */}

            <Modal
                open={Boolean(shareForm)}
                title="Share Voter Registration Form"
                onClose={() => setShareForm(null)}
            >
                {shareForm && (
                    <div className="space-y-5">
                        <div className="text-center">
                            <h3 className="font-semibold text-gray-900">
                                {shareForm.title}
                            </h3>

                            <p className="mt-1 text-sm text-gray-500">
                                Scan the QR code or share the registration link.
                            </p>
                        </div>

                        <div className="flex justify-center rounded-lg border bg-white p-4">
                            <QRCodeCanvas
                                id="registration-qr-code"
                                value={getRegistrationLink(shareForm)}
                                size={220}
                                level="H"
                                includeMargin
                            />
                        </div>

                        <div className="rounded-lg bg-gray-50 p-3">
                            <label className="text-xs font-medium text-gray-600">
                                Public Registration Link
                            </label>

                            <p className="mt-2 break-all text-sm text-blue-700">
                                {getRegistrationLink(shareForm)}
                            </p>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <Button
                                onClick={() => downloadQRCode(shareForm)}
                            >
                                Download QR Code
                            </Button>

                            <Button
                                variant="secondary"
                                onClick={() => copyRegistrationLink(shareForm)}
                            >
                                Copy Registration Link
                            </Button>

                            <Button
                                variant="secondary"
                                onClick={() => shareWhatsApp(shareForm)}
                            >
                                Share via WhatsApp
                            </Button>

                            <Button
                                variant="secondary"
                                onClick={() => shareEmail(shareForm)}
                            >
                                Share via Email
                            </Button>

                            {typeof navigator !== "undefined" &&
                                typeof navigator.share === "function" && (
                                    <div className="sm:col-span-2">
                                        <Button
                                            onClick={() => shareNative(shareForm)}
                                            className="w-full"
                                        >
                                            Share
                                        </Button>
                                    </div>
                                )}
                        </div>
                    </div>
                )}
            </Modal>

            {/* =====================================
                PUBLISH / CLOSE CONFIRMATION
            ===================================== */}

            <ConfirmModal
                open={
                    Boolean(
                        lifecycleAction
                    )
                }
                title={
                    lifecycleAction?.type === "PUBLISH"
                        ? "Publish Registration Form"
                        : lifecycleAction?.type === "UNPUBLISH"
                            ? "Unpublish Registration Form"
                            : "Close Registration Form"
                }
                message={
                    lifecycleAction?.type === "PUBLISH"
                        ? (
                            "Publishing locks the form from further editing. " +
                            "The form must contain at least one field and " +
                            "at least one identifier field. Continue?"
                        )
                        : lifecycleAction?.type === "UNPUBLISH"
                            ? (
                                "Unpublishing will return this registration " +
                                "form to Draft status so it can be edited. " +
                                "This is allowed only when no voter " +
                                "registrations have been submitted. Continue?"
                            )
                            : (
                                "Closing this registration form stops new " +
                                "registrations. Continue?"
                            )
                }
                confirmText={
                    lifecycleAction?.type === "PUBLISH"
                        ? "Publish"
                        : lifecycleAction?.type === "UNPUBLISH"
                            ? "Unpublish"
                            : "Close"
                }

                confirmVariant={
                    lifecycleAction?.type === "CLOSE"
                        ? "danger"
                        : lifecycleAction?.type === "UNPUBLISH"
                            ? "warning"
                            : "primary"
                }
                onConfirm={
                    confirmLifecycleAction
                }
                onCancel={() =>
                    setLifecycleAction(
                        null
                    )
                }
            />

        </DashboardLayout>
    );
}