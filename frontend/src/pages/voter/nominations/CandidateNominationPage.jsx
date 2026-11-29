
import {
    useEffect,
    useMemo,
    useState,
} from "react";
import {
    useNavigate,
} from "react-router-dom";
import { toast } from "react-toastify";

import voterCandidateNominationService
    from "../../../services/voterCandidateNominationService";

import positionService
    from "../../../services/positionService";

import LoadingSpinner
    from "../../../components/common/LoadingSpinner";

import Button
    from "../../../components/common/Button";


const CandidateNominationPage = () => {
    const navigate = useNavigate();

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] =
        useState(false);

    const [forms, setForms] = useState([]);
    const [myNominations, setMyNominations] =
        useState([]);

    const [selectedFormId, setSelectedFormId] =
        useState("");

    const [selectedForm, setSelectedForm] =
        useState(null);

    const [positions, setPositions] =
        useState([]);

    const [selectedPosition, setSelectedPosition] =
        useState("");

    const [responses, setResponses] =
        useState({});


    const normalizeNominations = (response) => {
        if (Array.isArray(response)) {
            return response;
        }

        if (Array.isArray(response?.results)) {
            return response.results;
        }

        return [];
    };

    /*
     * ============================================================
     * INITIAL LOAD
     * ============================================================
     */

    useEffect(() => {

        loadInitialData();

    }, []);


    const loadInitialData = async () => {

        try {

            setLoading(true);

            const [
                availableFormsResponse,
                nominationsResponse,
            ] = await Promise.all([
                voterCandidateNominationService
                    .getAvailableForms(),

                voterCandidateNominationService
                    .getMyNominations(),
            ]);


            setForms(
                Array.isArray(availableFormsResponse)
                    ? availableFormsResponse
                    : []
            );


            setMyNominations(normalizeNominations(nominationsResponse));

        }
        catch (error) {

            console.error(
                "Failed to load candidate nominations:",
                error
            );

            toast.error(
                "Failed to load candidate nomination information."
            );

        }
        finally {

            setLoading(false);

        }

    };


    /*
     * ============================================================
     * SELECT NOMINATION FORM
     * ============================================================
     */

    const handleFormChange = async (event) => {

        const formId = event.target.value;

        setSelectedFormId(formId);
        setSelectedForm(null);
        setPositions([]);
        setSelectedPosition("");
        setResponses({});


        if (!formId) {
            return;
        }


        try {

            setLoading(true);

            const form =
                await voterCandidateNominationService
                    .getPublicForm(formId);

            setSelectedForm(form);


            /*
             * Reuse the existing Position API.
             *
             * We only request positions belonging to
             * the election attached to this nomination form.
             */

            const positionResponse =
                await positionService.getPositions({
                    election: form.election_id,
                    page_size: 1000,
                });


            const positionList =
                Array.isArray(positionResponse)
                    ? positionResponse
                    : (
                        Array.isArray(
                            positionResponse?.results
                        )
                            ? positionResponse.results
                            : []
                    );


            setPositions(positionList);


            /*
             * Prepare initial values for every dynamic
             * nomination field.
             */

            const initialResponses = {};

            (
                Array.isArray(form.fields)
                    ? form.fields
                    : []
            ).forEach((field) => {

                if (
                    field.field_type === "BOOLEAN"
                ) {

                    initialResponses[
                        field.field_key
                    ] = false;

                }
                else {

                    initialResponses[
                        field.field_key
                    ] = "";

                }

            });


            setResponses(initialResponses);

        }
        catch (error) {

            console.error(
                "Failed to load nomination form:",
                error
            );

            toast.error(
                error?.response?.data?.message ||
                error?.response?.data?.detail ||
                "Failed to load nomination form."
            );

            setSelectedForm(null);

        }
        finally {

            setLoading(false);

        }

    };


    /*
     * ============================================================
     * DYNAMIC FIELD CHANGE
     * ============================================================
     */

    const handleResponseChange = (
        fieldKey,
        value
    ) => {

        setResponses((previous) => ({
            ...previous,
            [fieldKey]: value,
        }));

    };


    /*
     * ============================================================
     * CHECK EXISTING NOMINATION
     * ============================================================
     */

    const existingNomination = useMemo(() => {
        if (!selectedForm || !selectedPosition) return null;

        return myNominations.find((nomination) =>
            String(nomination.election_id) ===
            String(selectedForm.election_id) &&
            String(nomination.position_id) ===
            String(selectedPosition)
        ) || null;
    }, [myNominations, selectedForm, selectedPosition]);

    const alreadyNominated = Boolean(existingNomination);



    /*
     * ============================================================
     * VALIDATION
     * ============================================================
     */

    const validateForm = () => {

        if (!selectedFormId) {

            toast.error(
                "Please select a nomination form."
            );

            return false;

        }


        if (!selectedPosition) {

            toast.error(
                "Please select a position."
            );

            return false;

        }


        if (alreadyNominated) {

            toast.error(
                "You have already submitted a nomination for this position."
            );

            return false;

        }


        const fields =
            Array.isArray(selectedForm?.fields)
                ? selectedForm.fields
                : [];


        for (const field of fields) {

            if (!field.is_required) {
                continue;
            }


            const value =
                responses[field.field_key];


            if (
                value === undefined ||
                value === null ||
                (
                    typeof value === "string" &&
                    !value.trim()
                )
            ) {

                toast.error(
                    `${field.label} is required.`
                );

                return false;

            }

        }


        return true;

    };


    /*
     * ============================================================
     * SUBMIT NOMINATION
     * ============================================================
     */

    const handleSubmit = async (event) => {

        event.preventDefault();


        if (!validateForm()) {
            return;
        }


        try {

            setSubmitting(true);


            await voterCandidateNominationService
                .submitNomination(
                    selectedFormId,
                    selectedPosition,
                    responses
                );


            toast.success(
                "Candidate nomination submitted successfully."
            );


            /*
             * Refresh nominations after successful submission.
             */

            const nominations =
                await voterCandidateNominationService
                    .getMyNominations();


            // setMyNominations(
            //     Array.isArray(nominations)
            //         ? nominations
            //         : []
            // );

            setMyNominations(normalizeNominations(nominations));


            /*
             * Reset the current application.
             */

            setSelectedPosition("");


            const resetResponses = {};

            (
                selectedForm?.fields || []
            ).forEach((field) => {

                resetResponses[
                    field.field_key
                ] =
                    field.field_type ===
                        "BOOLEAN"
                        ? false
                        : "";

            });


            setResponses(resetResponses);

        }
        catch (error) {

            console.error(
                "Failed to submit nomination:",
                error
            );


            const data =
                error?.response?.data;


            let message =
                "Failed to submit candidate nomination.";


            if (
                typeof data?.message === "string"
            ) {

                message = data.message;

            }
            else if (
                typeof data?.detail === "string"
            ) {

                message = data.detail;

            }
            else if (
                typeof data?.error === "string"
            ) {

                message = data.error;

            }


            toast.error(message);

        }
        finally {

            setSubmitting(false);

        }

    };


    /*
     * ============================================================
     * STATUS STYLE
     * ============================================================
     */

    const getStatusClass = (status) => {

        switch (status) {

            case "APPROVED":
                return (
                    "bg-green-100 text-green-700"
                );

            case "REJECTED":
                return (
                    "bg-red-100 text-red-700"
                );

            case "WITHDRAWN":
                return (
                    "bg-gray-100 text-gray-700"
                );

            default:
                return (
                    "bg-yellow-100 text-yellow-700"
                );

        }

    };


    /*
     * ============================================================
     * DYNAMIC FIELD RENDERER
     * ============================================================
     */

    const renderDynamicField = (field) => {

        const value =
            responses[field.field_key] ?? "";


        const commonClass =
            "w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500";


        switch (field.field_type) {

            case "TEXTAREA":

                return (
                    <textarea
                        rows="4"
                        className={commonClass}
                        value={value}
                        onChange={(event) =>
                            handleResponseChange(
                                field.field_key,
                                event.target.value
                            )
                        }
                    />
                );


            case "NUMBER":

                return (
                    <input
                        type="number"
                        className={commonClass}
                        value={value}
                        onChange={(event) =>
                            handleResponseChange(
                                field.field_key,
                                event.target.value
                            )
                        }
                    />
                );


            case "EMAIL":

                return (
                    <input
                        type="email"
                        className={commonClass}
                        value={value}
                        onChange={(event) =>
                            handleResponseChange(
                                field.field_key,
                                event.target.value
                            )
                        }
                    />
                );


            case "PHONE":

                return (
                    <input
                        type="tel"
                        className={commonClass}
                        value={value}
                        onChange={(event) =>
                            handleResponseChange(
                                field.field_key,
                                event.target.value
                            )
                        }
                    />
                );


            case "DATE":

                return (
                    <input
                        type="date"
                        className={commonClass}
                        value={value}
                        onChange={(event) =>
                            handleResponseChange(
                                field.field_key,
                                event.target.value
                            )
                        }
                    />
                );


            case "BOOLEAN":

                return (
                    <label className="inline-flex items-center gap-2">
                        <input
                            type="checkbox"
                            checked={Boolean(value)}
                            onChange={(event) =>
                                handleResponseChange(
                                    field.field_key,
                                    event.target.checked
                                )
                            }
                            className="h-4 w-4"
                        />

                        <span className="text-sm text-gray-600">
                            Yes
                        </span>
                    </label>
                );


            /*
             * FILE / IMAGE are intentionally not rendered
             * as upload controls yet because the current
             * submission API accepts JSON responses rather
             * than multipart file uploads.
             */

            case "FILE":
            case "IMAGE":

                return (
                    <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-3 text-sm text-yellow-800">
                        File upload for this field is not
                        supported by the current nomination
                        submission API.
                    </div>
                );


            default:

                return (
                    <input
                        type="text"
                        className={commonClass}
                        value={value}
                        onChange={(event) =>
                            handleResponseChange(
                                field.field_key,
                                event.target.value
                            )
                        }
                    />
                );

        }

    };


    /*
     * ============================================================
     * LOADING
     * ============================================================
     */

    if (
        loading &&
        forms.length === 0 &&
        !selectedForm
    ) {

        return <LoadingSpinner />;

    }


    /*
     * ============================================================
     * PAGE
     * ============================================================
     */

    return (

        <div className="max-w-7xl mx-auto p-6">

            {/* HEADER */}
            <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                    <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
                        Candidate Nominations
                    </h1>

                    <p className="mt-2 text-sm text-gray-500 sm:text-base">
                        Submit and track your candidate nominations.
                    </p>
                </div>

                <div className="flex shrink-0 sm:justify-end">
                    <Button
                        onClick={() => navigate(-1)}
                    >
                        Back
                    </Button>
                </div>
            </div>




            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">

                {/* ============================================= */}
                {/* NOMINATION FORM                               */}
                {/* ============================================= */}

                <div className="xl:col-span-2">

                    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">

                        <h2 className="text-xl font-semibold mb-5">
                            Submit Nomination
                        </h2>


                        {forms.length === 0 ? (

                            <div className="bg-gray-50 border border-gray-200 rounded-lg p-6 text-center">

                                <p className="font-medium text-gray-700">
                                    No nomination forms are
                                    currently available.
                                </p>

                                <p className="text-sm text-gray-500 mt-2">
                                    You must be verified and
                                    eligible for an election
                                    before submitting a
                                    nomination.
                                </p>

                            </div>

                        ) : (

                            <form onSubmit={handleSubmit}>

                                {/* NOMINATION FORM SELECT */}

                                <div className="mb-5">

                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Nomination Form
                                    </label>

                                    <select
                                        value={selectedFormId}
                                        onChange={handleFormChange}
                                        className="w-full border border-gray-300 rounded-lg px-3 py-2"
                                    >

                                        <option value="">
                                            Select nomination form
                                        </option>

                                        {forms.map((form) => (

                                            <option
                                                key={form.id}
                                                value={form.id}
                                            >
                                                {
                                                    form.election_title ||
                                                    form.title
                                                }
                                            </option>

                                        ))}

                                    </select>

                                </div>


                                {selectedForm && (

                                    <>

                                        {/* ELECTION INFORMATION */}

                                        <div className="bg-blue-50 border border-blue-100 rounded-lg p-4 mb-6">

                                            <h3 className="font-semibold text-gray-900">
                                                {
                                                    selectedForm
                                                        .election_title
                                                }
                                            </h3>

                                            {selectedForm
                                                .organization_name && (

                                                    <p className="text-sm text-gray-600 mt-1">
                                                        {
                                                            selectedForm
                                                                .organization_name
                                                        }
                                                    </p>

                                                )}


                                            {selectedForm.description && (

                                                <p className="text-sm text-gray-600 mt-3">
                                                    {
                                                        selectedForm
                                                            .description
                                                    }
                                                </p>

                                            )}


                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4 text-sm">

                                                <div>

                                                    <span className="font-medium">
                                                        Opens:
                                                    </span>{" "}

                                                    {
                                                        selectedForm
                                                            .nomination_open
                                                            ? new Date(
                                                                selectedForm
                                                                    .nomination_open
                                                            ).toLocaleString()
                                                            : "Immediately"
                                                    }

                                                </div>

                                                <div>

                                                    <span className="font-medium">
                                                        Closes:
                                                    </span>{" "}

                                                    {
                                                        selectedForm
                                                            .nomination_close
                                                            ? new Date(
                                                                selectedForm
                                                                    .nomination_close
                                                            ).toLocaleString()
                                                            : "Not specified"
                                                    }

                                                </div>

                                            </div>

                                        </div>


                                        {/* POSITION */}

                                        <div className="mb-5">

                                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                                Position
                                                <span className="text-red-500 ml-1">
                                                    *
                                                </span>
                                            </label>

                                            <select
                                                value={
                                                    selectedPosition
                                                }
                                                onChange={(event) =>
                                                    setSelectedPosition(
                                                        event.target.value
                                                    )
                                                }
                                                className="w-full border border-gray-300 rounded-lg px-3 py-2"
                                            >

                                                <option value="">
                                                    Select position
                                                </option>

                                                {positions.map(
                                                    (position) => (

                                                        <option
                                                            key={
                                                                position.id
                                                            }
                                                            value={
                                                                position.id
                                                            }
                                                        >
                                                            {
                                                                position.title
                                                            }
                                                        </option>

                                                    )
                                                )}

                                            </select>


                                            {alreadyNominated && (

                                                <p className="mt-2 text-sm text-red-600">
                                                    You have already
                                                    submitted a nomination
                                                    for this position.
                                                </p>

                                            )}

                                        </div>


                                        {/* DYNAMIC FIELDS */}

                                        {(
                                            selectedForm.fields || []
                                        ).map((field) => (

                                            <div
                                                key={field.id}
                                                className="mb-5"
                                            >

                                                <label className="block text-sm font-medium text-gray-700 mb-2">

                                                    {field.label}

                                                    {field.is_required && (

                                                        <span className="text-red-500 ml-1">
                                                            *
                                                        </span>

                                                    )}

                                                </label>


                                                {renderDynamicField(
                                                    field
                                                )}

                                            </div>

                                        ))}


                                        {/* SUBMIT */}

                                        <button
                                            type="submit"
                                            disabled={
                                                submitting ||
                                                alreadyNominated
                                            }
                                            className="px-5 py-2.5 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                                        >

                                            {
                                                submitting
                                                    ? "Submitting..."
                                                    : "Submit Nomination"
                                            }

                                        </button>

                                    </>

                                )}

                            </form>

                        )}

                    </div>

                </div>


                {/* ============================================= */}
                {/* MY NOMINATIONS                                */}
                {/* ============================================= */}

                <div>

                    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">

                        <h2 className="text-xl font-semibold mb-5">
                            My Nominations
                        </h2>


                        {myNominations.length === 0 ? (

                            <p className="text-sm text-gray-500">
                                You have not submitted any
                                nominations yet.
                            </p>

                        ) : (

                            <div className="space-y-4">

                                {myNominations.map(
                                    (nomination) => (

                                        <div
                                            key={nomination.id}
                                            className="border border-gray-200 rounded-lg p-4"
                                        >

                                            <div className="flex justify-between gap-3">

                                                <div>

                                                    <p className="font-medium text-gray-900">
                                                        {
                                                            nomination
                                                                .position_title ||
                                                            nomination
                                                                .position_name ||
                                                            "Candidate Nomination"
                                                        }
                                                    </p>

                                                    <p className="text-sm text-gray-500 mt-1">
                                                        {
                                                            nomination
                                                                .election_title ||
                                                            nomination
                                                                .election_name ||
                                                            ""
                                                        }
                                                    </p>

                                                </div>


                                                <span
                                                    className={
                                                        `inline-flex h-fit px-2.5 py-1 rounded-full text-xs font-semibold ${getStatusClass(
                                                            nomination.status
                                                        )}`
                                                    }
                                                >
                                                    {
                                                        nomination.status
                                                    }
                                                </span>

                                            </div>


                                            {nomination.submitted_at && (

                                                <p className="text-xs text-gray-400 mt-3">
                                                    Submitted:{" "}
                                                    {
                                                        new Date(
                                                            nomination
                                                                .submitted_at
                                                        ).toLocaleString()
                                                    }
                                                </p>

                                            )}


                                            {
                                                nomination.status ===
                                                "REJECTED" &&
                                                nomination
                                                    .rejection_reason && (

                                                    <div className="mt-3 bg-red-50 rounded-md p-3">

                                                        <p className="text-xs font-medium text-red-700">
                                                            Rejection Reason
                                                        </p>

                                                        <p className="text-sm text-red-600 mt-1">
                                                            {
                                                                nomination
                                                                    .rejection_reason
                                                            }
                                                        </p>

                                                    </div>

                                                )
                                            }

                                        </div>

                                    )
                                )}

                            </div>

                        )}

                    </div>

                </div>

            </div>

        </div>

    );

};


export default CandidateNominationPage;