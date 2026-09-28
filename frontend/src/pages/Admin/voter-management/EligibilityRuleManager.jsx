import {
    useEffect,
    useMemo,
    useState,
} from "react";

import { toast } from "react-hot-toast";

import Button from "../../../components/common/Button";

import eligibilityRuleService
    from "../../../services/eligibilityRuleService";


const OPERATORS = [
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
];


const EMPTY_RULE = {
    field_key: "",
    operator: "EQUALS",
    expectedValueText: "",
    is_active: true,
};


export default function EligibilityRuleManager({
    registrationForm,
    onClose,
}) {

    const [rules, setRules] =
        useState([]);

    const [loading, setLoading] =
        useState(true);

    const [saving, setSaving] =
        useState(false);

    const [editingRule, setEditingRule] =
        useState(null);

    const [ruleForm, setRuleForm] =
        useState(EMPTY_RULE);


    const fields = useMemo(() => {

        if (
            !Array.isArray(
                registrationForm?.fields
            )
        ) {
            return [];
        }

        return registrationForm.fields;

    }, [registrationForm]);


    const loadRules = async () => {

        if (!registrationForm?.id) {
            return;
        }

        try {

            setLoading(true);

            const data =
                await eligibilityRuleService
                    .getRules(
                        registrationForm.id
                    );

            setRules(
                Array.isArray(data?.results)
                    ? data.results
                    : Array.isArray(data)
                        ? data
                        : []
            );

        }
        catch (error) {

            console.error(
                "Failed to load eligibility rules:",
                error
            );

            toast.error(
                error.response?.data?.message ||
                error.response?.data?.detail ||
                "Unable to load eligibility rules."
            );

        }
        finally {

            setLoading(false);
        }
    };


    useEffect(() => {

        loadRules();

    }, [registrationForm?.id]);


    const selectedField =
        fields.find(
            (field) =>
                field.field_key ===
                ruleForm.field_key
        );


    const isMultipleOperator =
        ruleForm.operator === "IN" ||
        ruleForm.operator === "NOT_IN";


    const resetForm = () => {

        setEditingRule(null);

        setRuleForm({
            ...EMPTY_RULE,
        });
    };


    const startEditing = (rule) => {

        setEditingRule(rule);

        setRuleForm({

            field_key:
                rule.field_key,

            operator:
                rule.operator,

            expectedValueText:
                Array.isArray(
                    rule.expected_value
                )
                    ? rule.expected_value.join(", ")
                    : String(
                        rule.expected_value ?? ""
                    ),

            is_active:
                rule.is_active !== false,
        });
    };


    const buildExpectedValue = () => {

        if (isMultipleOperator) {

            return ruleForm
                .expectedValueText
                .split(",")
                .map((item) =>
                    item.trim()
                )
                .filter(Boolean);
        }

        return ruleForm
            .expectedValueText
            .trim();
    };


    const validateRule = () => {

        if (!ruleForm.field_key) {

            toast.error(
                "Please select a registration field."
            );

            return false;
        }


        const expectedValue =
            buildExpectedValue();


        if (
            isMultipleOperator &&
            expectedValue.length === 0
        ) {

            toast.error(
                "Enter at least one expected value."
            );

            return false;
        }


        if (
            !isMultipleOperator &&
            !String(expectedValue).trim()
        ) {

            toast.error(
                "Expected value is required."
            );

            return false;
        }


        /*
         * Prevent an exact duplicate rule.
         *
         * Backend currently permits multiple rules, so
         * this prevents accidental duplicates in the UI.
         */
        const duplicate =
            rules.some((rule) => {

                if (
                    editingRule &&
                    rule.id === editingRule.id
                ) {
                    return false;
                }

                if (
                    rule.field_key !==
                    ruleForm.field_key
                ) {
                    return false;
                }

                if (
                    rule.operator !==
                    ruleForm.operator
                ) {
                    return false;
                }

                return (
                    JSON.stringify(
                        rule.expected_value
                    ) ===
                    JSON.stringify(
                        expectedValue
                    )
                );
            });


        if (duplicate) {

            toast.error(
                "The same eligibility rule already exists."
            );

            return false;
        }


        return true;
    };


    const handleSave = async (
        event
    ) => {

        event.preventDefault();


        if (!validateRule()) {
            return;
        }


        const payload = {

            field_key:
                ruleForm.field_key,

            operator:
                ruleForm.operator,

            expected_value:
                buildExpectedValue(),

            is_active:
                ruleForm.is_active,
        };


        try {

            setSaving(true);


            if (editingRule) {

                await eligibilityRuleService
                    .updateRule(
                        editingRule.id,
                        payload
                    );

                toast.success(
                    "Eligibility rule updated."
                );

            }
            else {

                await eligibilityRuleService
                    .createRule(
                        registrationForm.id,
                        payload
                    );

                toast.success(
                    "Eligibility rule created."
                );
            }


            resetForm();

            await loadRules();

        }
        catch (error) {

            console.error(
                "Eligibility rule save error:",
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
                "Unable to save eligibility rule."
            );

        }
        finally {

            setSaving(false);
        }
    };


    const deleteRule = async (
        rule
    ) => {

        const confirmed =
            window.confirm(
                `Delete eligibility rule for "${rule.field_key}"?`
            );


        if (!confirmed) {
            return;
        }


        try {

            await eligibilityRuleService
                .deleteRule(
                    rule.id
                );

            toast.success(
                "Eligibility rule deleted."
            );


            if (
                editingRule?.id ===
                rule.id
            ) {
                resetForm();
            }


            await loadRules();

        }
        catch (error) {

            toast.error(
                error.response?.data?.message ||
                error.response?.data?.detail ||
                "Unable to delete eligibility rule."
            );
        }
    };


    const toggleRule = async (
        rule
    ) => {

        try {

            await eligibilityRuleService
                .updateRule(
                    rule.id,
                    {
                        is_active:
                            !rule.is_active,
                    }
                );

            toast.success(
                rule.is_active
                    ? "Rule disabled."
                    : "Rule enabled."
            );

            await loadRules();

        }
        catch (error) {

            toast.error(
                error.response?.data?.message ||
                error.response?.data?.detail ||
                "Unable to update rule."
            );
        }
    };


    const getFieldLabel = (
        fieldKey
    ) => {

        const field =
            fields.find(
                (item) =>
                    item.field_key ===
                    fieldKey
            );

        return (
            field?.label ||
            fieldKey
        );
    };


    const getOperatorLabel = (
        operator
    ) => {

        return (
            OPERATORS.find(
                (item) =>
                    item.value ===
                    operator
            )?.label ||
            operator
        );
    };


    const formatExpectedValue = (
        value
    ) => {

        if (Array.isArray(value)) {
            return value.join(", ");
        }

        return String(
            value ?? "—"
        );
    };


    return (

        <div className="space-y-6">

            {/* HEADER */}

            <div className="bg-blue-50 border border-blue-100 rounded-lg p-4">

                <h3 className="font-semibold text-lg">
                    {registrationForm?.title}
                </h3>

                <p className="text-sm text-gray-600 mt-1">
                    Configure conditions that determine
                    whether a verified voter is eligible
                    for this election.
                </p>

            </div>


            {/* RULE FORM */}

            <form
                onSubmit={handleSave}
                className="border rounded-lg p-4"
            >

                <h3 className="font-semibold mb-4">
                    {
                        editingRule
                            ? "Edit Eligibility Rule"
                            : "Add Eligibility Rule"
                    }
                </h3>


                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                    <div>

                        <label className="block text-sm font-medium mb-1">
                            Registration Field *
                        </label>

                        <select
                            value={
                                ruleForm.field_key
                            }
                            onChange={(event) =>
                                setRuleForm(
                                    (current) => ({
                                        ...current,
                                        field_key:
                                            event.target.value,
                                        expectedValueText: "",
                                    })
                                )
                            }
                            className="w-full border rounded px-3 py-2 bg-white"
                        >

                            <option value="">
                                Select Field
                            </option>

                            {
                                fields.map(
                                    (field) => (

                                        <option
                                            key={field.id}
                                            value={
                                                field.field_key
                                            }
                                        >
                                            {field.label}
                                            {" "}
                                            ({field.field_key})
                                        </option>
                                    )
                                )
                            }

                        </select>

                    </div>


                    <div>

                        <label className="block text-sm font-medium mb-1">
                            Operator *
                        </label>

                        <select
                            value={
                                ruleForm.operator
                            }
                            onChange={(event) =>
                                setRuleForm(
                                    (current) => ({
                                        ...current,
                                        operator:
                                            event.target.value,
                                        expectedValueText: "",
                                    })
                                )
                            }
                            className="w-full border rounded px-3 py-2 bg-white"
                        >

                            {
                                OPERATORS.map(
                                    (operator) => (

                                        <option
                                            key={
                                                operator.value
                                            }
                                            value={
                                                operator.value
                                            }
                                        >
                                            {
                                                operator.label
                                            }
                                        </option>
                                    )
                                )
                            }

                        </select>

                    </div>

                </div>


                {/* EXPECTED VALUE */}

                <div className="mt-4">

                    <label className="block text-sm font-medium mb-1">
                        Expected Value *
                    </label>


                    {
                        selectedField?.field_type ===
                            "SELECT" &&
                        Array.isArray(
                            selectedField.options
                        ) &&
                        !isMultipleOperator
                            ? (

                                <select
                                    value={
                                        ruleForm
                                            .expectedValueText
                                    }
                                    onChange={(event) =>
                                        setRuleForm(
                                            (current) => ({
                                                ...current,
                                                expectedValueText:
                                                    event.target.value,
                                            })
                                        )
                                    }
                                    className="w-full border rounded px-3 py-2 bg-white"
                                >

                                    <option value="">
                                        Select Value
                                    </option>

                                    {
                                        selectedField.options.map(
                                            (option) => (

                                                <option
                                                    key={option}
                                                    value={option}
                                                >
                                                    {option}
                                                </option>
                                            )
                                        )
                                    }

                                </select>

                            )
                            : (

                                <input
                                    type="text"
                                    value={
                                        ruleForm
                                            .expectedValueText
                                    }
                                    onChange={(event) =>
                                        setRuleForm(
                                            (current) => ({
                                                ...current,
                                                expectedValueText:
                                                    event.target.value,
                                            })
                                        )
                                    }
                                    className="w-full border rounded px-3 py-2"
                                    placeholder={
                                        isMultipleOperator
                                            ? "A, B, C"
                                            : "Expected value"
                                    }
                                />
                            )
                    }


                    {
                        isMultipleOperator && (

                            <p className="text-xs text-gray-500 mt-1">
                                Enter multiple values separated
                                by commas.
                            </p>
                        )
                    }

                </div>


                <div className="mt-4">

                    <label className="flex items-center gap-2">

                        <input
                            type="checkbox"
                            checked={
                                ruleForm.is_active
                            }
                            onChange={(event) =>
                                setRuleForm(
                                    (current) => ({
                                        ...current,
                                        is_active:
                                            event.target.checked,
                                    })
                                )
                            }
                        />

                        <span className="text-sm">
                            Active Rule
                        </span>

                    </label>

                </div>


                <div className="flex justify-end gap-3 mt-5">

                    {
                        editingRule && (

                            <Button
                                type="button"
                                variant="secondary"
                                onClick={
                                    resetForm
                                }
                            >
                                Cancel Edit
                            </Button>
                        )
                    }


                    <Button
                        type="submit"
                        disabled={saving}
                    >
                        {
                            saving
                                ? "Saving..."
                                : editingRule
                                    ? "Update Rule"
                                    : "+ Add Rule"
                        }
                    </Button>

                </div>

            </form>


            {/* EXISTING RULES */}

            <div>

                <div className="flex items-center justify-between mb-3">

                    <h3 className="font-semibold text-lg">
                        Existing Rules
                    </h3>

                    <span className="text-sm text-gray-500">
                        {rules.length} rule(s)
                    </span>

                </div>


                {
                    loading ? (

                        <div className="p-6 text-center text-gray-500">
                            Loading eligibility rules...
                        </div>

                    ) : rules.length === 0 ? (

                        <div className="border border-dashed rounded p-6 text-center text-gray-500">
                            No eligibility rules configured.
                        </div>

                    ) : (

                        <div className="overflow-x-auto">

                            <table className="min-w-full border">

                                <thead className="bg-gray-100">

                                    <tr>

                                        <th className="px-4 py-3 text-left">
                                            Field
                                        </th>

                                        <th className="px-4 py-3 text-left">
                                            Operator
                                        </th>

                                        <th className="px-4 py-3 text-left">
                                            Expected Value
                                        </th>

                                        <th className="px-4 py-3 text-left">
                                            Status
                                        </th>

                                        <th className="px-4 py-3 text-left">
                                            Actions
                                        </th>

                                    </tr>

                                </thead>


                                <tbody>

                                    {
                                        rules.map(
                                            (rule) => (

                                                <tr
                                                    key={rule.id}
                                                    className="border-t"
                                                >

                                                    <td className="px-4 py-3">
                                                        {
                                                            getFieldLabel(
                                                                rule.field_key
                                                            )
                                                        }
                                                    </td>


                                                    <td className="px-4 py-3">
                                                        {
                                                            getOperatorLabel(
                                                                rule.operator
                                                            )
                                                        }
                                                    </td>


                                                    <td className="px-4 py-3">
                                                        {
                                                            formatExpectedValue(
                                                                rule.expected_value
                                                            )
                                                        }
                                                    </td>


                                                    <td className="px-4 py-3">

                                                        <span
                                                            className={
                                                                rule.is_active
                                                                    ? "px-2 py-1 rounded-full text-xs bg-green-100 text-green-700"
                                                                    : "px-2 py-1 rounded-full text-xs bg-gray-100 text-gray-600"
                                                            }
                                                        >
                                                            {
                                                                rule.is_active
                                                                    ? "Active"
                                                                    : "Inactive"
                                                            }
                                                        </span>

                                                    </td>


                                                    <td className="px-4 py-3">

                                                        <div className="flex flex-wrap gap-2">

                                                            <Button
                                                                variant="warning"
                                                                onClick={() =>
                                                                    startEditing(
                                                                        rule
                                                                    )
                                                                }
                                                            >
                                                                Edit
                                                            </Button>


                                                            <Button
                                                                variant="secondary"
                                                                onClick={() =>
                                                                    toggleRule(
                                                                        rule
                                                                    )
                                                                }
                                                            >
                                                                {
                                                                    rule.is_active
                                                                        ? "Disable"
                                                                        : "Enable"
                                                                }
                                                            </Button>


                                                            <Button
                                                                variant="danger"
                                                                onClick={() =>
                                                                    deleteRule(
                                                                        rule
                                                                    )
                                                                }
                                                            >
                                                                Delete
                                                            </Button>

                                                        </div>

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


            <div className="flex justify-end border-t pt-4">

                <Button
                    variant="secondary"
                    onClick={onClose}
                >
                    Close
                </Button>

            </div>

        </div>
    );
}