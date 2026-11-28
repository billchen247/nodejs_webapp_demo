/* =============================================================================
 * src/pages/TodosPage.tsx — Todos page
 * =============================================================================
 *
 * @author Bill Chen
 * ===========================================================================
 */

import { useState } from "react";
import { useTodos } from "../hooks/useTodos.ts";

export default function TodosPage() {
    const { todos, isLoading, error, createTodo, updateTodo, deleteTodo } = useTodos();
    const [newTitle, setNewTitle] = useState("");
    const [isCreating, setIsCreating] = useState(false);

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newTitle.trim()) return;

        setIsCreating(true);
        try {
            await createTodo({ title: newTitle, completed: false });
            setNewTitle("");
        } catch (err) {
            console.error(err);
        } finally {
            setIsCreating(false);
        }
    };

    if (isLoading) return <div className="loading">Loading todos...</div>;

    return (
        <div style={{ padding: "2rem", maxWidth: "800px", margin: "0 auto" }}>
            <h1>My Todos</h1>
            {error && <div className="error">{error}</div>}

            <form onSubmit={handleCreate} style={{ marginBottom: "2rem" }}>
                <div style={{ display: "flex", gap: "1rem" }}>
                    <input
                        type="text"
                        placeholder="New todo..."
                        value={newTitle}
                        onChange={(e) => setNewTitle(e.target.value)}
                        style={{ flex: 1 }}
                    />
                    <button type="submit" disabled={isCreating || !newTitle.trim()}>
                        {isCreating ? "Adding..." : "Add"}
                    </button>
                </div>
            </form>

            {todos.length === 0 ? (
                <div className="empty">No todos yet. Create one above!</div>
            ) : (
                <ul style={{ listStyle: "none" }}>
                    {todos.map((todo) => (
                        <li
                            key={todo.id}
                            style={{
                                padding: "1rem",
                                border: `1px solid var(--color-border)`,
                                borderRadius: "4px",
                                marginBottom: "0.5rem",
                                display: "flex",
                                alignItems: "center",
                                gap: "1rem",
                            }}
                        >
                            <input
                                type="checkbox"
                                checked={todo.completed}
                                onChange={(e) =>
                                    updateTodo(todo.id, { completed: e.target.checked })
                                }
                                style={{ width: "20px", height: "20px" }}
                            />
                            <span
                                style={{
                                    flex: 1,
                                    textDecoration: todo.completed ? "line-through" : "none",
                                    opacity: todo.completed ? 0.6 : 1,
                                }}
                            >
                                {todo.title}
                            </span>
                            <button
                                className="danger"
                                onClick={() => deleteTodo(todo.id)}
                                style={{ padding: "0.25rem 0.5rem" }}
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
