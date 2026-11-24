import { useEffect, useState } from "react";

import DashboardLayout from "../../components/layout/DashboardLayout";
import PageHeader from "../../components/layout/PageHeader";

import auditService from "../../services/auditService";


export default function AuditLogs() {

    const [logs, setLogs] = useState([]);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    const [search, setSearch] = useState("");
    const [moduleFilter, setModuleFilter] = useState("");
    const [actionFilter, setActionFilter] = useState("");
    const [ordering, setOrdering] = useState("-created_at");

    const [page, setPage] = useState(1);
    const [count, setCount] = useState(0);
    const [nextPage, setNextPage] = useState(null);
    const [previousPage, setPreviousPage] = useState(null);

    /*
     * ============================================================
     * LOAD AUDIT LOGS
     * ============================================================
     */

    const loadAuditLogs = async (pageNumber = page) => {

        try {

            setLoading(true);
            setError("");


            const params = {
                ordering,
                page: pageNumber,
            };


            if (search.trim()) {
                params.search = search.trim();
            }


            if (moduleFilter) {
                params.module = moduleFilter;
            }


            if (actionFilter) {
                params.action = actionFilter;
            }


            const data =
                await auditService.getAuditLogs(params);


            /*
             * Paginated DRF response
             */
            if (Array.isArray(data?.results)) {

                setLogs(data.results);

                setCount(data.count || 0);

                setNextPage(data.next);

                setPreviousPage(data.previous);

                return;

            }


            /*
             * Non-paginated response fallback
             */
            if (Array.isArray(data)) {

                setLogs(data);

                setCount(data.length);

                setNextPage(null);

                setPreviousPage(null);

                return;

            }


            setLogs([]);
            setCount(0);
            setNextPage(null);
            setPreviousPage(null);

        }

        catch (err) {

            console.error(
                "Failed to load audit logs:",
                err
            );

            setLogs([]);

            setCount(0);

            setNextPage(null);

            setPreviousPage(null);

            setError(
                "Unable to load audit logs."
            );

        }

        finally {

            setLoading(false);

        }

    };


    useEffect(() => {

        loadAuditLogs();

    }, [
        moduleFilter,
        actionFilter,
        ordering,
        page,
    ]);


    const handleSearch = (event) => {

        event.preventDefault();

        setPage(1);

        loadAuditLogs(1);

    };


    const handleClearFilters = () => {

        setSearch("");
        setModuleFilter("");
        setActionFilter("");
        setOrdering("-created_at");
        setPage(1);

    };

    /*
     * ============================================================
     * USER DISPLAY
     * ============================================================
     */

    const getUserDisplay = (user) => {

        if (!user) {

            return "System";

        }


        if (typeof user === "string") {

            return user;

        }


        if (typeof user === "number") {

            return `User #${user}`;

        }


        return (
            user.email ||
            user.username ||
            user.name ||
            user.id ||
            "User"
        );

    };


    /*
     * ============================================================
     * DATE FORMATTER
     * ============================================================
     */

    const formatDateTime = (value) => {

        if (!value) {

            return "—";

        }


        const date = new Date(value);


        if (Number.isNaN(date.getTime())) {

            return value;

        }


        return date.toLocaleString();

    };


    return (

        <DashboardLayout>


            <PageHeader
                title="Audit Logs"
                subtitle="Review important administrative and system activities"
            />


            {/* ================================================= */}
            {/* LOADING                                           */}
            {/* ================================================= */}

            {
                loading && (

                    <div className="bg-white shadow rounded p-6">

                        Loading audit logs...

                    </div>

                )
            }


            {/* ================================================= */}
            {/* ERROR                                             */}
            {/* ================================================= */}

            {
                !loading &&
                error && (

                    <div className="bg-red-50 border border-red-200 text-red-700 rounded p-4">

                        {error}

                    </div>

                )
            }
            <div className="mt-6 border rounded-lg p-4 bg-gray-50">

                <form
                    onSubmit={handleSearch}
                    className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4"
                >

                    {/* SEARCH */}

                    <div className="xl:col-span-2">

                        <label className="block text-sm font-medium mb-1">
                            Search Description
                        </label>

                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search audit activity..."
                            className="w-full border rounded px-3 py-2 bg-white"
                        />

                    </div>


                    {/* MODULE */}

                    <div>

                        <label className="block text-sm font-medium mb-1">
                            Module
                        </label>

                        <select
                            value={moduleFilter}
                            onChange={(e) => {
                                setModuleFilter(e.target.value);
                                setPage(1);
                            }}
                            className="w-full border rounded px-3 py-2 bg-white"
                        >

                            <option value="">All Modules</option>

                            <option value="Authentication">
                                Authentication
                            </option>

                            <option value="Organization">
                                Organization
                            </option>

                            <option value="Election">
                                Election
                            </option>

                            <option value="Position">
                                Position
                            </option>

                            <option value="Candidate">
                                Candidate
                            </option>

                            <option value="Voting">
                                Voting
                            </option>

                            <option value="Results">
                                Results
                            </option>

                            <option value="Blockchain">
                                Blockchain
                            </option>

                            <option value="VoterRegistration">
                                Voter Registration
                            </option>

                            <option value="Verification">
                                Verification
                            </option>

                            <option value="Eligibility">
                                Eligibility
                            </option>

                        </select>

                    </div>


                    {/* ACTION */}

                    <div>

                        <label className="block text-sm font-medium mb-1">
                            Action
                        </label>

                        <select
                            value={actionFilter}
                            onChange={(e) => {
                                setActionFilter(e.target.value);
                                setPage(1);
                            }}
                            className="w-full border rounded px-3 py-2 bg-white"
                        >

                            <option value="">All Actions</option>

                            <option value="CREATE">Create</option>

                            <option value="UPDATE">Update</option>

                            <option value="DELETE">Delete</option>

                            <option value="VIEW">View</option>

                            <option value="LOGIN">Login</option>

                            <option value="LOGOUT">Logout</option>

                            <option value="VOTE">Vote</option>

                            <option value="VERIFY">Verify</option>

                            <option value="PUBLISH_RESULTS">
                                Publish Results
                            </option>

                            <option value="CAST_VOTE">Cast Vote</option>
                            <option value="BLOCK_CREATED">Block Created</option>
                            <option value="BLOCKCHAIN_VERIFIED">Blockchain Verified</option>
                            <option value="BLOCKCHAIN_TAMPER_DETECTED">Tamper Detected</option>
                            <option value="DUPLICATE_VOTE_ATTEMPT">Duplicate Vote Attempt</option>
                            <option value="VOTE_REJECTED">Vote Rejected</option>
                            <option value="RESULTS_CALCULATED">Results Calculated</option>
                            <option value="RESULTS_PUBLISHED">Results Published</option>
                            <option value="AUDIT_REPORT_GENERATED">Audit Report Generated</option>
                            <option value="EXPORT">Export</option>

                        </select>

                    </div>


                    {/* ORDERING */}

                    <div>

                        <label className="block text-sm font-medium mb-1">
                            Sort
                        </label>

                        <select
                            value={ordering}
                            onChange={(e) => {
                                setOrdering(e.target.value);
                                setPage(1);
                            }}
                            className="w-full border rounded px-3 py-2 bg-white"
                        >

                            <option value="-created_at">
                                Newest First
                            </option>

                            <option value="created_at">
                                Oldest First
                            </option>

                        </select>

                    </div>


                    <div className="md:col-span-2 xl:col-span-5 flex gap-3">

                        <button
                            type="submit"
                            className="bg-blue-600 hover:bg-blue-700 text-white rounded px-5 py-2"
                        >
                            Search
                        </button>


                        <button
                            type="button"
                            onClick={handleClearFilters}
                            className="border rounded px-5 py-2 bg-white hover:bg-gray-100"
                        >
                            Clear Filters
                        </button>

                    </div>

                </form>

            </div>

            {/* ================================================= */}
            {/* AUDIT LOG TABLE                                   */}
            {/* ================================================= */}

            {
                !loading &&
                !error && (

                    <div className="bg-white shadow rounded p-6">


                        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">


                            <div>

                                <h2 className="text-xl font-semibold">

                                    System Activity

                                </h2>

                                <p className="text-sm text-gray-500 mt-1">

                                    Recorded administrative and system events.

                                </p>

                            </div>


                            <div className="text-sm text-gray-500">

                                {count} log
                                {count === 1 ? "" : "s"}

                            </div>


                        </div>


                        {
                            logs.length > 0 ? (

                                <div className="overflow-x-auto mt-6">


                                    <table className="min-w-full border-collapse">


                                        <thead>

                                            <tr className="border-b bg-gray-50 text-left">


                                                <th className="px-4 py-3 text-sm font-semibold">

                                                    User

                                                </th>


                                                <th className="px-4 py-3 text-sm font-semibold">

                                                    Action

                                                </th>


                                                <th className="px-4 py-3 text-sm font-semibold">

                                                    Module

                                                </th>


                                                <th className="px-4 py-3 text-sm font-semibold">

                                                    Description

                                                </th>


                                                <th className="px-4 py-3 text-sm font-semibold">

                                                    Object ID

                                                </th>


                                                <th className="px-4 py-3 text-sm font-semibold">

                                                    IP Address

                                                </th>


                                                <th className="px-4 py-3 text-sm font-semibold">

                                                    Date / Time

                                                </th>


                                            </tr>

                                        </thead>


                                        <tbody>


                                            {
                                                logs.map((log) => (

                                                    <tr
                                                        key={log.id}
                                                        className="border-b last:border-b-0"
                                                    >


                                                        <td className="px-4 py-3 text-sm">

                                                            {getUserDisplay(
                                                                log.user
                                                            )}

                                                        </td>


                                                        <td className="px-4 py-3">

                                                            <span className="inline-flex px-2 py-1 rounded-full bg-blue-100 text-blue-700 text-xs font-medium">

                                                                {log.action || "—"}

                                                            </span>

                                                        </td>


                                                        <td className="px-4 py-3 text-sm font-medium">

                                                            {log.module || "—"}

                                                        </td>


                                                        <td className="px-4 py-3 text-sm text-gray-600 min-w-72">

                                                            {log.description || "—"}

                                                        </td>


                                                        <td className="px-4 py-3 text-xs font-mono text-gray-600">

                                                            {log.object_id || "—"}

                                                        </td>


                                                        <td className="px-4 py-3 text-sm">

                                                            {log.ip_address || "—"}

                                                        </td>


                                                        <td className="px-4 py-3 text-sm whitespace-nowrap">

                                                            {formatDateTime(
                                                                log.created_at
                                                            )}

                                                        </td>


                                                    </tr>

                                                ))
                                            }


                                        </tbody>


                                    </table>


                                </div>

                            ) : (

                                <div className="border border-dashed rounded p-8 text-center text-gray-500 mt-6">

                                    No audit logs are available.

                                </div>

                            )
                        }


                    </div>

                )
            }

            {
                (previousPage || nextPage) && (

                    <div className="flex items-center justify-between mt-6 pt-4 border-t">

                        <div className="text-sm text-gray-500">

                            Page {page}

                        </div>


                        <div className="flex gap-2">

                            <button
                                type="button"
                                disabled={!previousPage || loading}
                                onClick={() => {
                                    if (previousPage) {
                                        setPage((current) =>
                                            Math.max(1, current - 1)
                                        );
                                    }
                                }}
                                className="border rounded px-4 py-2 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-50"
                            >
                                Previous
                            </button>


                            <button
                                type="button"
                                disabled={!nextPage || loading}
                                onClick={() => {
                                    if (nextPage) {
                                        setPage((current) =>
                                            current + 1
                                        );
                                    }
                                }}
                                className="border rounded px-4 py-2 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-50"
                            >
                                Next
                            </button>

                        </div>

                    </div>

                )
            }

        </DashboardLayout>

    );

}