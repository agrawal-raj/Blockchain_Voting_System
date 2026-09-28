import {
    useEffect,
    useState,
} from "react";

import Button from "../../../components/common/Button";


const FIELD_TYPES = [
    {
        value: "TEXT",
        label: "Text",
    },
    {
        value: "NUMBER",
        label: "Number",
    },
    {
        value: "EMAIL",
        label: "Email",
    },
    {
        value: "PHONE",
        label: "Phone",
    },
    {
        value: "DATE",
        label: "Date",
    },
    {
        value: "SELECT",
        label: "Select",
    },
    {
        value: "BOOLEAN",
        label: "Boolean",
    },
];


const createEmptyField = (index = 0) => ({
    field_key: "",
    label: "",
    field_type: "TEXT",
    is_required: false,
    is_identifier: false,
    display_order: index,
    options: [],
    optionsText: "",
});


const toDateTimeLocal = (value) => {

    if (!value) {
        return "";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "";
    }

    const pad = (number) =>
        String(number).padStart(2, "0");

    return (
        `${date.getFullYear()}-` +
        `${pad(date.getMonth() + 1)}-` +
        `${pad(date.getDate())}T` +
        `${pad(date.getHours())}:` +
        `${pad(date.getMinutes())}`
    );
};


export default function RegistrationFormEditor({
    elections = [],
    initialData = null,
    saving = false,
    onSubmit,
    onCancel,
}) {

    const [form, setForm] = useState({
        election: "",
        title: "",
        description: "",
        registration_open: "",
        registration_close: "",
        fields: [],
    });


    useEffect(() => {

        if (!initialData) {

            setForm({
                election: "",
                title: "",
                description: "",
                registration_open: "",
                registration_close: "",
                fields: [],
            });

            return;
        }


        setForm({
            election:
                initialData.election || "",

            title:
                initialData.title || "",

            description:
                initialData.description || "",

            registration_open:
                toDateTimeLocal(
                    initialData.registration_open
                ),

            registration_close:
                toDateTimeLocal(
                    initialData.registration_close
                ),

            fields:
                Array.isArray(initialData.fields)
                    ? initialData.fields.map(
                        (field, index) => ({
                            field_key:
                                field.field_key || "",

                            label:
                                field.label || "",

                            field_type:
                                field.field_type || "TEXT",

                            is_required:
                                Boolean(
                                    field.is_required
                                ),

                            is_identifier:
                                Boolean(
                                    field.is_identifier
                                ),
                            is_verification_field:
                                Boolean(
                                    field.is_verification_field
                                ),

                            display_order:
                                field.display_order ??
                                index,

                            options:
                                Array.isArray(field.options)
                                    ? field.options
                                    : [],

                            optionsText:
                                Array.isArray(field.options)
                                    ? field.options.join(", ")
                                    : "",
                        })
                    )
                    : [],
        });

    }, [initialData]);


    const updateMainField = (
        name,
        value
    ) => {

        setForm((current) => ({
            ...current,
            [name]: value,
        }));
    };


    const addField = () => {

        setForm((current) => ({
            ...current,

            fields: [
                ...current.fields,

                createEmptyField(
                    current.fields.length
                ),
            ],
        }));
    };


    const removeField = (index) => {

        setForm((current) => ({

            ...current,

            fields: current.fields
                .filter(
                    (_, fieldIndex) =>
                        fieldIndex !== index
                )
                .map(
                    (field, fieldIndex) => ({
                        ...field,
                        display_order: fieldIndex,
                    })
                ),
        }));
    };


    const updateDynamicField = (
        index,
        name,
        value
    ) => {

        setForm((current) => ({

            ...current,

            fields: current.fields.map(
                (field, fieldIndex) => {

                    if (fieldIndex !== index) {
                        return field;
                    }

                    const updated = {
                        ...field,
                        [name]: value,
                    };

                    if (
                        name === "field_type" &&
                        value !== "SELECT"
                    ) {
                        updated.options = [];
                    }

                    return updated;
                }
            ),
        }));
    };



    const handleSubmit = (event) => {

        event.preventDefault();


        if (!form.election) {

            window.alert(
                "Please select an election."
            );

            return;
        }


        if (!form.title.trim()) {

            window.alert(
                "Registration form title is required."
            );

            return;
        }


        const invalidField =
            form.fields.find(
                (field) =>
                    !field.field_key.trim() ||
                    !field.label.trim()
            );


        if (invalidField) {

            window.alert(
                "Every dynamic field must have " +
                "a field key and label."
            );

            return;
        }


        const fieldKeys =
            form.fields.map(
                (field) =>
                    field.field_key
                        .trim()
                        .toLowerCase()
            );


        if (
            new Set(fieldKeys).size !==
            fieldKeys.length
        ) {

            window.alert(
                "Dynamic field keys must be unique."
            );

            return;
        }


        const invalidSelect =
            form.fields.find(
                (field) =>
                    field.field_type === "SELECT" &&
                    !field.optionsText
                        ?.split(",")
                        .map((option) =>
                            option.trim()
                        )
                        .filter(Boolean)
                        .length
            );


        if (invalidSelect) {

            window.alert(
                `SELECT field "${invalidSelect.label}" ` +
                "must contain at least one option."
            );

            return;
        }


        const payload = {

            election: form.election,

            title:
                form.title.trim(),

            description:
                form.description.trim(),

            registration_open:
                form.registration_open
                    ? new Date(
                        form.registration_open
                    ).toISOString()
                    : null,

            registration_close:
                form.registration_close
                    ? new Date(
                        form.registration_close
                    ).toISOString()
                    : null,

            fields:
                form.fields.map(
                    (field, index) => ({

                        field_key:
                            field.field_key
                                .trim(),

                        label:
                            field.label
                                .trim(),

                        field_type:
                            field.field_type,

                        is_required:
                            field.is_required,

                        is_identifier:
                            field.is_identifier,

                        display_order:
                            index,

                        options:
                            field.field_type === "SELECT"
                                ? field.optionsText
                                    .split(",")
                                    .map((option) =>
                                        option.trim()
                                    )
                                    .filter(Boolean)
                                : [],
                    })
                ),
        };


        onSubmit(payload);
    };


    const isEditing =
        Boolean(initialData);


    return (

        <form
            onSubmit={handleSubmit}
            className="space-y-6"
        >

            {/* =========================================
                BASIC INFORMATION
            ========================================= */}

            <div>

                <h3 className="text-lg font-semibold mb-4">
                    Registration Form Details
                </h3>


                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                    <div>

                        <label className="block text-sm font-medium mb-1">
                            Election *
                        </label>

                        <select
                            value={form.election}
                            disabled={isEditing}
                            onChange={(event) =>
                                updateMainField(
                                    "election",
                                    event.target.value
                                )
                            }
                            className="w-full border rounded px-3 py-2 disabled:bg-gray-100"
                        >

                            <option value="">
                                Select Election
                            </option>

                            {
                                elections.map(
                                    (election) => (

                                        <option
                                            key={election.id}
                                            value={election.id}
                                        >
                                            {election.title}
                                        </option>
                                    )
                                )
                            }

                        </select>

                    </div>


                    <div>

                        <label className="block text-sm font-medium mb-1">
                            Form Title *
                        </label>

                        <input
                            type="text"
                            value={form.title}
                            onChange={(event) =>
                                updateMainField(
                                    "title",
                                    event.target.value
                                )
                            }
                            className="w-full border rounded px-3 py-2"
                            placeholder="Example: Student Voter Registration"
                        />

                    </div>


                    <div>

                        <label className="block text-sm font-medium mb-1">
                            Registration Opens
                        </label>

                        <input
                            type="datetime-local"
                            value={
                                form.registration_open
                            }
                            onChange={(event) =>
                                updateMainField(
                                    "registration_open",
                                    event.target.value
                                )
                            }
                            className="w-full border rounded px-3 py-2"
                        />

                    </div>


                    <div>

                        <label className="block text-sm font-medium mb-1">
                            Registration Closes
                        </label>

                        <input
                            type="datetime-local"
                            value={
                                form.registration_close
                            }
                            onChange={(event) =>
                                updateMainField(
                                    "registration_close",
                                    event.target.value
                                )
                            }
                            className="w-full border rounded px-3 py-2"
                        />

                    </div>

                </div>


                <div className="mt-4">

                    <label className="block text-sm font-medium mb-1">
                        Description
                    </label>

                    <textarea
                        rows="3"
                        value={form.description}
                        onChange={(event) =>
                            updateMainField(
                                "description",
                                event.target.value
                            )
                        }
                        className="w-full border rounded px-3 py-2"
                        placeholder="Instructions shown for this registration form..."
                    />

                </div>

            </div>


            {/* =========================================
                DYNAMIC FIELDS
            ========================================= */}

            <div className="border-t pt-6">

                <div className="flex items-center justify-between mb-4">

                    <div>

                        <h3 className="text-lg font-semibold">
                            Dynamic Registration Fields
                        </h3>

                        <p className="text-sm text-gray-500 mt-1">
                            At least one identifier field is
                            required before publishing.
                        </p>

                    </div>


                    <Button
                        type="button"
                        onClick={addField}
                    >
                        + Add Field
                    </Button>

                </div>


                {
                    form.fields.length === 0 && (

                        <div className="border border-dashed rounded p-6 text-center text-gray-500">

                            No dynamic fields added yet.

                        </div>
                    )
                }


                <div className="space-y-4">

                    {
                        form.fields.map(
                            (field, index) => (

                                <div
                                    key={index}
                                    className="border rounded-lg p-4 bg-gray-50"
                                >

                                    <div className="flex justify-between items-center mb-4">

                                        <h4 className="font-medium">
                                            Field {index + 1}
                                        </h4>


                                        <button
                                            type="button"
                                            onClick={() =>
                                                removeField(
                                                    index
                                                )
                                            }
                                            className="text-red-600 hover:text-red-800 text-sm"
                                        >
                                            Remove
                                        </button>

                                    </div>


                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

                                        <div>

                                            <label className="block text-sm font-medium mb-1">
                                                Field Key *
                                            </label>

                                            <input
                                                type="text"
                                                value={
                                                    field.field_key
                                                }
                                                onChange={(event) =>
                                                    updateDynamicField(
                                                        index,
                                                        "field_key",
                                                        event.target.value
                                                    )
                                                }
                                                className="w-full border rounded px-3 py-2 bg-white"
                                                placeholder="roll_number"
                                            />

                                        </div>


                                        <div>

                                            <label className="block text-sm font-medium mb-1">
                                                Label *
                                            </label>

                                            <input
                                                type="text"
                                                value={
                                                    field.label
                                                }
                                                onChange={(event) =>
                                                    updateDynamicField(
                                                        index,
                                                        "label",
                                                        event.target.value
                                                    )
                                                }
                                                className="w-full border rounded px-3 py-2 bg-white"
                                                placeholder="Roll Number"
                                            />

                                        </div>


                                        <div>

                                            <label className="block text-sm font-medium mb-1">
                                                Type
                                            </label>

                                            <select
                                                value={
                                                    field.field_type
                                                }
                                                onChange={(event) =>
                                                    updateDynamicField(
                                                        index,
                                                        "field_type",
                                                        event.target.value
                                                    )
                                                }
                                                className="w-full border rounded px-3 py-2 bg-white"
                                            >

                                                {
                                                    FIELD_TYPES.map(
                                                        (type) => (

                                                            <option
                                                                key={
                                                                    type.value
                                                                }
                                                                value={
                                                                    type.value
                                                                }
                                                            >
                                                                {
                                                                    type.label
                                                                }
                                                            </option>
                                                        )
                                                    )
                                                }

                                            </select>

                                        </div>

                                    </div>


                                    {
                                        field.field_type ===
                                        "SELECT" && (

                                            <div className="mt-4">

                                                <label className="block text-sm font-medium mb-1">
                                                    Select Options *
                                                </label>

                                                <input
                                                    type="text"
                                                    value={field.optionsText}
                                                    onChange={(event) =>
                                                        updateDynamicField(
                                                            index,
                                                            "optionsText",
                                                            event.target.value
                                                        )
                                                    }
                                                    className="w-full border rounded px-3 py-2 bg-white"
                                                    placeholder="Class 8, Class 9, Science Group"
                                                />

                                                <p className="text-xs text-gray-500 mt-1">
                                                    Separate options
                                                    using commas.
                                                </p>

                                            </div>
                                        )
                                    }


                                    <div className="flex flex-wrap gap-6 mt-4">

                                        <label className="flex items-center gap-2">

                                            <input
                                                type="checkbox"
                                                checked={
                                                    field.is_required
                                                }
                                                onChange={(event) =>
                                                    updateDynamicField(
                                                        index,
                                                        "is_required",
                                                        event.target.checked
                                                    )
                                                }
                                            />

                                            <span className="text-sm">
                                                Required
                                            </span>

                                        </label>


                                        <label className="flex items-center gap-2">

                                            <input
                                                type="checkbox"
                                                checked={
                                                    field.is_identifier
                                                }
                                                onChange={(event) =>
                                                    updateDynamicField(
                                                        index,
                                                        "is_identifier",
                                                        event.target.checked
                                                    )
                                                }
                                            />

                                            <span className="text-sm">
                                                Identifier Field
                                            </span>

                                        </label>

                                        <label className="flex items-center gap-2">
                                            <input
                                                type="checkbox"
                                                checked={
                                                    Boolean(
                                                        field.is_verification_field
                                                    )
                                                }
                                                onChange={(event) =>
                                                    updateDynamicField(
                                                        index,
                                                        "is_verification_field",
                                                        event.target.checked
                                                    )
                                                }
                                            />

                                            <span className="text-sm text-slate-700">
                                                Verification Field
                                            </span>
                                        </label>

                                    </div>

                                </div>
                            )
                        )
                    }

                </div>

            </div>


            <div className="flex justify-end gap-3 border-t pt-5">

                <Button
                    type="button"
                    variant="secondary"
                    onClick={onCancel}
                    disabled={saving}
                >
                    Cancel
                </Button>


                <Button
                    type="submit"
                    disabled={saving}
                >
                    {
                        saving
                            ? "Saving..."
                            : isEditing
                                ? "Update Form"
                                : "Create Form"
                    }
                </Button>

            </div>

        </form>
    );
}