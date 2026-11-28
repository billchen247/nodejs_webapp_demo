/* =============================================================================
 * src/pages/ProjectsPage.tsx — Projects page
 * =============================================================================
 *
 * @author Bill Chen
 * ===========================================================================
 */

import { useState } from "react";
import { Link } from "react-router";
import { useProjects } from "../hooks/useProjects.ts";

export default function ProjectsPage() {
    const { projects, isLoading, error, createProject, deleteProject } = useProjects();
    const [newName, setNewName] = useState("");
    const [newDescription, setNewDescription] = useState("");
    const [isCreating, setIsCreating] = useState(false);

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newName.trim()) return;

        setIsCreating(true);
        try {
            await createProject({ name: newName, description: newDescription });
            setNewName("");
            setNewDescription("");
        } catch (err) {
            console.error(err);
        } finally {
            setIsCreating(false);
        }
    };

    if (isLoading) return <div className="loading">Loading projects...</div>;

    return (
        <div style={{ padding: "2rem", maxWidth: "800px", margin: "0 auto" }}>
            <h1>My Projects</h1>
            {error && <div className="error">{error}</div>}

            <form onSubmit={handleCreate} style={{ marginBottom: "2rem" }}>
                <div style={{ marginBottom: "1rem" }}>
                    <input
                        type="text"
                        placeholder="Project name..."
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        style={{ width: "100%" }}
                    />
                </div>
                <div style={{ marginBottom: "1rem" }}>
                    <textarea
                        placeholder="Description (optional)"
                        value={newDescription}
                        onChange={(e) => setNewDescription(e.target.value)}
                        style={{ width: "100%", minHeight: "80px" }}
                    />
                </div>
                <button type="submit" disabled={isCreating || !newName.trim()}>
                    {isCreating ? "Creating..." : "Create Project"}
                </button>
            </form>

            {projects.length === 0 ? (
                <div className="empty">No projects yet. Create one above!</div>
            ) : (
                <ul style={{ listStyle: "none" }}>
                    {projects.map((project) => (
                        <li
                            key={project.id}
                            style={{
                                padding: "1rem",
                                border: `1px solid var(--color-border)`,
                                borderRadius: "4px",
                                marginBottom: "0.5rem",
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                            }}
                        >
                            <div>
                                <h3>
                                    <Link to={`/projects/${project.id}`}>{project.name}</Link>
                                </h3>
                                {project.description && <p>{project.description}</p>}
                            </div>
                            <button
                                className="danger"
                                onClick={() => deleteProject(project.id)}
                            >
                                Delete
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
