import { useEffect, useState } from "react";

import publicVoterRegistrationService
    from "../../services/publicVoterRegistrationService";

import { Link, useSearchParams } from "react-router-dom";

const VoterRegistrationPage = () => {

    const [forms, setForms] = useState([]);
    const [selectedFormId, setSelectedFormId] =
        useState("");

    const [form, setForm] = useState(null);

    const [responses, setResponses] =
        useState({});

    const [loading, setLoading] =
        useState(true);

    const [formLoading, setFormLoading] =
        useState(false);

    const [submitting, setSubmitting] =
        useState(false);

    const [error, setError] =
        useState("");

    const [success, setSuccess] =
        useState(null);

    const [searchParams] = useSearchParams();

    const linkedFormId = searchParams.get("form");

    useEffect(() => {
        if (linkedFormId) {
            setSelectedFormId(linkedFormId);
            setLoading(false);
            loadForm(linkedFormId);
        } else {
            setForm(null);
            setResponses({});
            loadAvailableForms();
        }
    }, [linkedFormId]);


    const loadAvailableForms = async () => {

        try {

            setLoading(true);
            setError("");

            const data =
                await publicVoterRegistrationService
                    .getAvailableForms();

            setForms(
                Array.isArray(data)
                    ? data
                    : data?.results || []
            );

        } catch (err) {

            console.error(
                "Failed to load registration forms:",
                err
            );

            setError(
                err?.response?.data?.message ||
                err?.response?.data?.detail ||
                "Unable to load voter registration forms."
            );

        } finally {

            setLoading(false);
        }
    };


    const loadForm = async (formId) => {

        if (!formId) {

            setForm(null);
            setResponses({});
            return;
        }

        try {

            setFormLoading(true);
            setError("");
            setSuccess(null);

            const data =
                await publicVoterRegistrationService
                    .getForm(formId);

            setForm(data);

            const initialResponses = {};

            (data?.fields || []).forEach(
                (field) => {

                    if (
                        field.field_type === "BOOLEAN"
                    ) {
                        initialResponses[
                            field.field_key
                        ] = false;
                    } else {
                        initialResponses[
                            field.field_key
                        ] = "";
                    }
                }
            );

            setResponses(initialResponses);

        } catch (err) {

            console.error(
                "Failed to load registration form:",
                err
            );

            setForm(null);

            setError(
                err?.response?.data?.message ||
                err?.response?.data?.detail ||
                "Unable to load the selected registration form."
            );

        } finally {

            setFormLoading(false);
        }
    };


    const handleFormSelection = (event) => {

        const formId = event.target.value;

        setSelectedFormId(formId);

        loadForm(formId);
    };


    const handleChange = (
        fieldKey,
        value
    ) => {

        setResponses(
            (previous) => ({
                ...previous,
                [fieldKey]: value,
            })
        );
    };


    const validateForm = () => {

        const fields = form?.fields || [];

        for (const field of fields) {

            if (!field.is_required) {
                continue;
            }

            const value =
                responses[field.field_key];

            if (
                field.field_type === "BOOLEAN"
            ) {

                if (value !== true) {

                    setError(
                        `${field.label} is required.`
                    );

                    return false;
                }

                continue;
            }

            if (
                value === undefined ||
                value === null ||
                String(value).trim() === ""
            ) {

                setError(
                    `${field.label} is required.`
                );

                return false;
            }
        }

        return true;
    };


    const handleSubmit = async (event) => {

        event.preventDefault();

        setError("");
        setSuccess(null);

        if (!form) {

            setError(
                "Please select an election registration form."
            );

            return;
        }

        if (!validateForm()) {
            return;
        }

        try {

            setSubmitting(true);

            const data =
                await publicVoterRegistrationService
                    .submitRegistration(
                        form.id,
                        responses
                    );

            setSuccess(data);

            window.scrollTo({
                top: 0,
                behavior: "smooth",
            });

        } catch (err) {

            console.error(
                "Registration submission failed:",
                err
            );

            const responseData =
                err?.response?.data;

            if (
                responseData?.responses &&
                Array.isArray(
                    responseData.responses
                )
            ) {

                setError(
                    responseData.responses.join(" ")
                );

            } else {

                setError(
                    responseData?.message ||
                    responseData?.detail ||
                    "Unable to submit voter registration."
                );
            }

        } finally {

            setSubmitting(false);
        }
    };


    const formatDate = (value) => {

        if (!value) {
            return "Not specified";
        }

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return "Not specified";
        }

        return date.toLocaleString();
    };


    const renderField = (field) => {

        const value =
            responses[field.field_key] ?? "";

        const commonClassName = `
            mt-1
            w-full
            rounded-lg
            border
            border-gray-300
            px-3
            py-2
            text-sm
            outline-none
            focus:border-blue-500
            focus:ring-2
            focus:ring-blue-100
        `;


        switch (field.field_type) {

            case "TEXT":

                return (
                    <input
                        type="text"
                        value={value}
                        required={
                            field.is_required
                        }
                        onChange={(event) =>
                            handleChange(
                                field.field_key,
                                event.target.value
                            )
                        }
                        className={
                            commonClassName
                        }
                    />
                );


            case "NUMBER":

                return (
                    <input
                        type="number"
                        value={value}
                        required={
                            field.is_required
                        }
                        onChange={(event) =>
                            handleChange(
                                field.field_key,
                                event.target.value
                            )
                        }
                        className={
                            commonClassName
                        }
                    />
                );


            case "EMAIL":

                return (
                    <input
                        type="email"
                        value={value}
                        required={
                            field.is_required
                        }
                        onChange={(event) =>
                            handleChange(
                                field.field_key,
                                event.target.value
                            )
                        }
                        className={
                            commonClassName
                        }
                    />
                );


            case "PHONE":

                return (
                    <input
                        type="tel"
                        value={value}
                        required={
                            field.is_required
                        }
                        onChange={(event) =>
                            handleChange(
                                field.field_key,
                                event.target.value
                            )
                        }
                        className={
                            commonClassName
                        }
                    />
                );


            case "DATE":

                return (
                    <input
                        type="date"
                        value={value}
                        required={
                            field.is_required
                        }
                        onChange={(event) =>
                            handleChange(
                                field.field_key,
                                event.target.value
                            )
                        }
                        className={
                            commonClassName
                        }
                    />
                );


            case "SELECT":

                return (
                    <select
                        value={value}
                        required={
                            field.is_required
                        }
                        onChange={(event) =>
                            handleChange(
                                field.field_key,
                                event.target.value
                            )
                        }
                        className={
                            commonClassName
                        }
                    >
                        <option value="">
                            Select an option
                        </option>

                        {(field.options || []).map(
                            (option) => (

                                <option
                                    key={String(option)}
                                    value={String(option)}
                                >
                                    {String(option)}
                                </option>
                            )
                        )}

                    </select>
                );


            case "BOOLEAN":

                return (
                    <label
                        className="
                            mt-2
                            flex
                            items-center
                            gap-3
                            rounded-lg
                            border
                            border-gray-200
                            p-3
                        "
                    >
                        <input
                            type="checkbox"
                            checked={
                                Boolean(value)
                            }
                            onChange={(event) =>
                                handleChange(
                                    field.field_key,
                                    event.target.checked
                                )
                            }
                            className="
                                h-4
                                w-4
                            "
                        />

                        <span
                            className="
                                text-sm
                                text-gray-700
                            "
                        >
                            Yes
                        </span>
                    </label>
                );


            default:

                return (
                    <input
                        type="text"
                        value={value}
                        required={
                            field.is_required
                        }
                        onChange={(event) =>
                            handleChange(
                                field.field_key,
                                event.target.value
                            )
                        }
                        className={
                            commonClassName
                        }
                    />
                );
        }
    };


    return (

        <div
            className="
                min-h-screen
                bg-gray-100
                px-4
                py-10
            "
        >

            <div
                className="
                    mx-auto
                    max-w-3xl
                "
            >

                <div
                    className="
                        mb-6
                        text-center
                    "
                >

                    <h1
                        className="
                            text-3xl
                            font-bold
                            text-gray-900
                        "
                    >
                        Voter Registration
                    </h1>

                    <p
                        className="
                            mt-2
                            text-gray-600
                        "
                    >
                        Register to participate in an
                        available election.
                    </p>

                </div>


                {error && (

                    <div
                        className="
                            mb-6
                            rounded-lg
                            border
                            border-red-200
                            bg-red-50
                            px-4
                            py-3
                            text-sm
                            text-red-700
                        "
                    >
                        {error}
                    </div>
                )}


                {success && (

                    <div
                        className="
                            mb-6
                            rounded-xl
                            border
                            border-green-200
                            bg-green-50
                            p-6
                        "
                    >

                        <h2
                            className="
                                text-lg
                                font-semibold
                                text-green-800
                            "
                        >
                            Registration Submitted
                        </h2>

                        <p
                            className="
                                mt-2
                                text-sm
                                text-green-700
                            "
                        >
                            Your voter registration
                            was submitted successfully.
                        </p>


                        <div
                            className="
                                mt-4
                                rounded-lg
                                bg-white
                                p-4
                                text-sm
                            "
                        >

                            <p
                                className="
                                    text-gray-500
                                "
                            >
                                Registration ID
                            </p>

                            <p
                                className="
                                    mt-1
                                    break-all
                                    font-mono
                                    font-semibold
                                    text-gray-900
                                "
                            >
                                {
                                    success
                                        .registration_id
                                }
                            </p>

                        </div>


                        <div
                            className="
                                mt-4
                                text-sm
                                text-green-800
                            "
                        >
                            <p>
                                Registration status:{" "}
                                <strong>
                                    {
                                        success.status ||
                                        "PENDING"
                                    }
                                </strong>
                            </p>

                            <p className="mt-1">
                                Verification status:{" "}
                                <strong>
                                    {
                                        success
                                            .verification_status ||
                                        "PENDING"
                                    }
                                </strong>
                            </p>
                        </div>


                        <p
                            className="
                                mt-4
                                text-sm
                                text-gray-600
                            "
                        >
                            Save your Registration ID.
                            You will need it when
                            activating your voter account
                            after verification.
                        </p>

                    </div>
                )}
                {/* <div className="mt-5">
                    <Link
                        to="/activate-voter-account"
                        className="
                            inline-flex
                            rounded-lg
                            bg-green-700
                            px-4
                            py-2.5
                            text-sm
                            font-semibold
                            text-white
                            transition
                            hover:bg-green-800
                        "
                    >
                        Activate Account After Verification
                    </Link>
                </div> */}

                {!success && (

                    <div
                        className="
                            rounded-xl
                            border
                            border-gray-200
                            bg-white
                            p-6
                            shadow-sm
                        "
                    >

                        {loading ? (

                            <div
                                className="
                                    py-10
                                    text-center
                                    text-gray-500
                                "
                            >
                                Loading available
                                elections...
                            </div>

                        ) : !linkedFormId && forms.length === 0 ? (

                            <div
                                className="
                                    py-10
                                    text-center
                                "
                            >

                                <h2
                                    className="
                                        font-semibold
                                        text-gray-800
                                    "
                                >
                                    No Registration
                                    Available
                                </h2>

                                <p
                                    className="
                                        mt-2
                                        text-sm
                                        text-gray-500
                                    "
                                >
                                    There are currently
                                    no open voter
                                    registration forms.
                                </p>

                            </div>

                        ) : (

                            <>
                                {!linkedFormId && (
                                    <div className="mb-6">

                                        <label
                                            className="
                                            block
                                            text-sm
                                            font-medium
                                            text-gray-700
                                        "
                                        >
                                            Select Election
                                        </label>

                                        <select
                                            value={
                                                selectedFormId
                                            }
                                            onChange={
                                                handleFormSelection
                                            }
                                            className="
                                            mt-1
                                            w-full
                                            rounded-lg
                                            border
                                            border-gray-300
                                            px-3
                                            py-2
                                        "
                                        >

                                            <option value="">
                                                Select an
                                                election
                                            </option>

                                            {forms.map(
                                                (item) => (

                                                    <option
                                                        key={
                                                            item.id
                                                        }
                                                        value={
                                                            item.id
                                                        }
                                                    >
                                                        {
                                                            item
                                                                .election_title
                                                        }
                                                        {" — "}
                                                        {
                                                            item
                                                                .organization_name
                                                        }
                                                    </option>
                                                )
                                            )}

                                        </select>

                                    </div>
                                )}

                                {formLoading && (

                                    <div
                                        className="
                                    py-8
                                    text-center
                                    text-gray-500
                                    "
                                    >
                                        Loading
                                        registration
                                        form...
                                    </div>
                                )}




                                {!formLoading && form && (

                                    <form
                                        onSubmit={
                                            handleSubmit
                                        }
                                    >

                                        <div
                                            className="
                                                mb-6
                                                rounded-lg
                                                bg-gray-50
                                                p-4
                                            "
                                        >

                                            <h2
                                                className="
                                                    text-xl
                                                    font-semibold
                                                    text-gray-900
                                                "
                                            >
                                                {
                                                    form.title
                                                }
                                            </h2>

                                            {
                                                form.description && (

                                                    <p
                                                        className="
                                                            mt-2
                                                            text-sm
                                                            text-gray-600
                                                        "
                                                    >
                                                        {
                                                            form
                                                                .description
                                                        }
                                                    </p>
                                                )
                                            }


                                            <div
                                                className="
                                                    mt-3
                                                    grid
                                                    gap-2
                                                    text-xs
                                                    text-gray-500
                                                    sm:grid-cols-2
                                                "
                                            >

                                                <p>
                                                    Opens:{" "}
                                                    {
                                                        formatDate(
                                                            form
                                                                .registration_open
                                                        )
                                                    }
                                                </p>

                                                <p>
                                                    Closes:{" "}
                                                    {
                                                        formatDate(
                                                            form
                                                                .registration_close
                                                        )
                                                    }
                                                </p>

                                            </div>

                                        </div>


                                        <div
                                            className="
                                                space-y-5
                                            "
                                        >

                                            {(form.fields || [])
                                                .map(
                                                    (field) => (

                                                        <div
                                                            key={
                                                                field.id ||
                                                                field
                                                                    .field_key
                                                            }
                                                        >

                                                            <label
                                                                className="
                                                                    block
                                                                    text-sm
                                                                    font-medium
                                                                    text-gray-700
                                                                "
                                                            >
                                                                {
                                                                    field
                                                                        .label
                                                                }

                                                                {
                                                                    field
                                                                        .is_required && (

                                                                        <span
                                                                            className="
                                                                                ml-1
                                                                                text-red-500
                                                                            "
                                                                        >
                                                                            *
                                                                        </span>
                                                                    )
                                                                }

                                                            </label>

                                                            {
                                                                renderField(
                                                                    field
                                                                )
                                                            }

                                                        </div>
                                                    )
                                                )}

                                        </div>


                                        <button
                                            type="submit"
                                            disabled={
                                                submitting
                                            }
                                            className="
                                                mt-8
                                                w-full
                                                rounded-lg
                                                bg-blue-600
                                                px-4
                                                py-3
                                                font-semibold
                                                text-white
                                                transition
                                                hover:bg-blue-700
                                                disabled:cursor-not-allowed
                                                disabled:opacity-60
                                            "
                                        >
                                            {
                                                submitting
                                                    ? "Submitting..."
                                                    : "Submit Voter Registration"
                                            }
                                        </button>

                                    </form>

                                )}


                            </>

                        )}

                    </div>
                )}


                <div
                    className="
                        mt-6
                        text-center
                        text-sm
                        text-gray-500
                    "
                >
                    Already have an activated voter
                    account?{" "}

                    <a
                        href="/login"
                        className="
                            font-medium
                            text-blue-600
                            hover:underline
                        "
                    >
                        Login
                    </a>
                </div>

            </div>

        </div>
    );
};


export default VoterRegistrationPage;