
import { Navigate, Outlet } from "react-router-dom";

function ProtectedRoute({ requiredRole }) {
    const token = localStorage.getItem("token");
    const user = JSON.parse(localStorage.getItem("user") || "null");

    // Not logged in
    if (!token || !user) {
        return <Navigate to="/login" replace />;
    }

    // Wrong user role
    if (requiredRole && user.role !== requiredRole) {
        return <Navigate to="/" replace />;
    }

    return <Outlet />;
}

export default ProtectedRoute;
