/* =============================================================================
 * src/components/projects/ProjectForm.tsx — Create/edit form for a project
 * =============================================================================
 *
 * @author Bill Chen
 * ===========================================================================
 */

import { useState, type FormEvent } from "react";
import ErrorMessage from "../common/ErrorMessage.tsx";

export interface ProjectFormValues {
    name: string;
    description: string;
}

interface ProjectFormProps {
    initialValues?: ProjectFormValues;
    submitLabel: string;
    submittingLabel: string;
    resetOnSuccess?: boolean;
    onSubmit: (values: ProjectFormValues) => Promise<void>;
    onCancel?: () => void;
}

export default function ProjectForm({
    initialValues = { name: "", description: "" },
    submitLabel,
    submittingLabel,
    resetOnSuccess = false,
    onSubmit,
    onCancel,
}: ProjectFormProps) {
    const [name, setName] = useState(initialValues.name);
    const [description, setDescription] = useState(initialValues.description);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        const trimmedName = name.trim();
        if (!trimmedName) {
            setError("Project name is required.");
            return;
        }
        setIsSubmitting(true);
        setError(null);
        try {
            await onSubmit({ name: trimmedName, description: description.trim() });
            if (resetOnSuccess) {
                setName("");
                setDescription("");
            }
        } catch (err) {
            setError((err as Error).message);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} noValidate aria-label={submitLabel} style={{ marginBottom: "2rem" }}>
            {error && <ErrorMessage message={error} onDismiss={() => setError(null)} />}
            <div style={{ marginBottom: "1rem" }}>
                <label htmlFor="project-name">Name</label>
                <input
                    id="project-name"
                    data-testid="project-name-input"
                    type="text"
                    maxLength={120}
                    value={name}
                    disabled={isSubmitting}
                    onChange={(e) => setName(e.target.value)}
                    style={{ width: "100%", display: "block", marginTop: "0.25rem" }}
                />
            </div>
            <div style={{ marginBottom: "1rem" }}>
                <label htmlFor="project-description">Description (optional)</label>
                <textarea
                    id="project-description"
                    data-testid="project-description-input"
                    maxLength={1000}
                    value={description}
                    disabled={isSubmitting}
                    onChange={(e) => setDescription(e.target.value)}
                    style={{ width: "100%", display: "block", marginTop: "0.25rem", minHeight: "80px" }}
                />
            </div>
            <div style={{ display: "flex", gap: "1rem" }}>
                <button type="submit" data-testid="project-submit" disabled={isSubmitting}>
                    {isSubmitting ? submittingLabel : submitLabel}
                </button>
                {onCancel && (
                    <button type="button" className="secondary" disabled={isSubmitting} onClick={onCancel}>
                        Cancel
                    </button>
                )}
            </div>
        </form>
    );
}
