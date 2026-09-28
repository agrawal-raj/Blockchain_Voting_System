import { useEffect, useState } from "react";

import DashboardLayout
    from "../../../components/layout/DashboardLayout";

import PageHeader
    from "../../../components/layout/PageHeader";

import LoadingSpinner
    from "../../../components/common/LoadingSpinner";

import voterStatusService
    from "../../../services/voterStatusService";


const VoterStatusPage = () => {

    const [statuses, setStatuses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");


    useEffect(() => {
        loadStatus();
    }, []);


    const loadStatus = async () => {

        try {

            setLoading(true);
            setError("");

            const data =
                await voterStatusService.getMyStatus();

            setStatuses(
                Array.isArray(data)
                    ? data
                    : data?.results || []
            );

        } catch (err) {

            console.error(
                "Failed to load voter status:",
                err
            );

            setError(
                err?.response?.data?.message ||
                err?.response?.data?.detail ||
                "Unable to load your voter status."
            );

        } finally {

            setLoading(false);
        }
    };


    const getStatusStyle = (status) => {

        switch (status) {

            case "VERIFIED":
            case "AUTO_VERIFIED":
            case "MANUAL_VERIFIED":
            case "ELIGIBLE":
                return (
                    "bg-green-100 text-green-700 " +
                    "border-green-200"
                );

            case "PENDING":
            case "REVIEW_REQUIRED":
                return (
                    "bg-yellow-100 text-yellow-700 " +
                    "border-yellow-200"
                );

            case "REJECTED":
            case "INELIGIBLE":
                return (
                    "bg-red-100 text-red-700 " +
                    "border-red-200"
                );

            case "CANCELLED":
                return (
                    "bg-gray-100 text-gray-700 " +
                    "border-gray-200"
                );

            default:
                return (
                    "bg-gray-100 text-gray-600 " +
                    "border-gray-200"
                );
        }
    };


    const StatusBadge = ({ status, fallback }) => {

        const value = status || fallback;

        return (
            <span
                className={`
                    inline-flex
                    px-3
                    py-1
                    rounded-full
                    text-xs
                    font-semibold
                    border
                    ${getStatusStyle(status)}
                `}
            >
                {value}
            </span>
        );
    };


    const formatDate = (value) => {

        if (!value) {
            return "—";
        }

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return "—";
        }

        return date.toLocaleString();
    };


    if (loading) {

        return (
            <DashboardLayout>
                <div className="flex justify-center py-20">
                    <LoadingSpinner />
                </div>
            </DashboardLayout>
        );
    }


    return (

        <DashboardLayout>

            <PageHeader
                title="My Registration Status"
                subtitle={
                    "Track your registration, verification " +
                    "and election eligibility."
                }
            />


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


            {!error && statuses.length === 0 && (

                <div
                    className="
                        rounded-xl
                        border
                        bg-white
                        p-10
                        text-center
                        shadow-sm
                    "
                >
                    <div className="text-4xl mb-4">
                        📋
                    </div>

                    <h2
                        className="
                            text-lg
                            font-semibold
                            text-gray-800
                        "
                    >
                        No Registration Found
                    </h2>

                    <p
                        className="
                            mt-2
                            text-sm
                            text-gray-500
                        "
                    >
                        No election registration is currently
                        linked to your voter account.
                    </p>
                </div>
            )}


            <div className="space-y-6">

                {statuses.map((item) => {

                    const registration =
                        item.registration || {};

                    const verification =
                        item.verification;

                    const eligibility =
                        item.eligibility;

                    return (

                        <div
                            key={
                                item.election_id ||
                                registration.id
                            }
                            className="
                                overflow-hidden
                                rounded-xl
                                border
                                border-gray-200
                                bg-white
                                shadow-sm
                            "
                        >

                            {/* Election Header */}

                            <div
                                className="
                                    border-b
                                    border-gray-200
                                    bg-gray-50
                                    px-6
                                    py-5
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
                                        item.election_title ||
                                        "Election"
                                    }
                                </h2>

                                <p
                                    className="
                                        mt-1
                                        text-sm
                                        text-gray-500
                                    "
                                >
                                    {
                                        item.organization_name ||
                                        "Organization"
                                    }
                                </p>
                            </div>


                            {/* Status Steps */}

                            <div
                                className="
                                    grid
                                    grid-cols-1
                                    gap-4
                                    p-6
                                    md:grid-cols-3
                                "
                            >

                                {/* Registration */}

                                <div
                                    className="
                                        rounded-lg
                                        border
                                        border-gray-200
                                        p-5
                                    "
                                >
                                    <p
                                        className="
                                            text-xs
                                            font-semibold
                                            uppercase
                                            tracking-wide
                                            text-gray-500
                                        "
                                    >
                                        Registration
                                    </p>

                                    <div className="mt-3">

                                        <StatusBadge
                                            status={
                                                registration.status
                                            }
                                            fallback="UNKNOWN"
                                        />

                                    </div>

                                    <div
                                        className="
                                            mt-4
                                            space-y-2
                                            text-sm
                                        "
                                    >

                                        <p>
                                            <span
                                                className="
                                                    text-gray-500
                                                "
                                            >
                                                Submitted:
                                            </span>{" "}
                                            {
                                                formatDate(
                                                    registration
                                                        .submitted_at
                                                )
                                            }
                                        </p>

                                        <p>
                                            <span
                                                className="
                                                    text-gray-500
                                                "
                                            >
                                                Verified:
                                            </span>{" "}
                                            {
                                                formatDate(
                                                    registration
                                                        .verified_at
                                                )
                                            }
                                        </p>

                                    </div>


                                    {registration
                                        .rejection_reason && (

                                        <div
                                            className="
                                                mt-4
                                                rounded-md
                                                bg-red-50
                                                p-3
                                                text-sm
                                                text-red-700
                                            "
                                        >
                                            {
                                                registration
                                                    .rejection_reason
                                            }
                                        </div>
                                    )}

                                </div>


                                {/* Verification */}

                                <div
                                    className="
                                        rounded-lg
                                        border
                                        border-gray-200
                                        p-5
                                    "
                                >
                                    <p
                                        className="
                                            text-xs
                                            font-semibold
                                            uppercase
                                            tracking-wide
                                            text-gray-500
                                        "
                                    >
                                        Verification
                                    </p>

                                    <div className="mt-3">

                                        <StatusBadge
                                            status={
                                                verification?.status
                                            }
                                            fallback="NOT VERIFIED"
                                        />

                                    </div>


                                    {verification ? (

                                        <div
                                            className="
                                                mt-4
                                                space-y-2
                                                text-sm
                                            "
                                        >

                                            <p>
                                                <span
                                                    className="
                                                        text-gray-500
                                                    "
                                                >
                                                    Method:
                                                </span>{" "}
                                                {
                                                    verification
                                                        .method ||
                                                    "—"
                                                }
                                            </p>

                                            <p>
                                                <span
                                                    className="
                                                        text-gray-500
                                                    "
                                                >
                                                    Verified:
                                                </span>{" "}
                                                {
                                                    formatDate(
                                                        verification
                                                            .verified_at
                                                    )
                                                }
                                            </p>

                                            {
                                                verification.notes && (

                                                    <p
                                                        className="
                                                            text-gray-600
                                                        "
                                                    >
                                                        {
                                                            verification
                                                                .notes
                                                        }
                                                    </p>
                                                )
                                            }

                                        </div>

                                    ) : (

                                        <p
                                            className="
                                                mt-4
                                                text-sm
                                                text-gray-500
                                            "
                                        >
                                            Verification information
                                            is not available yet.
                                        </p>
                                    )}

                                </div>


                                {/* Eligibility */}

                                <div
                                    className="
                                        rounded-lg
                                        border
                                        border-gray-200
                                        p-5
                                    "
                                >
                                    <p
                                        className="
                                            text-xs
                                            font-semibold
                                            uppercase
                                            tracking-wide
                                            text-gray-500
                                        "
                                    >
                                        Eligibility
                                    </p>

                                    <div className="mt-3">

                                        <StatusBadge
                                            status={
                                                eligibility?.status
                                            }
                                            fallback="NOT EVALUATED"
                                        />

                                    </div>


                                    {eligibility ? (

                                        <div
                                            className="
                                                mt-4
                                                space-y-2
                                                text-sm
                                            "
                                        >

                                            <p>
                                                <span
                                                    className="
                                                        text-gray-500
                                                    "
                                                >
                                                    Evaluated:
                                                </span>{" "}
                                                {
                                                    formatDate(
                                                        eligibility
                                                            .evaluated_at
                                                    )
                                                }
                                            </p>

                                            {
                                                eligibility.reason && (

                                                    <p
                                                        className="
                                                            text-gray-600
                                                        "
                                                    >
                                                        {
                                                            eligibility
                                                                .reason
                                                        }
                                                    </p>
                                                )
                                            }

                                        </div>

                                    ) : (

                                        <p
                                            className="
                                                mt-4
                                                text-sm
                                                text-gray-500
                                            "
                                        >
                                            Eligibility has not been
                                            evaluated yet.
                                        </p>
                                    )}

                                </div>

                            </div>


                            {/* Eligibility guidance */}

                            {eligibility?.status ===
                                "ELIGIBLE" && (

                                <div
                                    className="
                                        border-t
                                        border-green-200
                                        bg-green-50
                                        px-6
                                        py-4
                                        text-sm
                                        text-green-700
                                    "
                                >
                                    You are eligible for this
                                    election.
                                </div>
                            )}


                            {eligibility?.status ===
                                "INELIGIBLE" && (

                                <div
                                    className="
                                        border-t
                                        border-red-200
                                        bg-red-50
                                        px-6
                                        py-4
                                        text-sm
                                        text-red-700
                                    "
                                >
                                    You are currently not eligible
                                    for this election.
                                </div>
                            )}

                        </div>
                    );
                })}

            </div>

        </DashboardLayout>
    );
};


export default VoterStatusPage;