import { NavLink } from "react-router-dom";
import { useContext } from "react";
import { AuthContext } from "../../context/AuthContext";

export default function Sidebar() {

    const { user } = useContext(AuthContext);

    const adminMenu = [

        { name: "Dashboard", path: "/admin/dashboard" },
        { name: "Organizations", path: "/admin/organizations" },
        { name: "Elections", path: "/admin/elections" },
        { name: "Positions", path: "/admin/positions" },
        { name: "Candidates", path: "/admin/candidates" },
        {
            name: "Candidate Nominations",
            path: "/admin/candidate-nominations",
        },
        {
            name: "Registration Forms",
            path: "/admin/voter-management/registration-forms",
        },
        {
            name: "Voter Datasets",
            path: "/admin/voter-management/datasets",
        },
        {
            name: "Voter Registrations",
            path: "/admin/voter-management/registrations",
        },
        {
            name: "Verification Center",
            path: "/admin/voter-management/verification",
        },
        {
            name: "Eligibility",
            path: "/admin/voter-management/eligibility",
        },
        { name: "Results", path: "/admin/results" },
        { name: "Blockchain", path: "/admin/blockchain" },
        { name: "Audit Logs", path: "/admin/audit" },

    ];

    const voterMenu = [
    {
        name: "Dashboard",
        path: "/voter/dashboard",
        icon: "🏠",
    },
    {
        name: "Elections",
        path: "/voter/elections",
        icon: "🗳️",
    },

    {
        name: "My Status",
        path: "/voter/status",
        icon: "📋",
    },

    {
        name: "Candidate Nominations",
        path: "/voter/candidate-nominations",
        icon: "📋",
    },
    {
        name: "My Votes",
        path: "/voter/vote-history",
        icon: "📜",
    },
    {
        name: "Results",
        path: "/voter/results",
        icon: "🏆",
    },
];

    const menu =
        user?.role === "ADMIN"
            ? adminMenu
            : voterMenu;

    return (

        <aside className="w-64 bg-slate-900 text-white">

            <div className="text-2xl font-bold p-6 border-b">

                Voting System

            </div>

            <nav className="p-4 space-y-2">

                {

                    menu.map((item) => (

                        <NavLink

                            key={item.path}

                            to={item.path}

                            className={({ isActive }) =>

                                `block rounded px-4 py-2 transition

                                ${isActive
                                    ? "bg-blue-600"
                                    : "hover:bg-slate-700"
                                }`

                            }

                        >

                            {item.name}

                        </NavLink>

                    ))

                }

            </nav>

        </aside>

    );

}