/* =============================================================================
 * src/components/todos/TodoItem.tsx — One todo row (toggle, rename, delete)
 * =============================================================================
 *
 * @author Bill Chen
 * ===========================================================================
 */

import { useState, type FormEvent } from "react";
import type { Todo } from "../../domain/types/index.ts";

interface TodoItemProps {
    todo: Todo;
    onToggle: (id: string, completed: boolean) => Promise<void>;
    onRename: (id: string, title: string) => Promise<void>;
    onDelete: (id: string) => Promise<void>;
}

export default function TodoItem({ todo, onToggle, onRename, onDelete }: TodoItemProps) {
    const [isEditing, setIsEditing] = useState(false);
    const [draft, setDraft] = useState(todo.title);
    const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
    const [isBusy, setIsBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const run = async (action: () => Promise<void>): Promise<boolean> => {
        setIsBusy(true);
        setError(null);
        try {
            await action();
            return true;
        } catch (err) {
            setError((err as Error).message);
            return false;
        } finally {
            setIsBusy(false);
        }
    };

    const handleSave = async (e: FormEvent) => {
        e.preventDefault();
        const trimmed = draft.trim();
        if (!trimmed) {
            setError("Title is required.");
            return;
        }
        if (trimmed === todo.title) {
            setIsEditing(false);
            return;
        }
        if (await run(() => onRename(todo.id, trimmed))) setIsEditing(false);
    };

    return (
        <li
            data-testid="todo-item"
            style={{
                padding: "1rem",
                border: "1px solid var(--color-border)",
                borderRadius: "4px",
                marginBottom: "0.75rem",
                opacity: todo.completed ? 0.75 : 1,
            }}
        >
            <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                <input
                    type="checkbox"
                    data-testid="todo-toggle"
                    aria-label={`Mark "${todo.title}" as ${todo.completed ? "incomplete" : "complete"}`}
                    checked={todo.completed}
                    disabled={isBusy}
                    onChange={(e) => void run(() => onToggle(todo.id, e.target.checked))}
                    style={{ width: "20px", height: "20px" }}
                />

                {isEditing ? (
                    <form onSubmit={handleSave} noValidate style={{ flex: 1, display: "flex", gap: "0.5rem" }}>
                        <label htmlFor={`edit-${todo.id}`} style={{ position: "absolute", left: "-9999px" }}>
                            Edit todo title
                        </label>
                        <input
                            id={`edit-${todo.id}`}
                            data-testid="todo-edit-input"
                            type="text"
                            maxLength={200}
                            value={draft}
                            disabled={isBusy}
                            onChange={(e) => setDraft(e.target.value)}
                            style={{ flex: 1 }}
                            autoFocus
                        />
                        <button type="submit" data-testid="todo-save" disabled={isBusy}>
                            {isBusy ? "Saving..." : "Save"}
                        </button>
                        <button
                            type="button"
                            className="secondary"
                            disabled={isBusy}
                            onClick={() => {
                                setIsEditing(false);
                                setDraft(todo.title);
                                setError(null);
                            }}
                        >
                            Cancel
                        </button>
                    </form>
                ) : (
                    <span
                        data-testid="todo-title"
                        style={{
                            flex: 1,
                            textDecoration: todo.completed ? "line-through" : "none",
                        }}
                    >
                        {todo.title}
                    </span>
                )}

                {!isEditing && !isConfirmingDelete && (
                    <>
                        <button
                            type="button"
                            className="secondary"
                            data-testid="todo-edit"
                            disabled={isBusy}
                            onClick={() => {
                                setDraft(todo.title);
                                setIsEditing(true);
                            }}
                        >
                            Edit
                        </button>
                        <button
                            type="button"
                            className="danger"
                            data-testid="todo-delete"
                            disabled={isBusy}
                            onClick={() => setIsConfirmingDelete(true)}
                        >
                            Delete
                        </button>
                    </>
                )}
            </div>

            {isConfirmingDelete && (
                <div role="alertdialog" aria-label="Confirm delete" style={{ marginTop: "0.75rem" }}>
                    <span>Delete this todo?</span>{" "}
                    <button
                        type="button"
                        className="danger"
                        data-testid="todo-delete-confirm"
                        disabled={isBusy}
                        onClick={() => void run(() => onDelete(todo.id))}
                    >
                        {isBusy ? "Deleting..." : "Confirm delete"}
                    </button>{" "}
                    <button
                        type="button"
                        className="secondary"
                        disabled={isBusy}
                        onClick={() => setIsConfirmingDelete(false)}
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
