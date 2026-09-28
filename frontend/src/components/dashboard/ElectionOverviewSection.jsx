import MetricCard from "./MetricCard";


export default function ElectionOverviewSection({
    overview,
}) {

    if (!overview) {
        return null;
    }


    return (

        <div className="mt-6">


            {/* ================================================= */}
            {/* ELECTION INFORMATION                              */}
            {/* ================================================= */}

            <div className="bg-white shadow rounded p-6 mb-6">


                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">


                    <div>

                        <h2 className="text-2xl font-semibold">

                            {overview.election_title}

                        </h2>


                        <p className="text-gray-500 mt-1">

                            {overview.organization}

                        </p>

                    </div>


                    <div>

                        <span className="inline-block bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-sm font-medium">

                            {overview.status}

                        </span>

                    </div>


                </div>


            </div>


            {/* ================================================= */}
            {/* VOTER STATISTICS                                  */}
            {/* ================================================= */}

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 mb-6">


                <MetricCard
                    label="Registered Voters"
                    value={overview.registered_voters ?? 0}
                />


                <MetricCard
                    label="Verified Voters"
                    value={overview.verified_voters ?? 0}
                />


                <MetricCard
                    label="Eligible Voters"
                    value={overview.eligible_voters ?? 0}
                />


                <MetricCard
                    label="Votes Cast"
                    value={overview.votes_cast ?? 0}
                />


            </div>


            {/* ================================================= */}
            {/* ELECTION STATISTICS                               */}
            {/* ================================================= */}

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">


                <MetricCard
                    label="Turnout"
                    value={`${overview.turnout_percentage ?? 0}%`}
                />


                <MetricCard
                    label="Positions"
                    value={overview.positions ?? 0}
                />


                <MetricCard
                    label="Candidates"
                    value={overview.candidates ?? 0}
                />


                <MetricCard
                    label="Blockchain Blocks"
                    value={overview.blockchain_blocks ?? 0}
                />


            </div>


            {/* ================================================= */}
            {/* STATUS INFORMATION                                */}
            {/* ================================================= */}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">


                {/* BLOCKCHAIN RECORD STATUS */}

                <div className="bg-white shadow rounded p-6">

                    <p className="text-sm text-gray-500 mb-2">

                        Blockchain Record Status

                    </p>


                    <p
                        className={
                            overview.blockchain_verified
                                ? "text-green-600 font-semibold"
                                : "text-red-600 font-semibold"
                        }
                    >

                        {
                            overview.blockchain_verified
                                ? "Blocks match recorded votes"
                                : "Block and vote counts do not match"
                        }

                    </p>

                </div>


                {/* RESULT STATUS */}

                <div className="bg-white shadow rounded p-6">

                    <p className="text-sm text-gray-500 mb-2">

                        Results

                    </p>


                    <p
                        className={
                            overview.results_published
                                ? "text-green-600 font-semibold"
                                : "text-yellow-600 font-semibold"
                        }
                    >

                        {
                            overview.results_published
                                ? "Published"
                                : "Not Published"
                        }

                    </p>

                </div>


            </div>


        </div>

    );

}