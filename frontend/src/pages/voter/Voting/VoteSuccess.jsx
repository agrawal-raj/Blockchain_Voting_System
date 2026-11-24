import { useLocation, useNavigate } from "react-router-dom";
import Button from "../../../components/common/Button";

export default function VoteSuccess() {
    const { state } = useLocation();
    const navigate = useNavigate();

    if (!state?.vote) {
        return (
            <div className="mx-auto mt-12 max-w-xl px-4">
                <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
                    <div className="mb-4 text-4xl" aria-hidden="true">
                        ⚠️
                    </div>
                    <h1 className="text-2xl font-bold text-gray-900">
                        Confirmation unavailable
                    </h1>
                    <p className="mt-3 text-gray-600">
                        This page is normally shown after a successful vote.
                        Please check Vote History before attempting to vote again.
                    </p>
                    <div className="mt-6">
                        <Button onClick={() => navigate("/voter/vote-history")}>
                            View Vote History
                        </Button>
                    </div>
                </div>
            </div>
        );
    }

    const { vote } = state;

    return (
        <main className="mx-auto mt-10 max-w-2xl px-4 pb-10">
            <section
                className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-10"
                aria-labelledby="vote-success-title"
            >
                <div className="text-center">
                    <div
                        className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-3xl text-green-700"
                        aria-hidden="true"
                    >
                        ✓
                    </div>

                    <h1
                        id="vote-success-title"
                        className="mt-5 text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl"
                    >
                        Vote submitted successfully
                    </h1>

                    <p className="mx-auto mt-3 max-w-lg text-gray-600">
                        Your vote was accepted by the voting system.
                        Keep this confirmation for your records.
                    </p>
                </div>

                <div className="mt-8 rounded-xl bg-gray-50 p-5">
                    <p className="text-sm font-medium text-gray-500">
                        Confirmation reference
                    </p>
                    <p className="mt-1 break-all font-mono text-sm text-gray-900">
                        {vote.vote_id || vote.id || "Reference not provided"}
                    </p>

                    {vote.message && (
                        <p className="mt-3 text-sm text-gray-600">
                            {vote.message}
                        </p>
                    )}
                </div>

                <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                    <Button onClick={() => navigate("/voter/dashboard")}>
                        Back to Dashboard
                    </Button>

                    <Button
                        variant="secondary"
                        onClick={() => navigate("/voter/elections")}
                    >
                        Available Elections
                    </Button>

                    <Button
                        variant="secondary"
                        onClick={() => navigate("/voter/vote-history")}
                    >
                        Vote History
                    </Button>
                </div>
            </section>
        </main>
    );
}