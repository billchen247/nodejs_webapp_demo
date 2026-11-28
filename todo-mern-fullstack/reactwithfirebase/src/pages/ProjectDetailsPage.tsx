/* =============================================================================
 * src/pages/ProjectDetailsPage.tsx — Project details page
 * =============================================================================
 *
 * @author Bill Chen
 * ===========================================================================
 */

import { useParams, useNavigate } from "react-router";
import { useEffect, useState } from "react";
import type { Project } from "../domain/types/index.ts";
import { useAuth } from "../app/AuthContext.tsx";

export default function ProjectDetailsPage() {
    const { projectId } = useParams<{ projectId: string }>();
    const navigate = useNavigate();
    const { services } = useAuth();
    const [project, setProject] = useState<Project | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (!projectId) return;

        const loadProject = async () => {
            setIsLoading(true);
            setError(null);
            try {
                const p = await services.projects.getProject(projectId);
                setProject(p);
                setName(p.name);
                setDescription(p.description);
            } catch (err) {
                setError((err as Error).message);
            } finally {
                setIsLoading(false);
            }
        };

        loadProject();
    }, [projectId, services]);

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!projectId || !name.trim()) return;

        setIsSaving(true);
        try {
            await services.projects.updateProject(projectId, { name, description });
            navigate("/projects");
        } catch (err) {
            setError((err as Error).message);
        } finally {
            setIsSaving(false);
        }
    };

    if (isLoading) return <div className="loading">Loading project...</div>;
    if (error) return <div className="error">{error}</div>;
    if (!project) return <div className="error">Project not found</div>;

    return (
        <div style={{ padding: "2rem", maxWidth: "600px", margin: "0 auto" }}>
            <h1>Project Details</h1>
            <form onSubmit={handleSave}>
                <div style={{ marginBottom: "1rem" }}>
                    <label htmlFor="name">Name</label>
                    <input
                        id="name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        style={{ width: "100%", display: "block", marginTop: "0.5rem" }}
                    />
                </div>
                <div style={{ marginBottom: "1rem" }}>
                    <label htmlFor="desc">Description</label>
                    <textarea
                        id="desc"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        style={{
                            width: "100%",
                            display: "block",
                            marginTop: "0.5rem",
                            minHeight: "100px",
                        }}
                    />
                </div>
                <div style={{ display: "flex", gap: "1rem" }}>
                    <button type="submit" disabled={isSaving}>
                        {isSaving ? "Saving..." : "Save Changes"}
                    </button>
                    <button
                        type="button"
                        className="secondary"
                        onClick={() => navigate("/projects")}
                    >
                        Back
                    </button>
                </div>
            </form>
        </div>
    );
}
