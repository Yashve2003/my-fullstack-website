
import { Navigate, Outlet } from "react-router-dom";

function ProtectedAdminRoute() {
    const token = localStorage.getItem("token");

    let user = null;

    try {
        user = JSON.parse(localStorage.getItem("user"));
    } catch (error) {
        user = null;
    }

    // User must be logged in
    if (!token || !user) {
        return <Navigate to="/login" replace />;
    }

    // Only admins can access dashboard
    if (user.role !== "admin") {
        return <Navigate to="/" replace />;
    }

    return <Outlet />;
}

export default ProtectedAdminRoute;
