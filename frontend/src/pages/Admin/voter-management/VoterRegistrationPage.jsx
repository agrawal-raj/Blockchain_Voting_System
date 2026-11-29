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


const VERIFICATION_STATUSES = [
    {
        value: "",
        label: "All Verification Statuses",
    },
    {
        value: "PENDING",
        label: "Pending",
    },
    {
        value: "AUTO_VERIFIED",
        label: "Auto Verified",
    },
    {
        value: "REVIEW_REQUIRED",
        label: "Review Required",
    },
    {
        value: "MANUAL_VERIFIED",
        label: "Manual Verified",
    },
    {
        value: "REJECTED",
        label: "Rejected",
    },
];


const REGISTRATION_STATUSES = [
    {
        value: "",
        label: "All Registration Statuses",
    },
    {
        value: "PENDING",
        label: "Pending",
    },
    {
        value: "VERIFIED",
        label: "Verified",
    },
    {
        value: "REJECTED",
        label: "Rejected",
    },
    {
        value: "CANCELLED",
        label: "Cancelled",
    },
];


export default function VoterRegistrationPage() {

    const [elections, setElections] =
        useState([]);

    const [
        selectedElection,
        setSelectedElection,
    ] = useState("");

    const [
        registrations,
        setRegistrations,
    ] = useState([]);

    const [loading, setLoading] =
        useState(false);

    const [search, setSearch] =
        useState("");

    const [
        verificationStatus,
        setVerificationStatus,
    ] = useState("");

    const [
        registrationStatus,
        setRegistrationStatus,
    ] = useState("");

    const [
        selectedRegistration,
        setSelectedRegistration,
    ] = useState(null);


    const loadElections = async () => {

        try {

            const data =
                await electionService
                    .getElectionOptions();

            const options =
                Array.isArray(data)
                    ? data
                    : [];

            setElections(options);

        }
        catch (error) {

            console.error(
                "Unable to load elections:",
                error
            );

            toast.error(
                "Unable to load elections."
            );
        }
    };


    const loadRegistrations =
        async () => {

            if (!selectedElection) {

                setRegistrations([]);

                return;
            }

            try {

                setLoading(true);

                const data =
                    await voterRegistrationService
                        .getRegistrations(
                            selectedElection,
                            {
                                verificationStatus,
                                registrationStatus,
                                search,
                            }
                        );

                setRegistrations(
                    Array.isArray(
                        data?.results
                    )
                        ? data.results
                        : []
                );

            }
            catch (error) {

                console.error(
                    "Unable to load voter registrations:",
                    error
                );

                setRegistrations([]);

                toast.error(
                    error.response?.data?.message ||
                    error.response?.data?.detail ||
                    "Unable to load voter registrations."
                );

            }
            finally {

                setLoading(false);
            }
        };


    useEffect(() => {

        loadElections();

    }, []);


    useEffect(() => {

        if (!selectedElection) {

            setRegistrations([]);

            return;
        }

        const timer =
            setTimeout(
                () => {
                    loadRegistrations();
                },
                300
            );

        return () =>
            clearTimeout(timer);

    }, [
        selectedElection,
        verificationStatus,
        registrationStatus,
        search,
    ]);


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


    const getApplicantName = (
        registration
    ) => {

        const responses =
            registration.responses || {};

        const firstName =
            responses.first_name || "";

        const lastName =
            responses.last_name || "";

        const combined =
            `${firstName} ${lastName}`
                .trim();

        if (combined) {
            return combined;
        }

        if (
            registration.voter?.full_name
        ) {
            return (
                registration.voter
                    .full_name
            );
        }

        if (
            registration.voter?.email
        ) {
            return (
                registration.voter
                    .email
            );
        }

        return "Unactivated Voter";
    };


    const getApplicantEmail = (
        registration
    ) => {

        return (
            registration.responses
                ?.email ||
            registration.voter
                ?.email ||
            "—"
        );
    };


    const columns = [

        {
            key: "applicant",
            label: "Applicant",

            render: (
                registration
            ) => (

                <div>

                    <p className="font-medium text-gray-900">
                        {
                            getApplicantName(
                                registration
                            )
                        }
                    </p>

                    <p className="text-xs text-gray-500">
                        {
                            getApplicantEmail(
                                registration
                            )
                        }
                    </p>

                </div>
            ),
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
                            .verification_status ||
                        "PENDING"
                    }
                />
            ),
        },

        {
            key: "account",
            label: "Account",

            render: (
                registration
            ) => (

                registration.voter
                    ? (
                        <span className="text-green-700 font-medium">
                            Activated
                        </span>
                    )
                    : (
                        <span className="text-gray-500">
                            Not Activated
                        </span>
                    )
            ),
        },

        {
            key: "submitted_at",
            label: "Submitted",

            render: (
                registration
            ) => (

                registration.submitted_at
                    ? new Date(
                        registration
                            .submitted_at
                    ).toLocaleString()
                    : "—"
            ),
        },
    ];


    const clearFilters = () => {

        setSearch("");
        setVerificationStatus("");
        setRegistrationStatus("");
    };


    return (

        <DashboardLayout>

            <PageHeader
                title="Voter Registrations"
                subtitle="View and inspect voter registration applications"
            />


            <Card>

                <div className="space-y-4">

                    <div>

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

                                setSelectedRegistration(
                                    null
                                );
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

                    </div>


                    {
                        selectedElection && (

                            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">

                                <input
                                    type="text"
                                    value={
                                        search
                                    }
                                    onChange={(
                                        event
                                    ) =>
                                        setSearch(
                                            event.target.value
                                        )
                                    }
                                    placeholder="Search applicant..."
                                    className="border rounded px-3 py-2"
                                />


                                <select
                                    value={
                                        registrationStatus
                                    }
                                    onChange={(
                                        event
                                    ) =>
                                        setRegistrationStatus(
                                            event.target.value
                                        )
                                    }
                                    className="border rounded px-3 py-2 bg-white"
                                >

                                    {
                                        REGISTRATION_STATUSES
                                            .map(
                                                (
                                                    item
                                                ) => (

                                                    <option
                                                        key={
                                                            item.value
                                                        }
                                                        value={
                                                            item.value
                                                        }
                                                    >
                                                        {
                                                            item.label
                                                        }
                                                    </option>
                                                )
                                            )
                                    }

                                </select>


                                <select
                                    value={
                                        verificationStatus
                                    }
                                    onChange={(
                                        event
                                    ) =>
                                        setVerificationStatus(
                                            event.target.value
                                        )
                                    }
                                    className="border rounded px-3 py-2 bg-white"
                                >

                                    {
                                        VERIFICATION_STATUSES
                                            .map(
                                                (
                                                    item
                                                ) => (

                                                    <option
                                                        key={
                                                            item.value
                                                        }
                                                        value={
                                                            item.value
                                                        }
                                                    >
                                                        {
                                                            item.label
                                                        }
                                                    </option>
                                                )
                                            )
                                    }

                                </select>


                                <Button
                                    variant="secondary"
                                    onClick={
                                        clearFilters
                                    }
                                >
                                    Clear Filters
                                </Button>

                            </div>
                        )
                    }

                </div>

            </Card>


            {
                !selectedElection
                    ? (

                        <Card>

                            <div className="py-12 text-center text-gray-500">

                                Select an election to
                                view voter registrations.

                            </div>

                        </Card>
                    )
                    : (

                        <Card>

                            <div className="flex items-center justify-between mb-5">

                                <div>

                                    <h2 className="font-semibold text-lg">
                                        {
                                            selectedElectionTitle
                                        }
                                    </h2>

                                    <p className="text-sm text-gray-500">
                                        {
                                            registrations.length
                                        } registration{
                                            registrations.length ===
                                                1
                                                ? ""
                                                : "s"
                                        }
                                    </p>

                                </div>


                                <Button
                                    variant="secondary"
                                    onClick={
                                        loadRegistrations
                                    }
                                >
                                    Refresh
                                </Button>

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

                                    <Button
                                        variant="secondary"
                                        onClick={() =>
                                            setSelectedRegistration(
                                                registration
                                            )
                                        }
                                    >
                                        View
                                    </Button>
                                )}
                            />

                        </Card>
                    )
            }


            <Modal
                open={
                    Boolean(
                        selectedRegistration
                    )
                }
                title="Voter Registration Details"
                onClose={() =>
                    setSelectedRegistration(
                        null
                    )
                }
            >

                {
                    selectedRegistration && (

                        <RegistrationDetails
                            registration={
                                selectedRegistration
                            }
                            electionTitle={
                                selectedElectionTitle
                            }
                        />
                    )
                }

            </Modal>

        </DashboardLayout>
    );
}


function RegistrationDetails({
    registration,
    electionTitle,
}) {

    const responses =
        registration.responses || {};

    return (

        <div className="space-y-6">

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                <Detail
                    label="Election"
                    value={
                        electionTitle
                    }
                />

                <Detail
                    label="Registration ID"
                    value={
                        registration.id
                    }
                />

                <div>

                    <p className="text-xs text-gray-500 mb-1">
                        Registration Status
                    </p>

                    <StatusBadge
                        status={
                            registration
                                .registration_status
                        }
                    />

                </div>


                <div>

                    <p className="text-xs text-gray-500 mb-1">
                        Verification Status
                    </p>

                    <StatusBadge
                        status={
                            registration
                                .verification_status ||
                            "PENDING"
                        }
                    />

                </div>


                <Detail
                    label="Verification Method"
                    value={
                        registration
                            .verification_method ||
                        "—"
                    }
                />

                <Detail
                    label="Matched Official Record"
                    value={
                        registration
                            .matched_record
                            ? "Yes"
                            : "No"
                    }
                />

                <Detail
                    label="Account Status"
                    value={
                        registration.voter
                            ? "Activated"
                            : "Not Activated"
                    }
                />

                <Detail
                    label="Submitted At"
                    value={
                        registration
                            .submitted_at
                            ? new Date(
                                registration
                                    .submitted_at
                            ).toLocaleString()
                            : "—"
                    }
                />


                {
                    registration
                        .verified_at && (

                        <Detail
                            label="Verified At"
                            value={
                                new Date(
                                    registration
                                        .verified_at
                                ).toLocaleString()
                            }
                        />
                    )
                }

            </div>


            {
                registration.voter && (

                    <div>

                        <h3 className="font-semibold mb-3">
                            Activated Voter Account
                        </h3>

                        <div className="border rounded-lg p-4 grid grid-cols-1 md:grid-cols-2 gap-4">

                            <Detail
                                label="Name"
                                value={
                                    registration
                                        .voter
                                        .full_name
                                }
                            />

                            <Detail
                                label="Email"
                                value={
                                    registration
                                        .voter
                                        .email
                                }
                            />

                        </div>

                    </div>
                )
            }


            <div>

                <h3 className="font-semibold mb-3">
                    Registration Responses
                </h3>


                {
                    Object.keys(
                        responses
                    ).length === 0
                        ? (

                            <p className="text-sm text-gray-500">
                                No registration responses found.
                            </p>
                        )
                        : (

                            <div className="border rounded-lg divide-y">

                                {
                                    Object.entries(
                                        responses
                                    ).map(
                                        ([
                                            key,
                                            value,
                                        ]) => (

                                            <div
                                                key={
                                                    key
                                                }
                                                className="grid grid-cols-1 md:grid-cols-3 gap-2 p-3"
                                            >

                                                <p className="text-sm font-medium text-gray-600">
                                                    {
                                                        formatFieldName(
                                                            key
                                                        )
                                                    }
                                                </p>

                                                <p className="md:col-span-2 text-sm break-words">
                                                    {
                                                        displayValue(
                                                            value
                                                        )
                                                    }
                                                </p>

                                            </div>
                                        )
                                    )
                                }

                            </div>
                        )
                }

            </div>


            {
                registration.notes && (

                    <div>

                        <h3 className="font-semibold mb-2">
                            Verification Notes
                        </h3>

                        <div className="border rounded-lg bg-gray-50 p-3 text-sm whitespace-pre-wrap">
                            {
                                registration.notes
                            }
                        </div>

                    </div>
                )
            }

        </div>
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
                        : String(value)
                }
            </p>

        </div>
    );
}


function formatFieldName(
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


function displayValue(
    value
) {

    if (
        value === null ||
        value === undefined ||
        value === ""
    ) {
        return "—";
    }

    if (
        Array.isArray(value)
    ) {
        return value.join(", ");
    }

    if (
        typeof value ===
        "object"
    ) {
        return JSON.stringify(
            value
        );
    }

    return String(value);
}