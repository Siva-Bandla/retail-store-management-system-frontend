import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function ProtectedRoute({ children, requiredRole }) {
    const auth = useAuth();
    const user = auth?.user;
    const loading = auth?.loading;

    const hasRequiredRole = () => {
        if (!requiredRole) return true;
        if (!user) return false;
        if (requiredRole === "ADMIN") {
            return (
                user.isAdmin ||
                user.role === "ADMIN" ||
                user.role === "ROLE_ADMIN" ||
                (Array.isArray(user.roles) && user.roles.includes("ADMIN")) ||
                (Array.isArray(user.roles) && user.roles.includes("ROLE_ADMIN"))
            );
        }
        return false;
    };

    if (loading) return <p>Loading...</p>;

    if (!user) {
        return <Navigate to="/login" />;
    }

    if (!hasRequiredRole()) {
        return <Navigate to="/" />;
    }

    return children;
}

export default ProtectedRoute;