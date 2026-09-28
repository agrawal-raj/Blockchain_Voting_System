import ProtectedRoute from "./ProtectedRoute";


export default function VoterRoute({ children }) {

    return (

        <ProtectedRoute roles={["VOTER"]}>

            {children}

        </ProtectedRoute>

    );

}