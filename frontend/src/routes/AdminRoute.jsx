// import { Navigate } from "react-router-dom";
// import { useContext } from "react";
// import { AuthContext } from "../context/AuthContext";
import ProtectedRoute from "./ProtectedRoute";

export default function AdminRoute({
    children,
}) {

    return (

        <ProtectedRoute
            roles={["ADMIN"]}
        >

            {children}

        </ProtectedRoute>
    );
}