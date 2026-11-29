/* =============================================================================
 * src/components/projects/ProjectCard.tsx — One project row in the list
 * =============================================================================
 *
 * @author Bill Chen
 * ===========================================================================
 */

import { useState } from "react";
import { Link } from "react-router";
import type { Project } from "../../domain/types/index.ts";

interface ProjectCardProps {
    project: Project;
    onDelete: (id: string) => Promise<void>;
}

export default function ProjectCard({ project, onDelete }: ProjectCardProps) {
    const [isConfirming, setIsConfirming] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleDelete = async () => {
        setIsDeleting(true);
        setError(null);
        try {
            await onDelete(project.id);
        } catch (err) {
            setError((err as Error).message);
            setIsDeleting(false);
        }
    };

    return (
        <li
            data-testid="project-card"
            style={{
                padding: "1rem",
                border: "1px solid var(--color-border)",
                borderRadius: "4px",
                marginBottom: "0.75rem",
            }}
        >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "1rem" }}>
                <div>
                    <h3>
                        <Link to={`/projects/${project.id}`} data-testid="project-link">
                            {project.name}
                        </Link>
                    </h3>
                    {project.description && <p>{project.description}</p>}
                </div>
                {!isConfirming && (
                    <button
                        type="button"
                        className="danger"
                        data-testid="project-delete"
                        aria-label={`Delete project ${project.name}`}
                        onClick={() => setIsConfirming(true)}
                    >
                        Delete
                    </button>
                )}
            </div>
            {isConfirming && (
                <div role="alertdialog" aria-label="Confirm delete" style={{ marginTop: "0.75rem" }}>
                    <span>Delete this project?</span>{" "}
                    <button
                        type="button"
                        className="danger"
                        data-testid="project-delete-confirm"
                        disabled={isDeleting}
                        onClick={() => void handleDelete()}
                    >
                        {isDeleting ? "Deleting..." : "Confirm delete"}
                    </button>{" "}
                    <button
                        type="button"
                        className="secondary"
                        disabled={isDeleting}
                        onClick={() => setIsConfirming(false)}
                    >
                        Cancel
                    </button>
                </div>
            )}
            {error && (
                <p role="alert" style={{ color: "var(--color-danger)", marginTop: "0.5rem" }}>
                    {error}
                </p>
            )}
        </li>
    );
}
