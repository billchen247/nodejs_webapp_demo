import { Navigate } from "react-router";
import { useAuth } from "../../app/AuthContext.tsx";

interface PublicOnlyRouteProps {
    children: React.ReactNode;
}

export default function PublicOnlyRoute({ children }: PublicOnlyRouteProps) {
    const { isAuthenticated, isLoading } = useAuth();

    if (isLoading) {
        return <div className="loading">Loading...</div>;
    }

    return !isAuthenticated ? <>{children}</> : <Navigate to="/dashboard" replace />;
}
