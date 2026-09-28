import BarChart from "../charts/BarChart";


export default function VotesByPositionSection({
    votesByPosition,
}) {

    const positions = Array.isArray(votesByPosition)
        ? votesByPosition
        : [];


    return (

        <div className="mt-8">


            {/* ================================================= */}
            {/* SECTION TITLE                                     */}
            {/* ================================================= */}

            <h2 className="text-xl font-semibold mb-4">

                Votes by Position

            </h2>


            {
                positions.length > 0 ? (

                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">


                        {/* ================================================= */}
                        {/* BAR CHART                                         */}
                        {/* ================================================= */}

                        <div className="bg-white shadow rounded p-6">


                            <BarChart

                                title="Votes by Position"

                                labels={
                                    positions.map(
                                        (item) =>
                                            item.position_name
                                    )
                                }

                                values={
                                    positions.map(
                                        (item) =>
                                            item.total_votes
                                    )
                                }

                            />


                        </div>


                        {/* ================================================= */}
                        {/* POSITION DETAILS                                  */}
                        {/* ================================================= */}

                        <div className="bg-white shadow rounded p-6">


                            <h3 className="text-lg font-semibold mb-4">

                                Position Summary

                            </h3>


                            <div className="space-y-4">

                                {
                                    positions.map(
                                        (position) => (

                                            <div
                                                key={position.position_id}
                                                className="border-b pb-3 last:border-b-0"
                                            >

                                                <div className="flex justify-between items-center gap-4">


                                                    <div>

                                                        <p className="font-medium">

                                                            {position.position_name}

                                                        </p>


                                                        <p className="text-sm text-gray-500">

                                                            {
                                                                position.total_candidates ?? 0
                                                            } Candidates

                                                        </p>

                                                    </div>


                                                    <div className="text-right">

                                                        <p className="text-xl font-bold">

                                                            {
                                                                position.total_votes ?? 0
                                                            }

                                                        </p>


                                                        <p className="text-sm text-gray-500">

                                                            Votes

                                                        </p>

                                                    </div>


                                                </div>


                                            </div>

                                        )
                                    )
                                }

                            </div>


                        </div>


                    </div>

                ) : (

                    <div className="bg-white shadow rounded p-6 text-gray-500">

                        No position vote data available for this election.

                    </div>

                )
            }


        </div>

    );

}