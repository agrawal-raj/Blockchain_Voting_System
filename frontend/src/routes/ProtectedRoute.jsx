import { Navigate } from "react-router-dom";
import { useContext } from "react";

import { AuthContext } from "../context/AuthContext";


export default function ProtectedRoute({
    children,
    roles = [],
}) {

    const {
        loading,
        isAuthenticated,
        user,
    } = useContext(AuthContext);


    /*
     * Wait until authentication state
     * has finished loading.
     */

    if (loading) {

        return (

            <div className="flex items-center justify-center h-screen">

                Loading...

            </div>

        );

    }


    /*
     * User must be authenticated.
     */

    if (!isAuthenticated) {

        return (
            <Navigate
                to="/login"
                replace
            />
        );

    }


    /*
     * When roles are supplied, make sure
     * the current user has permission.
     */

    if (
        roles.length > 0 &&
        !roles.includes(user?.role)
    ) {

        if (user?.role === "ADMIN") {

            return (
                <Navigate
                    to="/admin/dashboard"
                    replace
                />
            );

        }


        if (user?.role === "VOTER") {

            return (
                <Navigate
                    to="/voter/dashboard"
                    replace
                />
            );

        }


        return (
            <Navigate
                to="/login"
                replace
            />
        );

    }


    return children;

}