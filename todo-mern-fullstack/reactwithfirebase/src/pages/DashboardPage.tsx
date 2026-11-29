/* =============================================================================
 * src/pages/DashboardPage.tsx — Dashboard / home page
 * =============================================================================
 *
 * @author Bill Chen
 * ===========================================================================
 */

import { Link } from "react-router";
import { useAuth } from "../app/AuthContext.tsx";
import { useTodos } from "../hooks/useTodos.ts";
import { useProjects } from "../hooks/useProjects.ts";

export default function DashboardPage() {
    const { user, services } = useAuth();
    const { todos } = useTodos();
    const { projects } = useProjects();

    const completedTodos = todos.filter((t) => t.completed).length;
    const backend = import.meta.env.VITE_BACKEND || "unknown";

    return (
        <div style={{ padding: "2rem", maxWidth: "1000px", margin: "0 auto" }}>
            <h1>📊 Dashboard</h1>

            {user && (
                <div style={{
                    backgroundColor: "#e3f2fd",
                    padding: "1.5rem",
                    borderRadius: "8px",
                    marginBottom: "2rem",
                    border: "1px solid #90caf9",
                }}>
                    <h2>Welcome, {user.name}!</h2>
                    <p><strong>Email:</strong> {user.email}</p>
                    <p><strong>Backend:</strong> {backend.toUpperCase()}</p>
                    {user.createdAt && (
                        <p><strong>Member since:</strong> {new Date(user.createdAt).toLocaleDateString()}</p>
                    )}
                </div>
            )}

            <div style={{ marginBottom: "2rem" }}>
                <h2>Overview</h2>
                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
                        gap: "1.5rem",
                    }}
                >
                    <div
                        style={{
                            padding: "1.5rem",
                            border: "1px solid #ddd",
                            borderRadius: "8px",
                            backgroundColor: "#f5f5f5",
                        }}
                    >
                        <h3>📝 Todos</h3>
                        <p style={{ fontSize: "2.5rem", fontWeight: "bold", margin: "0.5rem 0" }}>
                            {todos.length}
                        </p>
                        <p style={{ color: "#666", margin: "0.5rem 0" }}>
                            {completedTodos} completed ({todos.length > 0 ? Math.round((completedTodos / todos.length) * 100) : 0}%)
                        </p>
                        <Link to="/todos">
                            <button style={{
                                width: "100%",
                                marginTop: "1rem",
                                padding: "0.75rem",
                                backgroundColor: "#007bff",
                                color: "white",
                                border: "none",
                                borderRadius: "4px",
                                cursor: "pointer",
                                fontSize: "1rem",
                            }}>
                                View Todos
                            </button>
                        </Link>
                    </div>

                    <div
                        style={{
                            padding: "1.5rem",
                            border: "1px solid #ddd",
                            borderRadius: "8px",
                            backgroundColor: "#f5f5f5",
                        }}
                    >
                        <h3>📂 Projects</h3>
                        <p style={{ fontSize: "2.5rem", fontWeight: "bold", margin: "0.5rem 0" }}>
                            {projects.length}
                        </p>
                        <p style={{ color: "#666", margin: "0.5rem 0" }}>
                            Active projects
                        </p>
                        <Link to="/projects">
                            <button style={{
                                width: "100%",
                                marginTop: "1rem",
                                padding: "0.75rem",
                                backgroundColor: "#28a745",
                                color: "white",
                                border: "none",
                                borderRadius: "4px",
                                cursor: "pointer",
                                fontSize: "1rem",
                            }}>
                                View Projects
                            </button>
                        </Link>
                    </div>
                </div>
            </div>

            <div style={{
                backgroundColor: "#f9f9f9",
                padding: "1.5rem",
                borderRadius: "8px",
                border: "1px solid #ddd",
            }}>
                <h2>⚙️ Settings</h2>
                <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
                    <Link to="/account">
                        <button style={{
                            padding: "0.75rem 1.5rem",
                            backgroundColor: "#6c757d",
                            color: "white",
                            border: "none",
                            borderRadius: "4px",
                            cursor: "pointer",
                            fontSize: "1rem",
                        }}>
                            👤 Account
                        </button>
                    </Link>
                    <Link to="/account/security">
                        <button style={{
                            padding: "0.75rem 1.5rem",
                            backgroundColor: "#fd7e14",
                            color: "white",
                            border: "none",
                            borderRadius: "4px",
                            cursor: "pointer",
                            fontSize: "1rem",
                        }}>
                            🔐 Security
                        </button>
                    </Link>
                    {services.capabilities.supportsMfa && (
                        <Link to="/account/security">
                            <button style={{
                                padding: "0.75rem 1.5rem",
                                backgroundColor: "#dc3545",
                                color: "white",
                                border: "none",
                                borderRadius: "4px",
                                cursor: "pointer",
                                fontSize: "1rem",
                            }}>
                                🔑 2FA
                            </button>
                        </Link>
                    )}
                </div>
            </div>
        </div>
    );
}
