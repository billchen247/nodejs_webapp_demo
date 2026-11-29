/* =============================================================================
 * src/components/todos/TodoForm.tsx — Form for creating a todo
 * =============================================================================
 *
 * @author Bill Chen
 * ===========================================================================
 */

import { useState, type FormEvent } from "react";
import ErrorMessage from "../common/ErrorMessage.tsx";

interface TodoFormProps {
    onCreate: (title: string) => Promise<void>;
}

export default function TodoForm({ onCreate }: TodoFormProps) {
    const [title, setTitle] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        const trimmed = title.trim();
        if (!trimmed) {
            setError("Title is required.");
            return;
        }
        setIsSubmitting(true);
        setError(null);
        try {
            await onCreate(trimmed);
            setTitle("");
        } catch (err) {
            setError((err as Error).message);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <form
            onSubmit={handleSubmit}
            noValidate
            aria-label="Add todo"
            style={{ marginBottom: "2rem" }}
        >
            {error && <ErrorMessage message={error} onDismiss={() => setError(null)} />}
            <div style={{ display: "flex", gap: "1rem" }}>
                <label htmlFor="new-todo-title" style={{ position: "absolute", left: "-9999px" }}>
                    New todo title
                </label>
                <input
                    id="new-todo-title"
                    data-testid="todo-title-input"
                    type="text"
                    placeholder="What needs to be done?"
                    maxLength={200}
                    value={title}
                    disabled={isSubmitting}
                    onChange={(e) => setTitle(e.target.value)}
                    style={{ flex: 1, padding: "0.75rem" }}
                />
                <button type="submit" data-testid="add-todo" disabled={isSubmitting}>
                    {isSubmitting ? "Adding..." : "Add Todo"}
                </button>
            </div>
        </form>
    );
}
