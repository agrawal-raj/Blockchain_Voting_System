import { useEffect, useState } from "react";

import DashboardLayout from "../../components/layout/DashboardLayout";
import PageHeader from "../../components/layout/PageHeader";

import dashboardService from "../../services/dashboardService";
import electionService from "../../services/electionService";

import MetricCard from "../../components/dashboard/MetricCard";
import ElectionOverviewSection
    from "../../components/dashboard/ElectionOverviewSection";
import TurnoutAnalyticsSection
    from "../../components/dashboard/TurnoutAnalyticsSection";
import VotesByPositionSection
    from "../../components/dashboard/VotesByPositionSection";

import CandidatePerformanceSection
    from "../../components/dashboard/CandidatePerformanceSection";

import HourlyVotingActivitySection
    from "../../components/dashboard/HourlyVotingActivitySection";

import ClassDistributionSection
    from "../../components/dashboard/ClassDistributionSection";

import LiveElectionStatusSection
    from "../../components/dashboard/LiveElectionStatusSection";

import BlockchainHealthSection
    from "../../components/dashboard/BlockchainHealthSection";

export default function Dashboard() {

    /*
     * ============================================================
     * GLOBAL DASHBOARD STATE
     * ============================================================
     */

    const [dashboard, setDashboard] = useState(null);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    /*
     * ============================================================
     * ELECTION ANALYTICS STATE
     * ============================================================
     */

    const [elections, setElections] = useState([]);

    const [selectedElectionId, setSelectedElectionId] = useState("");

    const [overview, setOverview] = useState(null);

    const [overviewLoading, setOverviewLoading] = useState(false);

    const [overviewError, setOverviewError] = useState("");

    const [turnout, setTurnout] = useState(null);

    const [votesByPosition, setVotesByPosition] = useState([]);

    const [analyticsLoading, setAnalyticsLoading] = useState(false);

    const [analyticsError, setAnalyticsError] = useState("");

    const [candidatePerformance, setCandidatePerformance] = useState([]);

    const [hourlyTurnout, setHourlyTurnout] = useState([]);

    const [classDistribution, setClassDistribution] = useState({
        grouping_fields: [],
        distribution: [],
    });

    const [liveStatus, setLiveStatus] = useState(null);

    const [blockchainHealth, setBlockchainHealth] = useState(null);


    /*
     * ============================================================
     * INITIAL LOAD
     * ============================================================
     */

    useEffect(() => {

        loadDashboard();

        loadElectionOptions();

    }, []);


    /*
     * ============================================================
     * GLOBAL DASHBOARD
     * ============================================================
     */

    const loadDashboard = async () => {

        try {

            setLoading(true);

            setError("");

            const data = await dashboardService.getDashboard();

            setDashboard(data);

        }

        catch (err) {

            console.error(
                "Failed to load dashboard:",
                err
            );

            setError(
                "Unable to load dashboard data."
            );

        }

        finally {

            setLoading(false);

        }

    };


    /*
     * ============================================================
     * ELECTION OPTIONS
     * ============================================================
     */

    const loadElectionOptions = async () => {

        try {

            const data =
                await electionService.getElectionOptions();

            setElections(
                Array.isArray(data)
                    ? data
                    : []
            );

        }

        catch (err) {

            console.error(
                "Failed to load election options:",
                err
            );

            setElections([]);

        }

    };


    /*
     * ============================================================
     * ELECTION SELECTION
     * ============================================================
     */
    const getSettledValue = (result, fallback = null) => {

        if (result.status === "fulfilled") {
            return result.value;
        }

        return fallback;

    };
    const handleElectionChange = async (event) => {

        const electionId = event.target.value;

        setSelectedElectionId(electionId);

        setOverview(null);

        setOverviewError("");

        setTurnout(null);

        setVotesByPosition([]);

        setAnalyticsError("");

        setCandidatePerformance([]);

        setHourlyTurnout([]);

        setClassDistribution({
            grouping_fields: [],
            distribution: [],
        });

        setLiveStatus(null);

        setBlockchainHealth(null);


        if (!electionId) {

            return;

        }


        try {

            setOverviewLoading(true);

            setAnalyticsLoading(true);


            const results = await Promise.allSettled([

                dashboardService.getElectionOverview(
                    electionId
                ),

                dashboardService.getElectionTurnout(
                    electionId
                ),

                dashboardService.getVotesByPosition(
                    electionId
                ),

                dashboardService.getCandidatePerformance(
                    electionId
                ),

                dashboardService.getHourlyTurnout(
                    electionId
                ),

                dashboardService.getClassDistribution(
                    electionId
                ),

                dashboardService.getLiveStatus(
                    electionId
                ),

                dashboardService.getBlockchainHealth(
                    electionId
                ),

            ]);


            const [
                overviewResult,
                turnoutResult,
                positionResult,
                candidateResult,
                hourlyResult,
                classResult,
                liveStatusResult,
                blockchainHealthResult,
            ] = results;


            /*
             * ============================================================
             * OVERVIEW
             * ============================================================
             */

            const overviewData =
                getSettledValue(
                    overviewResult,
                    null
                );

            setOverview(
                overviewData
            );


            /*
             * ============================================================
             * TURNOUT
             * ============================================================
             */

            const turnoutData =
                getSettledValue(
                    turnoutResult,
                    null
                );

            setTurnout(
                turnoutData
            );


            /*
             * ============================================================
             * VOTES BY POSITION
             * ============================================================
             */

            const positionData =
                getSettledValue(
                    positionResult,
                    []
                );

            setVotesByPosition(
                Array.isArray(positionData)
                    ? positionData
                    : []
            );


            /*
             * ============================================================
             * CANDIDATE PERFORMANCE
             * ============================================================
             */

            const candidateData =
                getSettledValue(
                    candidateResult,
                    []
                );

            setCandidatePerformance(
                Array.isArray(candidateData)
                    ? candidateData
                    : []
            );


            /*
             * ============================================================
             * HOURLY TURNOUT
             * ============================================================
             */

            const hourlyData =
                getSettledValue(
                    hourlyResult,
                    []
                );

            setHourlyTurnout(
                Array.isArray(hourlyData)
                    ? hourlyData
                    : []
            );


            /*
             * ============================================================
             * CLASS DISTRIBUTION
             * ============================================================
             */

            const classData = getSettledValue(
                classResult,
                {
                    grouping_fields: [],
                    class_distribution: [],
                }
            );

            setClassDistribution({
                grouping_fields: Array.isArray(classData?.grouping_fields)
                    ? classData.grouping_fields
                    : [],

                distribution: Array.isArray(classData?.class_distribution)
                    ? classData.class_distribution
                    : [],
            });


            /*
             * ============================================================
             * LIVE STATUS
             * ============================================================
             */

            const liveStatusData =
                getSettledValue(
                    liveStatusResult,
                    null
                );

            setLiveStatus(
                liveStatusData
            );


            /*
             * ============================================================
             * BLOCKCHAIN HEALTH
             * ============================================================
             */

            const blockchainHealthData =
                getSettledValue(
                    blockchainHealthResult,
                    null
                );

            setBlockchainHealth(
                blockchainHealthData
            );


            /*
             * ============================================================
             * ERROR CHECKING
             * ============================================================
             */

            if (overviewResult.status === "rejected") {

                console.error(
                    "Election overview request failed:",
                    overviewResult.reason
                );

                setOverviewError(
                    "Unable to load election overview."
                );

            }


            const failedAnalyticsRequests =
                results
                    .slice(1)
                    .filter(
                        (result) =>
                            result.status === "rejected"
                    );


            if (failedAnalyticsRequests.length > 0) {

                console.error(
                    "Some dashboard analytics requests failed:",
                    failedAnalyticsRequests
                );

                setAnalyticsError(
                    "Some analytics could not be loaded. Available data is still shown below."
                );

            }

        }

        catch (err) {

            /*
             * This is only a fallback for unexpected errors in
             * the dashboard loading logic itself.
             */

            console.error(
                "Unexpected dashboard loading error:",
                err
            );

            setOverviewError(
                "Unable to load election overview."
            );

            setAnalyticsError(
                "Unable to load election analytics."
            );

        }

        finally {

            setOverviewLoading(false);

            setAnalyticsLoading(false);

        }

    };


    return (

        <DashboardLayout>

            <PageHeader
                title="Admin Dashboard"
                subtitle="Welcome to Blockchain Voting System"
            />


            {/* ================================================= */}
            {/* GLOBAL DASHBOARD                                  */}
            {/* ================================================= */}

            {
                loading && (

                    <div className="bg-white shadow rounded p-6">

                        Loading dashboard...

                    </div>

                )
            }


            {
                !loading && error && (

                    <div className="bg-red-50 border border-red-200 text-red-700 rounded p-4">

                        {error}

                    </div>

                )
            }


            {
                !loading && !error && dashboard && (

                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">

                        <MetricCard
                            label="Total Elections"
                            value={dashboard.total_elections ?? 0}
                        />

                        <MetricCard
                            label="Organizations"
                            value={dashboard.organizations ?? 0}
                        />

                        <MetricCard
                            label="Candidates"
                            value={dashboard.candidates ?? 0}
                        />

                        <MetricCard
                            label="Votes"
                            value={dashboard.votes ?? 0}
                        />

                    </div>

                )
            }


            {/* ================================================= */}
            {/* ELECTION ANALYTICS                                */}
            {/* ================================================= */}

            <div className="mt-8">


                <div className="bg-white shadow rounded p-6">


                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">


                        <div>

                            <h2 className="text-xl font-semibold">

                                Election Analytics

                            </h2>

                            <p className="text-gray-500 text-sm mt-1">

                                Select an election to view its analytics.

                            </p>

                        </div>


                        <div className="w-full md:w-80">

                            <select
                                value={selectedElectionId}
                                onChange={handleElectionChange}
                                className="w-full border border-gray-300 rounded px-4 py-2 bg-white"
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


                    </div>


                </div>


                {/* ============================================= */}
                {/* OVERVIEW LOADING                              */}
                {/* ============================================= */}

                {
                    overviewLoading && (

                        <div className="bg-white shadow rounded p-6 mt-6">

                            Loading election overview...

                        </div>

                    )
                }


                {/* ============================================= */}
                {/* OVERVIEW ERROR                                */}
                {/* ============================================= */}

                {
                    !overviewLoading &&
                    overviewError && (

                        <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 rounded p-4 mt-6">

                            {overviewError}

                        </div>

                    )
                }


                {/* ============================================= */}
                {/* ELECTION OVERVIEW                             */}
                {/* ============================================= */}

                {
                    !overviewLoading &&
                    !overviewError &&
                    overview && (

                        <ElectionOverviewSection
                            overview={overview}
                        />

                    )
                }

                {
                    selectedElectionId &&
                    analyticsLoading && (

                        <div className="bg-white shadow rounded p-6 mt-6">

                            Loading election analytics...

                        </div>

                    )
                }


                {
                    selectedElectionId &&
                    !analyticsLoading &&
                    analyticsError && (

                        <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 rounded p-4 mt-6">

                            {analyticsError}

                        </div>

                    )
                }
                {/* ================================================= */}
                {/* TURNOUT ANALYTICS                                  */}
                {/* ================================================= */}
                {
                    selectedElectionId &&
                    !analyticsLoading &&
                    turnout && (

                        <TurnoutAnalyticsSection
                            turnout={turnout}
                        />

                    )
                }
            </div>




            {/* ================================================= */}
            {/* VOTES BY POSITION                                 */}
            {/* ================================================= */}


            {
                selectedElectionId &&
                !analyticsLoading && (

                    <VotesByPositionSection
                        votesByPosition={votesByPosition}
                    />

                )
            }

            {/* ================================================= */}
            {/* CANDIDATE PERFORMANCE                             */}
            {/* ================================================= */}

            {
                selectedElectionId &&
                !analyticsLoading && (

                    <CandidatePerformanceSection
                        candidatePerformance={candidatePerformance}
                    />

                )
            }

            {/* ================================================= */}
            {/* HOURLY VOTING ACTIVITY                            */}
            {/* ================================================= */}

            {
                selectedElectionId &&
                !analyticsLoading && (

                    <HourlyVotingActivitySection
                        hourlyTurnout={hourlyTurnout}
                    />

                )
            }

            {/* ================================================= */}
            {/* CLASS & SECTION DISTRIBUTION                       */}
            {/* ================================================= */}
            {
                selectedElectionId &&
                !analyticsLoading && (

                    <ClassDistributionSection
                        classDistribution={classDistribution}
                    />

                )
            }


            {/* ================================================= */}
            {/* LIVE ELECTION STATUS                              */}
            {/* ================================================= */}

            {
                selectedElectionId &&
                !analyticsLoading &&
                liveStatus && (

                    <LiveElectionStatusSection
                        liveStatus={liveStatus}
                    />

                )
            }

            {/* ================================================= */}
            {/* BLOCKCHAIN HEALTH                                  */}
            {/* ================================================= */}

            {
                selectedElectionId &&
                !analyticsLoading &&
                blockchainHealth && (

                    <BlockchainHealthSection
                        blockchainHealth={blockchainHealth}
                    />

                )
            }
        </DashboardLayout>

    );

}