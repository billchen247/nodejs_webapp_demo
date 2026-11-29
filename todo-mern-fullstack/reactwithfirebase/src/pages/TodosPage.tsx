/* =============================================================================
 * src/pages/TodosPage.tsx — Todos page
 * =============================================================================
 *
 * @author Bill Chen
 * ===========================================================================
 */

import { useState } from "react";
import { useTodos } from "../hooks/useTodos.ts";
import Loading from "../components/common/Loading.tsx";
import ErrorMessage from "../components/common/ErrorMessage.tsx";
import EmptyState from "../components/common/EmptyState.tsx";

export default function TodosPage() {
    const { todos, isLoading, error, createTodo, updateTodo, deleteTodo } = useTodos();
    const [newTitle, setNewTitle] = useState("");
    const [isCreating, setIsCreating] = useState(false);
    const [displayError, setDisplayError] = useState<string | null>(null);

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newTitle.trim()) return;

        setIsCreating(true);
        setDisplayError(null);
        try {
            await createTodo({ title: newTitle, completed: false });
            setNewTitle("");
        } catch (err) {
            setDisplayError((err as Error).message);
        } finally {
            setIsCreating(false);
        }
    };

    if (isLoading) return <Loading message="Loading todos..." />;

    const completedCount = todos.filter((t) => t.completed).length;

    return (
        <div style={{ padding: "2rem", maxWidth: "800px", margin: "0 auto" }}>
            <h1>📝 My Todos</h1>

            {error && (
                <ErrorMessage
                    message={error}
                    onDismiss={() => setDisplayError(null)}
                />
            )}

            {displayError && (
                <ErrorMessage
                    message={displayError}
                    onDismiss={() => setDisplayError(null)}
                />
            )}

            <div style={{
                backgroundColor: "#f9f9f9",
                padding: "1.5rem",
                borderRadius: "8px",
                marginBottom: "2rem",
                border: "1px solid #ddd",
            }}>
                <form onSubmit={handleCreate}>
                    <div style={{ display: "flex", gap: "1rem" }}>
                        <input
                            type="text"
                            placeholder="What needs to be done?..."
                            value={newTitle}
                            onChange={(e) => setNewTitle(e.target.value)}
                            style={{
                                flex: 1,
                                padding: "0.75rem",
                                border: "1px solid #ddd",
                                borderRadius: "4px",
                                fontSize: "1rem",
                            }}
                        />
                        <button
                            type="submit"
                            disabled={isCreating || !newTitle.trim()}
                            style={{
                                padding: "0.75rem 1.5rem",
                                backgroundColor: "#007bff",
                                color: "white",
                                border: "none",
                                borderRadius: "4px",
                                cursor: isCreating || !newTitle.trim() ? "not-allowed" : "pointer",
                                fontSize: "1rem",
                                opacity: isCreating || !newTitle.trim() ? 0.7 : 1,
                            }}
                        >
                            {isCreating ? "Adding..." : "Add Todo"}
                        </button>
                    </div>
                </form>
            </div>

            {todos.length === 0 ? (
                <EmptyState
                    icon="✨"
                    title="No todos yet"
                    description="Create your first todo above to get started!"
                />
            ) : (
                <>
                    <div style={{
                        marginBottom: "1rem",
                        padding: "1rem",
                        backgroundColor: "#e3f2fd",
                        borderRadius: "4px",
                        textAlign: "center",
                        color: "#1565c0",
                    }}>
                        <strong>{completedCount}</strong> of <strong>{todos.length}</strong> todos completed ({Math.round((completedCount / todos.length) * 100)}%)
                    </div>
                    <ul style={{ listStyle: "none", padding: 0 }}>
                        {todos.map((todo) => (
                            <li
                                key={todo.id}
                                style={{
                                    padding: "1rem",
                                    border: "1px solid #ddd",
                                    borderRadius: "4px",
                                    marginBottom: "0.75rem",
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "1rem",
                                    backgroundColor: todo.completed ? "#f5f5f5" : "white",
                                }}
                            >
                                <input
                                    type="checkbox"
                                    checked={todo.completed}
                                    onChange={(e) =>
                                        updateTodo(todo.id, { completed: e.target.checked })
                                    }
                                    style={{ width: "20px", height: "20px", cursor: "pointer" }}
                                />
                                <span
                                    style={{
                                        flex: 1,
                                        textDecoration: todo.completed ? "line-through" : "none",
                                        color: todo.completed ? "#999" : "inherit",
                                        fontSize: "1rem",
                                    }}
                                >
                                    {todo.title}
                                </span>
                                {todo.createdAt && (
                                    <span style={{ fontSize: "0.85rem", color: "#999" }}>
                                        {new Date(todo.createdAt).toLocaleDateString()}
                                    </span>
                                )}
                                <button
                                    onClick={() => deleteTodo(todo.id)}
                                    style={{
                                        padding: "0.5rem 1rem",
                                        backgroundColor: "#dc3545",
                                        color: "white",
                                        border: "none",
                                        borderRadius: "4px",
                                        cursor: "pointer",
                                        fontSize: "0.9rem",
                                    }}
                                >
                                    Delete
                                </button>
                            </li>
                        ))}
                    </ul>
                </>
            )}
        </div>
    );
}
