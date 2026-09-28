import MetricCard from "./MetricCard";


const formatDateTime = (value) => {

    if (!value) {
        return "—";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "—";
    }

    return date.toLocaleString();

};


const formatRemainingTime = (remainingTime) => {

    if (!remainingTime) {
        return "—";
    }

    const days = remainingTime.days ?? 0;
    const hours = remainingTime.hours ?? 0;
    const minutes = remainingTime.minutes ?? 0;

    if (days === 0 && hours === 0 && minutes === 0) {
        return "Ended";
    }

    const parts = [];

    if (days > 0) {
        parts.push(`${days}d`);
    }

    if (hours > 0) {
        parts.push(`${hours}h`);
    }

    if (minutes > 0) {
        parts.push(`${minutes}m`);
    }

    return parts.join(" ") || "Less than a minute";

};


export default function LiveElectionStatusSection({
    liveStatus,
}) {

    if (!liveStatus) {
        return null;
    }


    return (

        <div className="mt-8">


            {/* ================================================= */}
            {/* SECTION HEADER                                    */}
            {/* ================================================= */}

            <div className="flex items-center justify-between gap-4 mb-4">

                <h2 className="text-xl font-semibold">

                    Live Election Status

                </h2>


                <span
                    className={
                        liveStatus.voting_open
                            ? "bg-green-100 text-green-700 px-3 py-1 rounded-full text-sm font-semibold"
                            : "bg-gray-100 text-gray-700 px-3 py-1 rounded-full text-sm font-semibold"
                    }
                >

                    {
                        liveStatus.voting_open
                            ? "Voting Open"
                            : "Voting Closed"
                    }

                </span>

            </div>


            {/* ================================================= */}
            {/* ELECTION STATUS HEADER                            */}
            {/* ================================================= */}

            <div className="bg-white shadow rounded p-6 mb-6">


                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">


                    <div>

                        <p className="text-sm text-gray-500 mb-1">

                            Election

                        </p>

                        <h3 className="text-xl font-semibold">

                            {liveStatus.election_title}

                        </h3>

                    </div>


                    <div>

                        <p className="text-sm text-gray-500 mb-1">

                            Status

                        </p>

                        <span className="font-semibold">

                            {liveStatus.status}

                        </span>

                    </div>


                    <div>

                        <p className="text-sm text-gray-500 mb-1">

                            Results

                        </p>

                        <span
                            className={
                                liveStatus.results_published
                                    ? "text-green-600 font-semibold"
                                    : "text-yellow-600 font-semibold"
                            }
                        >

                            {
                                liveStatus.results_published
                                    ? "Published"
                                    : "Not Published"
                            }

                        </span>

                    </div>


                </div>


            </div>


            {/* ================================================= */}
            {/* LIVE METRICS                                      */}
            {/* ================================================= */}

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">


                <MetricCard
                    label="Eligible Voters"
                    value={liveStatus.eligible_voters ?? 0}
                />


                <MetricCard
                    label="Votes Recorded"
                    value={liveStatus.votes_cast ?? 0}
                />


                <MetricCard
                    label="Remaining"
                    value={liveStatus.remaining_voters ?? 0}
                />


                <MetricCard
                    label="Participation"
                    value={`${liveStatus.turnout_percentage ?? 0}%`}
                />


            </div>


            {/* ================================================= */}
            {/* TIME INFORMATION                                  */}
            {/* ================================================= */}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">


                <div className="bg-white shadow rounded p-6">

                    <p className="text-sm text-gray-500 mb-2">

                        Starts At

                    </p>

                    <p className="font-semibold">

                        {formatDateTime(liveStatus.start_time)}

                    </p>

                </div>


                <div className="bg-white shadow rounded p-6">

                    <p className="text-sm text-gray-500 mb-2">

                        Ends At

                    </p>

                    <p className="font-semibold">

                        {formatDateTime(liveStatus.end_time)}

                    </p>

                </div>


                <div className="bg-white shadow rounded p-6">

                    <p className="text-sm text-gray-500 mb-2">

                        Remaining Time

                    </p>

                    <p className="font-semibold">

                        {
                            liveStatus.voting_open
                                ? formatRemainingTime(
                                    liveStatus.remaining_time
                                )
                                : "—"
                        }

                    </p>

                </div>


            </div>


            {/* ================================================= */}
            {/* BLOCKCHAIN RECORD INFORMATION                     */}
            {/* ================================================= */}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">


                <MetricCard
                    label="Blockchain Blocks"
                    value={liveStatus.blockchain_blocks ?? 0}
                />


                <div className="bg-white shadow rounded p-6">

                    <p className="text-sm text-gray-500 mb-2">

                        Blockchain Record Status

                    </p>

                    <p
                        className={
                            liveStatus.blockchain_verified
                                ? "text-green-600 font-semibold"
                                : "text-red-600 font-semibold"
                        }
                    >

                        {
                            liveStatus.blockchain_verified
                                ? "Blocks match recorded votes"
                                : "Block and vote counts do not match"
                        }

                    </p>

                </div>


            </div>


        </div>

    );

}