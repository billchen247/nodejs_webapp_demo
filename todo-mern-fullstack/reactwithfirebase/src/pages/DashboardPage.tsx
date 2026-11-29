/* =============================================================================
 * src/pages/DashboardPage.tsx — Dashboard / home page
 * =============================================================================
 *
 * @author Bill Chen
 * ===========================================================================
 */

import { Link } from "react-router";
import { useAuth } from "../hooks/useAuth.ts";
import { useTodos } from "../hooks/useTodos.ts";
import { useProjects } from "../hooks/useProjects.ts";
import Loading from "../components/common/Loading.tsx";
import ErrorMessage from "../components/common/ErrorMessage.tsx";
import DashboardSummary from "../components/layout/DashboardSummary.tsx";

export default function DashboardPage() {
    const { user, isLoading } = useAuth();

    if (isLoading) {
        return <Loading message="Checking your session..." />;
    }
    return user ? <UserDashboard /> : <GuestDashboard />;
}

function GuestDashboard() {
    return (
        <div style={{ padding: "2rem", maxWidth: "1000px", margin: "0 auto" }}>
            <h1>Welcome to Todo App</h1>
            <section
                data-testid="dashboard-guest"
                aria-label="Get started"
                style={{ padding: "1.5rem", border: "1px solid var(--color-border)", borderRadius: "8px" }}
            >
                <p>Organize your todos and projects in one place. Sign in to see your dashboard, or create an account to get started.</p>
                <div style={{ display: "flex", gap: "1rem" }}>
                    <Link to="/login">Sign in</Link>
                    <Link to="/register">Sign up</Link>
                </div>
            </section>
        </div>
    );
}

function UserDashboard() {
    const { user } = useAuth();
    const todosState = useTodos();
    const projectsState = useProjects();

    const completedTodos = todosState.todos.filter((t) => t.completed).length;
    const backend = (import.meta.env.VITE_BACKEND || "unknown").toUpperCase();
    const isLoading = todosState.isLoading || projectsState.isLoading;
    const error = todosState.error ?? projectsState.error;

    return (
        <div style={{ padding: "2rem", maxWidth: "1000px", margin: "0 auto" }}>
            <h1>Dashboard</h1>

            {user && (
                <section
                    data-testid="dashboard-user"
                    aria-label="Current user"
                    style={{ padding: "1.5rem", border: "1px solid var(--color-border)", borderRadius: "8px", marginBottom: "2rem" }}
                >
                    <h2>Welcome, {user.name}!</h2>
                    <p><strong>Email:</strong> {user.email}</p>
                    <p><strong>Backend:</strong> {backend}</p>
                </section>
            )}

            {error && (
                <ErrorMessage
                    message={error}
                    onDismiss={() => {
                        todosState.clearError();
                        projectsState.clearError();
                    }}
                />
            )}

            {isLoading ? (
                <Loading message="Loading your summary..." />
            ) : (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: "1.5rem", marginBottom: "2rem" }}>
                    <DashboardSummary
                        testId="dashboard-todos"
                        title="Todos"
                        count={todosState.todos.length}
                        caption={`${completedTodos} completed`}
                        linkTo="/todos"
                        linkLabel="View todos"
                    />
                    <DashboardSummary
                        testId="dashboard-projects"
                        title="Projects"
                        count={projectsState.projects.length}
                        caption="Total projects"
                        linkTo="/projects"
                        linkLabel="View projects"
                    />
                </div>
            )}

            <section aria-label="Account" style={{ display: "flex", gap: "1.5rem" }}>
                <Link to="/account">Account</Link>
                <Link to="/account/security">Security settings</Link>
            </section>
        </div>
    );
}
