/* =============================================================================
 * src/components/layout/Header.tsx — Application header with navigation
 * =============================================================================
 *
 * @author Bill Chen
 * ===========================================================================
 */

import { Link, useNavigate } from "react-router";
import { useAuth } from "../../app/AuthContext.tsx";

export default function Header() {
    const navigate = useNavigate();
    const { user, logout } = useAuth();

    const handleLogout = async () => {
        try {
            await logout();
            navigate("/login");
        } catch (err) {
            console.error("Logout failed:", err);
        }
    };

    return (
        <header style={{
            backgroundColor: "#f8f9fa",
            borderBottom: "1px solid #dee2e6",
            padding: "1rem",
        }}>
            <div style={{
                maxWidth: "1200px",
                margin: "0 auto",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
            }}>
                <Link to="/" style={{ textDecoration: "none", color: "#000" }}>
                    <h2 style={{ margin: 0 }}>📋 Todo App</h2>
                </Link>

                {!user && (
                    <nav aria-label="Guest" style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
                        <Link to="/login" style={{ textDecoration: "none", color: "#007bff" }}>
                            Sign in
                        </Link>
                        <Link to="/register" style={{ textDecoration: "none", color: "#007bff" }}>
                            Sign up
                        </Link>
                    </nav>
                )}

                {user && (
                    <nav style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
                        <Link to="/dashboard" style={{ textDecoration: "none", color: "#007bff" }}>
                            Dashboard
                        </Link>
                        <Link to="/todos" style={{ textDecoration: "none", color: "#007bff" }}>
                            Todos
                        </Link>
                        <Link to="/projects" style={{ textDecoration: "none", color: "#007bff" }}>
                            Projects
                        </Link>
                        <Link to="/account" style={{ textDecoration: "none", color: "#007bff" }}>
                            {user.name}
                        </Link>
                        <button
                            onClick={handleLogout}
                            style={{
                                backgroundColor: "#dc3545",
                                color: "white",
                                border: "none",
                                borderRadius: "4px",
                                padding: "0.5rem 1rem",
                                cursor: "pointer",
                            }}
                        >
                            Logout
                        </button>
                    </nav>
                )}
            </div>
        </header>
    );
}
