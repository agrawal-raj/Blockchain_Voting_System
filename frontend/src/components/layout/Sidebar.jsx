
import { useContext } from "react";
import { NavLink } from "react-router-dom";
import { AuthContext } from "../../context/AuthContext";

const adminMenu = [
    { name: "Dashboard", path: "/admin/dashboard", icon: "▦" },
    { name: "Organizations", path: "/admin/organizations", icon: "▤" },
    { name: "Elections", path: "/admin/elections", icon: "◉" },
    { name: "Positions", path: "/admin/positions", icon: "☷" },
    { name: "Candidates", path: "/admin/candidates", icon: "♙" },
    { name: "Candidate Nominations", path: "/admin/candidate-nominations", icon: "✎" },
    { name: "Registration Forms", path: "/admin/voter-management/registration-forms", icon: "▧" },
    { name: "Voter Datasets", path: "/admin/voter-management/datasets", icon: "▥" },
    { name: "Voter Registrations", path: "/admin/voter-management/registrations", icon: "♧" },
    { name: "Verification Center", path: "/admin/voter-management/verification", icon: "✓" },
    { name: "Eligibility", path: "/admin/voter-management/eligibility", icon: "◎" },
    { name: "Results", path: "/admin/results", icon: "▥" },
    { name: "Blockchain", path: "/admin/blockchain", icon: "⬡" },
    { name: "Audit Logs", path: "/admin/audit", icon: "≡" },
];

const voterMenu = [
    { name: "Dashboard", path: "/voter/dashboard", icon: "⌂" },
    { name: "Elections", path: "/voter/elections", icon: "◉" },
    { name: "My Status", path: "/voter/status", icon: "▤" },
    { name: "Candidate Nominations", path: "/voter/candidate-nominations", icon: "✎" },
    { name: "My Votes", path: "/voter/vote-history", icon: "▧" },
    { name: "Results", path: "/voter/results", icon: "▥" },
];

export default function Sidebar({ isOpen = false, onClose = () => {} }) {
    const { user } = useContext(AuthContext);
    const menu = user?.role === "ADMIN" ? adminMenu : voterMenu;

    return (
        <aside
            id="app-sidebar"
            className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-slate-950 text-slate-100 shadow-xl transition-transform duration-300 ease-in-out md:translate-x-0 ${
                isOpen ? "translate-x-0" : "-translate-x-full"
            }`}
            aria-label="Main navigation"
        >
            <div className="flex min-h-16 items-center justify-between border-b border-white/10 px-5">
                <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-lg font-bold text-white">
                        V
                    </div>
                    <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-white">
                            Voting System
                        </p>
                        <p className="text-xs text-slate-400">
                            {user?.role === "ADMIN" ? "Admin Portal" : "Voter Portal"}
                        </p>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close navigation menu"
                    className="rounded-lg p-2 text-slate-300 hover:bg-white/10 md:hidden"
                >
                    ✕
                </button>
            </div>

            <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
                <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
                    Main menu
                </p>

                {menu.map((item) => (
                    <NavLink
                        key={item.path}
                        to={item.path}
                        onClick={onClose}
                        className={({ isActive }) =>
                            `group flex min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors duration-150 ${
                                isActive
                                    ? "bg-blue-600 text-white shadow-sm"
                                    : "text-slate-300 hover:bg-white/10 hover:text-white"
                            }`
                        }
                    >
                        <span
                            className="flex h-6 w-6 shrink-0 items-center justify-center text-base"
                            aria-hidden="true"
                        >
                            {item.icon}
                        </span>
                        <span className="min-w-0 break-words">{item.name}</span>
                    </NavLink>
                ))}
            </nav>

            <div className="border-t border-white/10 px-5 py-4">
                <p className="text-xs text-slate-500">
                    Blockchain Voting System
                </p>
                <p className="mt-1 text-[11px] text-slate-600">
                    Secure • Transparent • Reliable
                </p>
            </div>
        </aside>
    );
}
