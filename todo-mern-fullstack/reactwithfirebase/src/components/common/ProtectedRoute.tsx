/* =============================================================================
 * src/components/common/ProtectedRoute.tsx — Protected route wrapper
 * =============================================================================
 *
 * @author Bill Chen
 * ===========================================================================
 */

import { Navigate } from "react-router";
import { useAuth } from "../../app/AuthContext.tsx";

interface ProtectedRouteProps {
    children: React.ReactNode;
}

export default function ProtectedRoute({ children }: ProtectedRouteProps) {
    const { user, isLoading } = useAuth();

    if (isLoading) {
        return <div style={{ textAlign: "center", padding: "2rem" }}>Loading...</div>;
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    return <>{children}</>;
}
