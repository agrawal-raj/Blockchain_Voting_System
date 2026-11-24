import BarChart from "../charts/BarChart";


export default function CandidatePerformanceSection({
    candidatePerformance,
}) {

    const candidates = Array.isArray(candidatePerformance)
        ? candidatePerformance
        : [];


    return (

        <div className="mt-8">


            {/* ================================================= */}
            {/* SECTION TITLE                                     */}
            {/* ================================================= */}

            <h2 className="text-xl font-semibold mb-4">

                Candidate Performance

            </h2>


            {
                candidates.length > 0 ? (

                    <div className="space-y-6">


                        {/* ================================================= */}
                        {/* PERFORMANCE CHART                                 */}
                        {/* ================================================= */}

                        <div className="bg-white shadow rounded p-6">


                            <BarChart

                                title="Candidate Vote Performance"

                                labels={
                                    candidates.map(
                                        (candidate) =>
                                            `${candidate.candidate_name} (${candidate.position})`
                                    )
                                }

                                values={
                                    candidates.map(
                                        (candidate) =>
                                            candidate.votes ?? 0
                                    )
                                }

                            />


                        </div>


                        {/* ================================================= */}
                        {/* CANDIDATE RANKINGS                                */}
                        {/* ================================================= */}

                        <div className="bg-white shadow rounded p-6">


                            <h3 className="text-lg font-semibold mb-6">

                                Candidate Rankings

                            </h3>


                            <div className="overflow-x-auto">


                                <table className="w-full">


                                    <thead>

                                        <tr className="border-b text-left">

                                            <th className="py-3 px-3">
                                                Rank
                                            </th>

                                            <th className="py-3 px-3">
                                                Candidate
                                            </th>

                                            <th className="py-3 px-3">
                                                Position
                                            </th>

                                            <th className="py-3 px-3 text-right">
                                                Votes
                                            </th>

                                            <th className="py-3 px-3 text-right">
                                                Vote %
                                            </th>

                                            <th className="py-3 px-3 text-center">
                                                Status
                                            </th>

                                        </tr>

                                    </thead>


                                    <tbody>

                                        {
                                            candidates.map(
                                                (candidate) => (

                                                    <tr
                                                        key={candidate.candidate_id}
                                                        className="border-b last:border-b-0"
                                                    >

                                                        <td className="py-4 px-3">

                                                            <span className="font-semibold">

                                                                #{candidate.rank}

                                                            </span>

                                                        </td>


                                                        <td className="py-4 px-3">

                                                            <span className="font-medium">

                                                                {candidate.candidate_name}

                                                            </span>

                                                        </td>


                                                        <td className="py-4 px-3">

                                                            {candidate.position}

                                                        </td>


                                                        <td className="py-4 px-3 text-right font-semibold">

                                                            {candidate.votes ?? 0}

                                                        </td>


                                                        <td className="py-4 px-3 text-right">

                                                            {
                                                                Number(
                                                                    candidate.vote_percentage ?? 0
                                                                ).toFixed(2)
                                                            }%

                                                        </td>


                                                        <td className="py-4 px-3 text-center">

                                                            {
                                                                candidate.is_tie ? (
                                                                    <span className="inline-block bg-yellow-100 text-yellow-700 px-3 py-1 rounded-full text-sm font-medium">
                                                                        Tie
                                                                    </span>
                                                                ) : candidate.is_winner ? (
                                                                    <span className="inline-block bg-green-100 text-green-700 px-3 py-1 rounded-full text-sm font-medium">
                                                                        Leading
                                                                    </span>
                                                                ) : (
                                                                    <span className="inline-block bg-gray-100 text-gray-600 px-3 py-1 rounded-full text-sm">
                                                                        —
                                                                    </span>
                                                                )
                                                            }

                                                        </td>


                                                    </tr>

                                                )
                                            )
                                        }

                                    </tbody>


                                </table>


                            </div>


                        </div>


                    </div>

                ) : (

                    <div className="bg-white shadow rounded p-6 text-gray-500">

                        No candidate performance data available for this election.

                    </div>

                )
            }


        </div>

    );

}