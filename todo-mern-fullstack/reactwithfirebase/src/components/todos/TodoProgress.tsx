/* =============================================================================
 * src/components/todos/TodoProgress.tsx — "X of Y completed" summary
 * =============================================================================
 *
 * @author Bill Chen
 * ===========================================================================
 */

import type { Todo } from "../../domain/types/index.ts";

interface TodoProgressProps {
    todos: Todo[];
}

export default function TodoProgress({ todos }: TodoProgressProps) {
    const completed = todos.filter((t) => t.completed).length;
    const percent = todos.length === 0 ? 0 : Math.round((completed / todos.length) * 100);

    return (
        <div
            data-testid="todo-progress"
            style={{
                marginBottom: "1rem",
                padding: "1rem",
                backgroundColor: "#e3f2fd",
                borderRadius: "4px",
                textAlign: "center",
                color: "#1565c0",
            }}
        >
            <strong>{completed}</strong> of <strong>{todos.length}</strong> todos completed ({percent}%)
            <progress
                value={completed}
                max={Math.max(todos.length, 1)}
                aria-label="Todo completion"
                style={{ display: "block", width: "100%", marginTop: "0.5rem" }}
            />
        </div>
    );
}
