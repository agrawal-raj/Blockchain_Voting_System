import {
    useEffect,
    useState,
} from "react";

import { toast } from "react-hot-toast";

import Card
    from "../common/Card";

import Button
    from "../common/Button";

import Table
    from "../common/Table";

import StatusBadge
    from "../common/StatusBadge";

import positionService
    from "../../services/positionService";

import registrationFormService
    from "../../services/registrationFormService";

import candidateEligibilityService
    from "../../services/candidateEligibilityService";


const OPERATOR_OPTIONS = [

    {
        value: "EQUALS",
        label: "Equals",
    },

    {
        value: "NOT_EQUALS",
        label: "Not Equals",
    },

    {
        value: "IN",
        label: "In",
    },

    {
        value: "NOT_IN",
        label: "Not In",
    },

    {
        value: "GREATER_THAN",
        label: "Greater Than",
    },

    {
        value: "GREATER_THAN_OR_EQUAL",
        label: "Greater Than or Equal",
    },

    {
        value: "LESS_THAN",
        label: "Less Than",
    },

    {
        value: "LESS_THAN_OR_EQUAL",
        label: "Less Than or Equal",
    },

];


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


const normalizeList = (
    data
) => {

    if (Array.isArray(data)) {

        return data;

    }

    if (Array.isArray(data?.results)) {

        return data.results;

    }

    return [];

};


const formatExpectedValue = (
    value
) => {

    if (
        value === null
        || value === undefined
    ) {

        return "—";

    }

    try {

        return JSON.stringify(
            value
        );

    }
    catch {

        return String(value);

    }

};


const parseExpectedValue = (
    value
) => {

    const trimmed =
        value.trim();

    if (!trimmed) {

        throw new Error(
            "Expected value is required."
        );

    }

    /*
     * JSON is intentional here because the
     * backend CandidateEligibilityRule uses
     * JSONField.
     *
     * Examples:
     *
     * "Engineering"
     * 18
     * ["Engineering", "Management"]
     * true
     */

    try {

        return JSON.parse(
            trimmed
        );

    }
    catch {

        /*
         * Allow a normal unquoted string
         * for easier admin usage.
         */

        return trimmed;

    }

};


export default function CandidateEligibilityManager({
    electionId,
}) {

    /*
     * ============================================================
     * DATA STATE
     * ============================================================
     */

    const [
        positions,
        setPositions,
    ] = useState([]);

    const [
        registrationFields,
        setRegistrationFields,
    ] = useState([]);

    const [
        rules,
        setRules,
    ] = useState([]);

    const [
        eligibleVoters,
        setEligibleVoters,
    ] = useState([]);


    /*
     * ============================================================
     * SELECTION STATE
     * ============================================================
     */

    const [
        selectedPositionId,
        setSelectedPositionId,
    ] = useState("");


    /*
     * ============================================================
     * RULE FORM STATE
     * ============================================================
     */

    const [
        selectedFieldId,
        setSelectedFieldId,
    ] = useState("");

    const [
        selectedDataSource,
        setSelectedDataSource,
    ] = useState("REGISTRATION");

    const [
        datasetFieldKey,
        setDatasetFieldKey,
    ] = useState("");

    const [
        selectedOperator,
        setSelectedOperator,
    ] = useState("EQUALS");

    const [
        expectedValue,
        setExpectedValue,
    ] = useState("");

    const [
        ruleActive,
        setRuleActive,
    ] = useState(true);

    const [
        editingRuleId,
        setEditingRuleId,
    ] = useState(null);


    /*
     * ============================================================
     * LOADING STATE
     * ============================================================
     */

    const [
        loadingPositions,
        setLoadingPositions,
    ] = useState(false);

    const [
        loadingFields,
        setLoadingFields,
    ] = useState(false);

    const [
        loadingRules,
        setLoadingRules,
    ] = useState(false);

    const [
        loadingEligibleVoters,
        setLoadingEligibleVoters,
    ] = useState(false);

    const [
        savingRule,
        setSavingRule,
    ] = useState(false);

    const [
        evaluating,
        setEvaluating,
    ] = useState(false);

    const [
        deletingRuleId,
        setDeletingRuleId,
    ] = useState(null);


    /*
     * ============================================================
     * LOAD POSITIONS
     * ============================================================
     */

    useEffect(() => {

        setSelectedPositionId("");

        setPositions([]);

        setRegistrationFields([]);

        setRules([]);

        setEligibleVoters([]);

        if (!electionId) {

            return;

        }

        loadPositions();

    }, [electionId]);


    const loadPositions = async () => {

        try {

            setLoadingPositions(
                true
            );

            const data =
                await positionService
                    .getPositions({
                        election: electionId,
                        page_size: 1000,
                    });

            setPositions(
                normalizeList(
                    data
                )
            );

        }
        catch (error) {

            console.error(
                "Failed to load positions:",
                error
            );

            setPositions([]);

            toast.error(
                getErrorMessage(
                    error,
                    "Unable to load election positions."
                )
            );

        }
        finally {

            setLoadingPositions(
                false
            );

        }

    };


    /*
     * ============================================================
     * POSITION CHANGE
     * ============================================================
     */

    useEffect(() => {

        setRegistrationFields([]);

        setRules([]);

        setEligibleVoters([]);

        resetRuleForm();

        if (!selectedPositionId) {

            return;

        }

        loadPositionData();

    }, [selectedPositionId]);


    const loadPositionData = async () => {

        await Promise.all([
            loadRegistrationFields(),
            loadRules(),
            loadEligibleVoters(),
        ]);

    };


    /*
     * ============================================================
     * LOAD REGISTRATION FIELDS
     * ============================================================
     */

    const loadRegistrationFields = async () => {

        try {

            setLoadingFields(
                true
            );

            const forms =
                await registrationFormService
                    .getForms();

            const formList =
                normalizeList(
                    forms
                );

            const matchingForm =
                formList.find(
                    (form) =>
                        String(
                            form.election
                        ) ===
                        String(
                            electionId
                        )
                );

            if (!matchingForm?.id) {

                setRegistrationFields([]);

                toast.error(
                    "No voter registration form exists for this election."
                );

                return;

            }

            const detail =
                await registrationFormService
                    .getForm(
                        matchingForm.id
                    );

            const fields =
                Array.isArray(
                    detail?.fields
                )
                    ? detail.fields
                    : [];

            setRegistrationFields(
                fields
            );

        }
        catch (error) {

            console.error(
                "Failed to load registration fields:",
                error
            );

            setRegistrationFields([]);

            toast.error(
                getErrorMessage(
                    error,
                    "Unable to load registration fields."
                )
            );

        }
        finally {

            setLoadingFields(
                false
            );

        }

    };


    /*
     * ============================================================
     * LOAD RULES
     * ============================================================
     */

    const loadRules = async () => {

        try {

            setLoadingRules(
                true
            );

            const data =
                await candidateEligibilityService
                    .getRules(
                        selectedPositionId
                    );

            setRules(
                normalizeList(
                    data
                )
            );

        }
        catch (error) {

            console.error(
                "Failed to load candidate eligibility rules:",
                error
            );

            setRules([]);

            toast.error(
                getErrorMessage(
                    error,
                    "Unable to load candidate eligibility rules."
                )
            );

        }
        finally {

            setLoadingRules(
                false
            );

        }

    };


    /*
     * ============================================================
     * LOAD ELIGIBLE VOTERS
     * ============================================================
     */

    const loadEligibleVoters = async () => {

        try {

            setLoadingEligibleVoters(
                true
            );

            const data =
                await candidateEligibilityService
                    .getEligibleVoters(
                        selectedPositionId
                    );

            setEligibleVoters(
                normalizeList(
                    data
                )
            );

        }
        catch (error) {

            console.error(
                "Failed to load eligible voters:",
                error
            );

            setEligibleVoters([]);

        }
        finally {

            setLoadingEligibleVoters(
                false
            );

        }

    };


    /*
     * ============================================================
     * RESET RULE FORM
     * ============================================================
     */

    const resetRuleForm = () => {

        setSelectedDataSource("REGISTRATION");

        setSelectedFieldId("");

        setDatasetFieldKey("");

        setSelectedOperator(
            "EQUALS"
        );

        setExpectedValue("");

        setRuleActive(
            true
        );

        setEditingRuleId(
            null
        );

    };


    /*
     * ============================================================
     * EDIT RULE
     * ============================================================
     */

    const handleEditRule = (rule) => {
        setEditingRuleId(rule.id);

        setSelectedDataSource(
            rule.data_source || "REGISTRATION"
        );

        setSelectedFieldId(
            rule.registration_field
                ? String(rule.registration_field)
                : ""
        );

        setDatasetFieldKey(
            rule.dataset_field_key || ""
        );

        setSelectedOperator(rule.operator);

        setExpectedValue(
            formatExpectedValue(rule.expected_value)
        );

        setRuleActive(rule.is_active);

        window.scrollTo({
            top: 0,
            behavior: "smooth",
        });
    };


    /*
     * ============================================================
     * SAVE RULE
     * ============================================================
     */

    const handleSaveRule = async () => {

        if (!selectedPositionId) {

            toast.error(
                "Please select a position."
            );

            return;

        }

        if (
            selectedDataSource === "REGISTRATION"
            && !selectedFieldId
        ) {
            toast.error(
                "Please select a registration field."
            );
            return;
        }

        if (
            selectedDataSource === "OFFICIAL_DATASET"
            && !datasetFieldKey.trim()
        ) {
            toast.error(
                "Please enter an official dataset column key."
            );
            return;
        }

        let parsedValue;

        try {

            parsedValue =
                parseExpectedValue(
                    expectedValue
                );

        }
        catch (error) {

            toast.error(
                error.message
            );

            return;

        }

        try {

            setSavingRule(
                true
            );

            const payload = {
                data_source: selectedDataSource,

                registration_field:
                    selectedDataSource === "REGISTRATION"
                        ? selectedFieldId
                        : null,

                dataset_field_key:
                    selectedDataSource === "OFFICIAL_DATASET"
                        ? datasetFieldKey.trim()
                        : "",

                operator: selectedOperator,
                expected_value: parsedValue,
                is_active: ruleActive,
            };

            if (editingRuleId) {

                await candidateEligibilityService
                    .updateRule(
                        editingRuleId,
                        payload
                    );

                toast.success(
                    "Candidate eligibility rule updated."
                );

            }
            else {

                await candidateEligibilityService
                    .createRule(
                        selectedPositionId,
                        payload
                    );

                toast.success(
                    "Candidate eligibility rule created."
                );

            }

            resetRuleForm();

            await loadRules();

        }
        catch (error) {

            console.error(
                "Candidate eligibility rule save error:",
                error
            );

            toast.error(
                getErrorMessage(
                    error,
                    "Unable to save candidate eligibility rule."
                )
            );

        }
        finally {

            setSavingRule(
                false
            );

        }

    };


    /*
     * ============================================================
     * DELETE RULE
     * ============================================================
     */

    const handleDeleteRule = async (
        rule
    ) => {

        const confirmed =
            window.confirm(
                "Delete this candidate eligibility rule?"
            );

        if (!confirmed) {

            return;

        }

        try {

            setDeletingRuleId(
                rule.id
            );

            await candidateEligibilityService
                .deleteRule(
                    rule.id
                );

            toast.success(
                "Candidate eligibility rule deleted."
            );

            if (
                editingRuleId ===
                rule.id
            ) {

                resetRuleForm();

            }

            await loadRules();

        }
        catch (error) {

            console.error(
                "Candidate eligibility rule delete error:",
                error
            );

            toast.error(
                getErrorMessage(
                    error,
                    "Unable to delete candidate eligibility rule."
                )
            );

        }
        finally {

            setDeletingRuleId(
                null
            );

        }

    };


    /*
     * ============================================================
     * EVALUATE
     * ============================================================
     */

    const handleEvaluate = async () => {

        if (!selectedPositionId) {

            toast.error(
                "Please select a position."
            );

            return;

        }

        try {

            setEvaluating(
                true
            );

            const result =
                await candidateEligibilityService
                    .evaluate(
                        selectedPositionId
                    );

            toast.success(
                result?.message
                || "Candidate eligibility evaluated successfully."
            );

            await Promise.all([
                loadRules(),
                loadEligibleVoters(),
            ]);

        }
        catch (error) {

            console.error(
                "Candidate eligibility evaluation error:",
                error
            );

            toast.error(
                getErrorMessage(
                    error,
                    "Unable to evaluate candidate eligibility."
                )
            );

        }
        finally {

            setEvaluating(
                false
            );

        }

    };


    const selectedPosition =
        positions.find(
            (position) =>
                String(
                    position.id
                ) ===
                String(
                    selectedPositionId
                )
        );


    /*
     * ============================================================
     * RULE TABLE
     * ============================================================
     */

    const ruleColumns = [

        {
            key: "data_source",
            label: "Data Source / Field",

            render: (row) => (
                <div>
                    <div className="font-medium text-gray-900">
                        {row.data_source === "OFFICIAL_DATASET"
                            ? "Official Voter Dataset"
                            : "Registration Form"}
                    </div>

                    <div className="text-sm text-gray-700 mt-1">
                        {row.data_source === "OFFICIAL_DATASET"
                            ? row.dataset_field_key || "—"
                            : row.registration_field_label
                            || row.registration_field_key
                            || "—"}
                    </div>

                    {row.data_source !== "OFFICIAL_DATASET"
                        && row.registration_field_type && (
                            <div className="text-xs text-gray-500 mt-1">
                                {row.registration_field_type}
                            </div>
                        )}
                </div>
            ),
        },

        {
            key: "operator",
            label: "Operator",

            render: (row) => (

                <span>

                    {
                        row.operator_display
                        || row.operator
                        || "—"
                    }

                </span>

            ),
        },

        {
            key: "expected_value",
            label: "Expected Value",

            render: (row) => (

                <code className="text-sm">

                    {
                        formatExpectedValue(
                            row.expected_value
                        )
                    }

                </code>

            ),
        },

        {
            key: "is_active",
            label: "Status",

            render: (row) => (

                <StatusBadge
                    status={
                        row.is_active
                            ? "ACTIVE"
                            : "INACTIVE"
                    }
                />

            ),
        },

    ];


    /*
     * ============================================================
     * RENDER
     * ============================================================
     */

    return (

        <div className="mt-8">

            <Card>

                <div className="mb-6">

                    <h2 className="
                        text-xl
                        font-semibold
                        text-gray-900
                    ">

                        Candidate Eligibility

                    </h2>

                    <p className="
                        text-sm
                        text-gray-500
                        mt-1
                    ">

                        Configure position-specific eligibility
                        using the existing voter registration data.

                    </p>

                </div>


                {/* =================================================
                    POSITION
                ================================================= */}

                <div className="mb-6">

                    <label className="
                        block
                        text-sm
                        font-medium
                        text-gray-700
                        mb-2
                    ">

                        Position

                    </label>

                    <select
                        value={
                            selectedPositionId
                        }
                        onChange={
                            (event) =>
                                setSelectedPositionId(
                                    event.target.value
                                )
                        }
                        disabled={
                            loadingPositions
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

                            {
                                loadingPositions
                                    ? "Loading positions..."
                                    : "Select a position"
                            }

                        </option>

                        {
                            positions.map(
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
                            )
                        }

                    </select>

                </div>


                {
                    selectedPositionId
                    && (

                        <>

                            {/* =====================================
                                POSITION INFORMATION
                            ===================================== */}

                            <div className="
                                mb-6
                                rounded-lg
                                border
                                bg-gray-50
                                p-4
                            ">

                                <div className="
                                    text-sm
                                    text-gray-500
                                ">

                                    Configuring eligibility for

                                </div>

                                <div className="
                                    text-lg
                                    font-semibold
                                    text-gray-900
                                    mt-1
                                ">

                                    {
                                        selectedPosition?.title
                                        || "Selected Position"
                                    }

                                </div>

                            </div>


                            {/* =====================================
                                RULE FORM
                            ===================================== */}

                            <div className="
                                border
                                rounded-xl
                                p-5
                                mb-6
                            ">

                                <div className="
                                    flex
                                    justify-between
                                    items-center
                                    mb-4
                                ">

                                    <h3 className="
                                        font-semibold
                                        text-gray-900
                                    ">

                                        {
                                            editingRuleId
                                                ? "Edit Eligibility Rule"
                                                : "Add Eligibility Rule"
                                        }

                                    </h3>

                                    {
                                        editingRuleId
                                        && (

                                            <Button
                                                onClick={
                                                    resetRuleForm
                                                }
                                            >

                                                Cancel Edit

                                            </Button>

                                        )
                                    }

                                </div>


                                <div className="
                                    grid
                                    grid-cols-1
                                    md:grid-cols-3
                                    gap-4
                                ">
                                    {/* DATA SOURCE */}
                                    <div>
                                        <label className="
                                                block
                                                text-sm
                                                font-medium
                                                text-gray-700
                                                mb-2
                                            ">
                                            Eligibility Data Source
                                        </label>

                                        <select
                                            value={selectedDataSource}
                                            onChange={(event) => {
                                                const nextSource = event.target.value;

                                                setSelectedDataSource(nextSource);
                                                setSelectedFieldId("");
                                                setDatasetFieldKey("");
                                            }}
                                            className="
                                                w-full
                                                border
                                                rounded-lg
                                                px-3
                                                py-2
                                                bg-white
                                            "
                                        >
                                            <option value="REGISTRATION">
                                                Registration Form
                                            </option>

                                            <option value="OFFICIAL_DATASET">
                                                Official Voter Dataset
                                            </option>
                                        </select>
                                    </div>

                                    {/* SOURCE FIELD */}
                                    <div>
                                        {selectedDataSource === "REGISTRATION" ? (
                                            <>
                                                <label className="
                                                            block
                                                            text-sm
                                                            font-medium
                                                            text-gray-700
                                                            mb-2
                                                        ">
                                                    Registration Field
                                                </label>

                                                <select
                                                    value={selectedFieldId}
                                                    onChange={(event) =>
                                                        setSelectedFieldId(event.target.value)
                                                    }
                                                    disabled={loadingFields}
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
                                                        {loadingFields
                                                            ? "Loading fields..."
                                                            : "Select field"}
                                                    </option>

                                                    {registrationFields.map((field) => (
                                                        <option
                                                            key={field.id}
                                                            value={field.id}
                                                        >
                                                            {field.label || field.field_key}
                                                            {field.field_key
                                                                ? ` (${field.field_key})`
                                                                : ""}
                                                        </option>
                                                    ))}
                                                </select>
                                            </>
                                        ) : (
                                            <>
                                                <label className="
                                                        block
                                                        text-sm
                                                        font-medium
                                                        text-gray-700
                                                        mb-2
                                                    ">
                                                    Official Dataset Column Key
                                                </label>

                                                <input
                                                    type="text"
                                                    value={datasetFieldKey}
                                                    onChange={(event) =>
                                                        setDatasetFieldKey(event.target.value)
                                                    }
                                                    placeholder="e.g. department"
                                                    className="
                                                        w-full
                                                        border
                                                        rounded-lg
                                                        px-3
                                                        py-2
                                                    "
                                                />

                                                <p className="
                                                        text-xs
                                                        text-gray-500
                                                        mt-1
                                                    ">
                                                    Enter the exact normalized column key stored
                                                    in the matched official voter record.
                                                </p>
                                            </>
                                        )}
                                    </div>


                                    {/* OPERATOR */}

                                    <div>

                                        <label className="
                                            block
                                            text-sm
                                            font-medium
                                            text-gray-700
                                            mb-2
                                        ">

                                            Operator

                                        </label>

                                        <select
                                            value={
                                                selectedOperator
                                            }
                                            onChange={
                                                (event) =>
                                                    setSelectedOperator(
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
                                                OPERATOR_OPTIONS.map(
                                                    (option) => (

                                                        <option
                                                            key={
                                                                option.value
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


                                    {/* EXPECTED VALUE */}

                                    <div>

                                        <label className="
                                            block
                                            text-sm
                                            font-medium
                                            text-gray-700
                                            mb-2
                                        ">

                                            Expected Value

                                        </label>

                                        <input
                                            type="text"
                                            value={
                                                expectedValue
                                            }
                                            onChange={
                                                (event) =>
                                                    setExpectedValue(
                                                        event.target.value
                                                    )
                                            }
                                            placeholder={
                                                selectedOperator === "IN"
                                                    || selectedOperator === "NOT_IN"
                                                    ? '[\"A\", \"B\"]'
                                                    : '"Engineering"'
                                            }
                                            className="
                                                w-full
                                                border
                                                rounded-lg
                                                px-3
                                                py-2
                                            "
                                        />

                                        <p className="
                                            text-xs
                                            text-gray-500
                                            mt-1
                                        ">

                                            JSON value, e.g.
                                            {" "}
                                            <code>
                                                "Engineering"
                                            </code>
                                            {" "}
                                            or
                                            {" "}
                                            <code>
                                                18
                                            </code>
                                            {" "}
                                            or
                                            {" "}
                                            <code>
                                                ["A", "B"]
                                            </code>

                                        </p>

                                    </div>

                                </div>


                                <div className="
                                    flex
                                    items-center
                                    gap-3
                                    mt-4
                                ">

                                    <input
                                        type="checkbox"
                                        checked={
                                            ruleActive
                                        }
                                        onChange={
                                            (event) =>
                                                setRuleActive(
                                                    event.target.checked
                                                )
                                        }
                                    />

                                    <label className="
                                        text-sm
                                        text-gray-700
                                    ">

                                        Rule is active

                                    </label>

                                </div>


                                <div className="
                                    flex
                                    justify-end
                                    mt-5
                                ">

                                    <Button
                                        variant="primary"
                                        disabled={
                                            savingRule
                                        }
                                        onClick={
                                            handleSaveRule
                                        }
                                    >

                                        {
                                            savingRule
                                                ? "Saving..."
                                                : editingRuleId
                                                    ? "Update Rule"
                                                    : "Add Rule"
                                        }

                                    </Button>

                                </div>

                            </div>


                            {/* =====================================
                                CURRENT RULES
                            ===================================== */}

                            <div className="mb-6">

                                <div className="
                                    flex
                                    justify-between
                                    items-center
                                    mb-4
                                ">

                                    <div>

                                        <h3 className="
                                            font-semibold
                                            text-gray-900
                                        ">

                                            Current Rules

                                        </h3>

                                        <p className="
                                            text-xs
                                            text-gray-500
                                            mt-1
                                        ">

                                            All active rules must pass
                                            for the voter to be eligible.

                                        </p>

                                    </div>


                                    <Button
                                        variant="success"
                                        disabled={
                                            evaluating
                                            || loadingRules
                                        }
                                        onClick={
                                            handleEvaluate
                                        }
                                    >

                                        {
                                            evaluating
                                                ? "Evaluating..."
                                                : "Evaluate Eligibility"
                                        }

                                    </Button>

                                </div>


                                <Table
                                    columns={
                                        ruleColumns
                                    }
                                    data={
                                        rules
                                    }
                                    loading={
                                        loadingRules
                                    }
                                    renderActions={
                                        (rule) => (

                                            <div className="
                                                flex
                                                gap-2
                                            ">

                                                <Button
                                                    onClick={
                                                        () =>
                                                            handleEditRule(
                                                                rule
                                                            )
                                                    }
                                                >

                                                    Edit

                                                </Button>


                                                <Button
                                                    variant="danger"
                                                    disabled={
                                                        deletingRuleId
                                                        === rule.id
                                                    }
                                                    onClick={
                                                        () =>
                                                            handleDeleteRule(
                                                                rule
                                                            )
                                                    }
                                                >

                                                    {
                                                        deletingRuleId
                                                            === rule.id
                                                            ? "Deleting..."
                                                            : "Delete"
                                                    }

                                                </Button>

                                            </div>

                                        )
                                    }
                                />

                                {
                                    !loadingRules
                                    && rules.length === 0
                                    && (

                                        <div className="
                                            text-center
                                            text-gray-500
                                            border
                                            border-dashed
                                            rounded-lg
                                            py-8
                                            mt-3
                                        ">

                                            No candidate eligibility
                                            rules configured for this
                                            position.

                                        </div>

                                    )
                                }

                            </div>


                            {/* =====================================
                                ELIGIBLE VOTERS
                            ===================================== */}

                            <div>

                                <div className="
                                    flex
                                    justify-between
                                    items-center
                                    mb-4
                                ">

                                    <div>

                                        <h3 className="
                                            font-semibold
                                            text-gray-900
                                        ">

                                            Eligible Candidates

                                        </h3>

                                        <p className="
                                            text-xs
                                            text-gray-500
                                            mt-1
                                        ">

                                            Voters who currently satisfy
                                            this position's candidate
                                            eligibility rules.

                                        </p>

                                    </div>

                                </div>


                                {
                                    loadingEligibleVoters
                                        ? (

                                            <div className="
                                                text-center
                                                py-8
                                                text-gray-500
                                            ">

                                                Loading eligible voters...

                                            </div>

                                        )
                                        : eligibleVoters.length === 0
                                            ? (

                                                <div className="
                                                    text-center
                                                    border
                                                    border-dashed
                                                    rounded-lg
                                                    py-8
                                                    text-gray-500
                                                ">

                                                    No eligible voters
                                                    found for this position.

                                                </div>

                                            )
                                            : (

                                                <div className="
                                                    overflow-x-auto
                                                    border
                                                    rounded-lg
                                                ">

                                                    <table className="
                                                        min-w-full
                                                        divide-y
                                                    ">

                                                        <thead className="
                                                            bg-gray-50
                                                        ">

                                                            <tr>

                                                                <th className="
                                                                    px-4
                                                                    py-3
                                                                    text-left
                                                                    text-xs
                                                                    font-semibold
                                                                    text-gray-500
                                                                    uppercase
                                                                ">

                                                                    Voter

                                                                </th>

                                                                <th className="
                                                                    px-4
                                                                    py-3
                                                                    text-left
                                                                    text-xs
                                                                    font-semibold
                                                                    text-gray-500
                                                                    uppercase
                                                                ">

                                                                    Email

                                                                </th>

                                                                <th className="
                                                                    px-4
                                                                    py-3
                                                                    text-left
                                                                    text-xs
                                                                    font-semibold
                                                                    text-gray-500
                                                                    uppercase
                                                                ">

                                                                    Status

                                                                </th>

                                                            </tr>

                                                        </thead>


                                                        <tbody className="
                                                            divide-y
                                                            bg-white
                                                        ">

                                                            {
                                                                eligibleVoters.map(
                                                                    (voter) => (

                                                                        <tr
                                                                            key={
                                                                                voter.id
                                                                            }
                                                                        >

                                                                            <td className="
                                                                                px-4
                                                                                py-3
                                                                                text-sm
                                                                                font-medium
                                                                                text-gray-900
                                                                            ">

                                                                                {
                                                                                    voter.voter_name
                                                                                    || voter.name
                                                                                    || voter.voter_email
                                                                                    || "—"
                                                                                }

                                                                            </td>

                                                                            <td className="
                                                                                px-4
                                                                                py-3
                                                                                text-sm
                                                                                text-gray-600
                                                                            ">

                                                                                {
                                                                                    voter.voter_email
                                                                                    || voter.email
                                                                                    || "—"
                                                                                }

                                                                            </td>

                                                                            <td className="
                                                                                px-4
                                                                                py-3
                                                                            ">

                                                                                <StatusBadge
                                                                                    status={
                                                                                        voter.status
                                                                                        || "ELIGIBLE"
                                                                                    }
                                                                                />

                                                                            </td>

                                                                        </tr>

                                                                    )
                                                                )
                                                            }

                                                        </tbody>

                                                    </table>

                                                </div>

                                            )
                                }

                            </div>

                        </>

                    )
                }

            </Card>

        </div>

    );

}