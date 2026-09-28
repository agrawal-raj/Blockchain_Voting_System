import {
    useCallback,
    useEffect,
    useMemo,
    useState,
} from "react";

import electionService from "../../../services/electionService";
import eligibilityService from "../../../services/eligibilityService";
import DashboardLayout from "../../../components/layout/DashboardLayout";
import PageHeader from "../../../components/layout/PageHeader";


const STATUS_STYLES = {

    ELIGIBLE:
        "bg-green-100 text-green-700",

    INELIGIBLE:
        "bg-red-100 text-red-700",

};


function getErrorMessage(error) {

    const data = error?.response?.data;

    if (typeof data?.message === "string") {
        return data.message;
    }

    if (typeof data?.detail === "string") {
        return data.detail;
    }

    if (typeof data === "string") {
        return data;
    }

    return (
        error?.message
        || "Something went wrong."
    );
}


function formatDate(value) {

    if (!value) {
        return "—";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return value;
    }

    return date.toLocaleString();
}


export default function EligibilityCenterPage() {

    const [elections, setElections] = useState([]);

    const [selectedElectionId, setSelectedElectionId] =
        useState("");

    const [summary, setSummary] = useState(null);

    const [results, setResults] = useState([]);

    const [statusFilter, setStatusFilter] =
        useState("ALL");

    const [search, setSearch] = useState("");

    const [loadingElections, setLoadingElections] =
        useState(true);

    const [loadingData, setLoadingData] =
        useState(false);

    const [evaluating, setEvaluating] =
        useState(false);

    const [error, setError] = useState("");

    const [success, setSuccess] = useState("");


    const selectedElection = useMemo(

        () => elections.find(
            (election) =>
                String(election.id)
                === String(selectedElectionId)
        ),

        [
            elections,
            selectedElectionId,
        ],
    );


    const filteredResults = useMemo(() => {

        let filtered = [...results];

        if (statusFilter !== "ALL") {

            filtered = filtered.filter(
                (item) =>
                    item.status === statusFilter
            );
        }

        const normalizedSearch =
            search.trim().toLowerCase();

        if (normalizedSearch) {

            filtered = filtered.filter(
                (item) => {

                    const email =
                        item.voter_email
                        ?.toLowerCase()
                        || "";

                    const reason =
                        item.reason
                        ?.toLowerCase()
                        || "";

                    return (
                        email.includes(
                            normalizedSearch
                        )
                        ||
                        reason.includes(
                            normalizedSearch
                        )
                    );
                }
            );
        }

        return filtered;

    }, [
        results,
        statusFilter,
        search,
    ]);


    const loadElections = useCallback(
        async () => {

            setLoadingElections(true);
            setError("");

            try {

                const data =
                    await electionService
                        .getElections();

                const electionList =
                    Array.isArray(data)
                        ? data
                        : (
                            data?.results
                            || []
                        );

                setElections(
                    electionList
                );

            } catch (err) {

                setError(
                    getErrorMessage(err)
                );

            } finally {

                setLoadingElections(false);
            }
        },
        [],
    );


    const loadEligibilityData = useCallback(
        async (electionId) => {

            if (!electionId) {

                setSummary(null);
                setResults([]);

                return;
            }

            setLoadingData(true);
            setError("");

            try {

                const [
                    summaryData,
                    resultsData,
                ] = await Promise.all([
                    eligibilityService
                        .getSummary(
                            electionId
                        ),

                    eligibilityService
                        .getResults(
                            electionId
                        ),
                ]);

                setSummary(
                    summaryData
                );

                setResults(
                    Array.isArray(
                        resultsData
                    )
                        ? resultsData
                        : (
                            resultsData
                                ?.results
                            || []
                        )
                );

            } catch (err) {

                setSummary(null);
                setResults([]);

                setError(
                    getErrorMessage(err)
                );

            } finally {

                setLoadingData(false);
            }
        },
        [],
    );


    useEffect(() => {

        loadElections();

    }, [loadElections]);


    useEffect(() => {

        setStatusFilter("ALL");
        setSearch("");
        setSuccess("");

        loadEligibilityData(
            selectedElectionId
        );

    }, [
        selectedElectionId,
        loadEligibilityData,
    ]);


    const handleEvaluateElection =
        async () => {

            if (!selectedElectionId) {

                setError(
                    "Please select an election first."
                );

                return;
            }

            const confirmed =
                window.confirm(
                    "Evaluate eligibility for all verified and activated voters in this election?"
                );

            if (!confirmed) {
                return;
            }

            setEvaluating(true);
            setError("");
            setSuccess("");

            try {

                const result =
                    await eligibilityService
                        .evaluateElection(
                            selectedElectionId
                        );

                const errorCount =
                    Array.isArray(
                        result?.errors
                    )
                        ? result.errors.length
                        : 0;

                setSuccess(
                    `Eligibility evaluation completed. `
                    + `Processed: ${result?.processed ?? 0}, `
                    + `Eligible: ${result?.eligible ?? 0}, `
                    + `Ineligible: ${result?.ineligible ?? 0}, `
                    + `Errors: ${errorCount}.`
                );

                await loadEligibilityData(
                    selectedElectionId
                );

            } catch (err) {

                setError(
                    getErrorMessage(err)
                );

            } finally {

                setEvaluating(false);
            }
        };


    return (
        <DashboardLayout>

        <div className="space-y-6">

            <div
                className="
                    flex flex-col gap-4
                    lg:flex-row
                    lg:items-center
                    lg:justify-between
                "
            >
                <div className="flex-1">

                    <PageHeader
                        title="Eligibility Center"
                        subtitle="Evaluate verified voters and review election eligibility results"
                    />

                </div>


                <button
                    type="button"
                    onClick={
                        handleEvaluateElection
                    }
                    disabled={
                        !selectedElectionId
                        || evaluating
                        || loadingData
                    }
                    className="
                        rounded-lg
                        bg-blue-600
                        px-5
                        py-2.5
                        font-medium
                        text-white
                        transition
                        hover:bg-blue-700
                        disabled:cursor-not-allowed
                        disabled:opacity-50
                    "
                >
                    {
                        evaluating
                            ? "Evaluating..."
                            : "Evaluate Election"
                    }
                </button>

            </div>


            {
                error && (

                    <div
                        className="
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
                )
            }


            {
                success && (

                    <div
                        className="
                            rounded-lg
                            border
                            border-green-200
                            bg-green-50
                            px-4
                            py-3
                            text-sm
                            text-green-700
                        "
                    >
                        {success}
                    </div>
                )
            }


            <div
                className="
                    rounded-xl
                    border
                    bg-white
                    p-5
                    shadow-sm
                "
            >

                <label
                    className="
                        mb-2
                        block
                        text-sm
                        font-medium
                        text-slate-700
                    "
                >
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
                    disabled={
                        loadingElections
                    }
                    className="
                        w-full
                        rounded-lg
                        border
                        border-slate-300
                        px-3
                        py-2.5
                        outline-none
                        focus:border-blue-500
                        lg:max-w-xl
                    "
                >

                    <option value="">
                        {
                            loadingElections
                                ? "Loading elections..."
                                : "Select election"
                        }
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
                                    {
                                        election.status
                                            ? ` (${election.status})`
                                            : ""
                                    }
                                </option>
                            )
                        )
                    }

                </select>

                {
                    selectedElection && (

                        <div
                            className="
                                mt-3
                                text-sm
                                text-slate-500
                            "
                        >
                            Status:{" "}
                            <span
                                className="
                                    font-medium
                                    text-slate-700
                                "
                            >
                                {
                                    selectedElection
                                        .status
                                    || "—"
                                }
                            </span>
                        </div>
                    )
                }

            </div>


            {
                selectedElectionId && (

                    <>
                        <div
                            className="
                                grid
                                grid-cols-1
                                gap-4
                                sm:grid-cols-2
                                xl:grid-cols-5
                            "
                        >

                            <SummaryCard
                                title="Verified & Activated"
                                value={
                                    summary
                                        ?.verified_activated
                                }
                                loading={
                                    loadingData
                                }
                            />

                            <SummaryCard
                                title="Evaluated"
                                value={
                                    summary
                                        ?.evaluated
                                }
                                loading={
                                    loadingData
                                }
                            />

                            <SummaryCard
                                title="Eligible"
                                value={
                                    summary
                                        ?.eligible
                                }
                                loading={
                                    loadingData
                                }
                            />

                            <SummaryCard
                                title="Ineligible"
                                value={
                                    summary
                                        ?.ineligible
                                }
                                loading={
                                    loadingData
                                }
                            />

                            <SummaryCard
                                title="Not Evaluated"
                                value={
                                    summary
                                        ?.not_evaluated
                                }
                                loading={
                                    loadingData
                                }
                            />

                        </div>


                        <div
                            className="
                                rounded-xl
                                border
                                bg-white
                                shadow-sm
                            "
                        >

                            <div
                                className="
                                    flex
                                    flex-col
                                    gap-3
                                    border-b
                                    p-5
                                    lg:flex-row
                                    lg:items-center
                                    lg:justify-between
                                "
                            >

                                <div>

                                    <h2
                                        className="
                                            text-lg
                                            font-semibold
                                            text-slate-800
                                        "
                                    >
                                        Eligibility Results
                                    </h2>

                                    <p
                                        className="
                                            mt-1
                                            text-sm
                                            text-slate-500
                                        "
                                    >
                                        {
                                            filteredResults
                                                .length
                                        }{" "}
                                        record(s)
                                    </p>

                                </div>


                                <div
                                    className="
                                        flex
                                        flex-col
                                        gap-2
                                        sm:flex-row
                                    "
                                >

                                    <input
                                        type="text"
                                        value={search}
                                        onChange={
                                            (event) =>
                                                setSearch(
                                                    event
                                                        .target
                                                        .value
                                                )
                                        }
                                        placeholder="Search email or reason"
                                        className="
                                            rounded-lg
                                            border
                                            border-slate-300
                                            px-3
                                            py-2
                                            text-sm
                                            outline-none
                                            focus:border-blue-500
                                        "
                                    />


                                    <select
                                        value={
                                            statusFilter
                                        }
                                        onChange={
                                            (event) =>
                                                setStatusFilter(
                                                    event
                                                        .target
                                                        .value
                                                )
                                        }
                                        className="
                                            rounded-lg
                                            border
                                            border-slate-300
                                            px-3
                                            py-2
                                            text-sm
                                            outline-none
                                            focus:border-blue-500
                                        "
                                    >

                                        <option value="ALL">
                                            All Statuses
                                        </option>

                                        <option value="ELIGIBLE">
                                            Eligible
                                        </option>

                                        <option value="INELIGIBLE">
                                            Ineligible
                                        </option>

                                    </select>

                                </div>

                            </div>


                            <div className="overflow-x-auto">

                                <table
                                    className="
                                        min-w-full
                                        divide-y
                                        divide-slate-200
                                    "
                                >

                                    <thead className="bg-slate-50">

                                        <tr>

                                            <TableHeading>
                                                #
                                            </TableHeading>

                                            <TableHeading>
                                                Voter Email
                                            </TableHeading>

                                            <TableHeading>
                                                Status
                                            </TableHeading>

                                            <TableHeading>
                                                Reason
                                            </TableHeading>

                                            <TableHeading>
                                                Evaluated At
                                            </TableHeading>

                                        </tr>

                                    </thead>


                                    <tbody
                                        className="
                                            divide-y
                                            divide-slate-100
                                            bg-white
                                        "
                                    >

                                        {
                                            loadingData ? (

                                                <tr>

                                                    <td
                                                        colSpan="5"
                                                        className="
                                                            px-5
                                                            py-10
                                                            text-center
                                                            text-slate-500
                                                        "
                                                    >
                                                        Loading eligibility
                                                        results...
                                                    </td>

                                                </tr>

                                            ) : (
                                                filteredResults
                                                    .length === 0
                                            ) ? (

                                                <tr>

                                                    <td
                                                        colSpan="5"
                                                        className="
                                                            px-5
                                                            py-10
                                                            text-center
                                                            text-slate-500
                                                        "
                                                    >
                                                        No eligibility
                                                        results found.
                                                    </td>

                                                </tr>

                                            ) : (

                                                filteredResults.map(
                                                    (
                                                        item,
                                                        index
                                                    ) => (

                                                        <tr
                                                            key={
                                                                item.id
                                                            }
                                                            className="
                                                                hover:bg-slate-50
                                                            "
                                                        >

                                                            <TableCell>
                                                                {
                                                                    index
                                                                    + 1
                                                                }
                                                            </TableCell>

                                                            <TableCell>
                                                                <span
                                                                    className="
                                                                        font-medium
                                                                        text-slate-800
                                                                    "
                                                                >
                                                                    {
                                                                        item
                                                                            .voter_email
                                                                        || "—"
                                                                    }
                                                                </span>
                                                            </TableCell>

                                                            <TableCell>

                                                                <span
                                                                    className={`
                                                                        inline-flex
                                                                        rounded-full
                                                                        px-2.5
                                                                        py-1
                                                                        text-xs
                                                                        font-semibold
                                                                        ${
                                                                            STATUS_STYLES[
                                                                                item.status
                                                                            ]
                                                                            ||
                                                                            "bg-slate-100 text-slate-700"
                                                                        }
                                                                    `}
                                                                >
                                                                    {
                                                                        item.status
                                                                    }
                                                                </span>

                                                            </TableCell>

                                                            <TableCell>

                                                                <div
                                                                    className="
                                                                        max-w-xl
                                                                        whitespace-normal
                                                                        text-slate-600
                                                                    "
                                                                >
                                                                    {
                                                                        item.reason
                                                                        || "—"
                                                                    }
                                                                </div>

                                                            </TableCell>

                                                            <TableCell>
                                                                {
                                                                    formatDate(
                                                                        item
                                                                            .evaluated_at
                                                                    )
                                                                }
                                                            </TableCell>

                                                        </tr>
                                                    )
                                                )
                                            )
                                        }

                                    </tbody>

                                </table>

                            </div>

                        </div>
                    </>
                )
            }


            {
                !selectedElectionId
                && !loadingElections
                && (

                    <div
                        className="
                            rounded-xl
                            border
                            border-dashed
                            bg-white
                            p-10
                            text-center
                            text-slate-500
                        "
                    >
                        Select an election to view
                        eligibility information.
                    </div>
                )
            }

        </div>

        </DashboardLayout>
    );
}


function SummaryCard({
    title,
    value,
    loading,
}) {

    return (

        <div
            className="
                rounded-xl
                border
                bg-white
                p-5
                shadow-sm
            "
        >

            <p
                className="
                    text-sm
                    font-medium
                    text-slate-500
                "
            >
                {title}
            </p>

            <p
                className="
                    mt-2
                    text-3xl
                    font-bold
                    text-slate-800
                "
            >
                {
                    loading
                        ? "..."
                        : value ?? 0
                }
            </p>

        </div>
    );
}


function TableHeading({
    children,
}) {

    return (

        <th
            className="
                px-5
                py-3
                text-left
                text-xs
                font-semibold
                uppercase
                tracking-wide
                text-slate-500
            "
        >
            {children}
        </th>
    );
}


function TableCell({
    children,
}) {

    return (

        <td
            className="
                px-5
                py-4
                text-sm
                text-slate-600
            "
        >
            {children}
        </td>
    );
}