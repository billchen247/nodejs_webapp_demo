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

    return (
        <div style={{ padding: "2rem", maxWidth: "1000px", margin: "0 auto" }}>
            <h1>Dashboard</h1>
            {user && (
                <>
                    <p>Welcome, {user.name}!</p>
                    <p>Email: {user.email}</p>
                    <p>Provider: {import.meta.env.VITE_BACKEND}</p>
                </>
            )}

            <div
                style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                    gap: "1rem",
                    margin: "2rem 0",
                }}
            >
                <div
                    style={{
                        padding: "1rem",
                        border: `1px solid var(--color-border)`,
                        borderRadius: "4px",
                    }}
                >
                    <h3>Todos</h3>
                    <p style={{ fontSize: "2rem", fontWeight: "bold" }}>{todos.length}</p>
                    <p>{completedTodos} completed</p>
                    <Link to="/todos">
                        <button style={{ width: "100%" }}>View Todos</button>
                    </Link>
                </div>

                <div
                    style={{
                        padding: "1rem",
                        border: `1px solid var(--color-border)`,
                        borderRadius: "4px",
                    }}
                >
                    <h3>Projects</h3>
                    <p style={{ fontSize: "2rem", fontWeight: "bold" }}>{projects.length}</p>
                    <Link to="/projects">
                        <button style={{ width: "100%" }}>View Projects</button>
                    </Link>
                </div>
            </div>

            <div style={{ marginTop: "2rem" }}>
                <h2>Settings</h2>
                <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
                    <Link to="/account">
                        <button>Account</button>
                    </Link>
                    <Link to="/account/security">
                        <button>Security</button>
                    </Link>
                    {services.capabilities.supportsMfa && (
                        <Link to="/account/security/mfa">
                            <button>MFA Settings</button>
                        </Link>
                    )}
                </div>
            </div>
        </div>
    );
}
