
import { useContext } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../../context/AuthContext";

export default function Navbar({ onMenuClick }) {
    const navigate = useNavigate();
    const { user, logout } = useContext(AuthContext);
                                                                                                                                                                                                 
    const handleLogout = () => {
        logout();
        navigate("/", { replace: true });                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          
    };                                                                                 

    const displayName =
        [user?.first_name, user?.last_name].filter(Boolean).join(" ") ||
        user?.email ||
        "Account";

    return (
        <header className="sticky top-0 z-30 flex min-h-16 w-full items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 py-3 shadow-sm backdrop-blur sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
                <button
                    type="button"
                    onClick={onMenuClick}
                    aria-label="Open navigation menu"
                    aria-controls="app-sidebar"
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-700 transition hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 md:hidden"
                >
                    <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        className="h-5 w-5"
                        aria-hidden="true"
                    >
                        <path d="M4 6h16M4 12h16M4 18h16" />
                    </svg>
                </button>

                <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900 sm:text-base">
                        Blockchain Voting System
                    </p>
                    <p className="hidden text-xs text-slate-500 sm:block">
                        Secure election management
                    </p>
                </div>
            </div>

            <div className="flex shrink-0 items-center gap-2 sm:gap-4">
                <div className="hidden min-w-0 text-right sm:block">
                    <p className="max-w-40 truncate text-sm font-semibold text-slate-800">
                        {displayName}
                    </p>
                    <p className="text-xs text-slate-500">
                        {user?.role === "ADMIN" ? "Administrator" : "Voter"}
                    </p>
                </div>

                <div
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700"
                    aria-hidden="true"
                >
                    {displayName.charAt(0).toUpperCase()}
                </div>

                <button
                    type="button"
                    onClick={handleLogout}
                    className="rounded-lg bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-100 focus:outline-none focus:ring-2 focus:ring-rose-500"
                >
                    <span className="hidden sm:inline">Logout</span>
                    <span className="sm:hidden">Exit</span>
                </button>
            </div>
        </header>
    );
}
