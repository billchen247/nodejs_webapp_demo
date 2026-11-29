/* =============================================================================
 * src/components/projects/ProjectDetails.tsx — View/edit/delete one project
 * =============================================================================
 *
 * @author Bill Chen
 * ===========================================================================
 */

import { useState } from "react";
import type { Project } from "../../domain/types/index.ts";
import ErrorMessage from "../common/ErrorMessage.tsx";
import ProjectForm, { type ProjectFormValues } from "./ProjectForm.tsx";

interface ProjectDetailsProps {
    project: Project;
    onUpdate: (values: ProjectFormValues) => Promise<void>;
    onDelete: () => Promise<void>;
    onBack: () => void;
}

export default function ProjectDetails({ project, onUpdate, onDelete, onBack }: ProjectDetailsProps) {
    const [isEditing, setIsEditing] = useState(false);
    const [isConfirming, setIsConfirming] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleUpdate = async (values: ProjectFormValues) => {
        await onUpdate(values);
        setIsEditing(false);
    };

    const handleDelete = async () => {
        setIsDeleting(true);
        setError(null);
        try {
            await onDelete();
        } catch (err) {
            setError((err as Error).message);
            setIsDeleting(false);
        }
    };

    if (isEditing) {
        return (
            <section aria-label="Edit project">
                <h1>Edit Project</h1>
                <ProjectForm
                    initialValues={{ name: project.name, description: project.description }}
                    submitLabel="Save Changes"
                    submittingLabel="Saving..."
                    onSubmit={handleUpdate}
                    onCancel={() => setIsEditing(false)}
                />
            </section>
        );
    }

    return (
        <section aria-label="Project details" data-testid="project-details">
            <h1 data-testid="project-details-name">{project.name}</h1>
            <p data-testid="project-details-description">
                {project.description || <em>No description</em>}
            </p>
            <p style={{ color: "#666", fontSize: "0.9rem" }}>
                Created {new Date(project.createdAt).toLocaleString()} · Updated{" "}
                {new Date(project.updatedAt).toLocaleString()}
            </p>

            {error && <ErrorMessage message={error} onDismiss={() => setError(null)} />}

            <div style={{ display: "flex", gap: "1rem", marginTop: "1.5rem" }}>
                <button type="button" data-testid="project-edit" onClick={() => setIsEditing(true)}>
                    Edit
                </button>
                <button type="button" className="secondary" onClick={onBack}>
                    Back
                </button>
                {!isConfirming && (
                    <button
                        type="button"
                        className="danger"
                        data-testid="project-delete"
                        onClick={() => setIsConfirming(true)}
                    >
                        Delete
                    </button>
                )}
            </div>

            {isConfirming && (
                <div role="alertdialog" aria-label="Confirm delete" style={{ marginTop: "1rem" }}>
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
        </section>
    );
}
