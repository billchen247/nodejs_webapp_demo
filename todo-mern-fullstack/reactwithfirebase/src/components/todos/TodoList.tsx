/* =============================================================================
 * src/components/todos/TodoList.tsx — List of todos with an empty state
 * =============================================================================
 *
 * @author Bill Chen
 * ===========================================================================
 */

import type { Todo } from "../../domain/types/index.ts";
import EmptyState from "../common/EmptyState.tsx";
import TodoItem from "./TodoItem.tsx";

interface TodoListProps {
    todos: Todo[];
    onToggle: (id: string, completed: boolean) => Promise<void>;
    onRename: (id: string, title: string) => Promise<void>;
    onDelete: (id: string) => Promise<void>;
}

export default function TodoList({ todos, onToggle, onRename, onDelete }: TodoListProps) {
    if (todos.length === 0) {
        return (
            <EmptyState
                icon="✨"
                title="No todos yet"
                description="Create your first todo above to get started!"
            />
        );
    }

    return (
        <ul data-testid="todo-list" style={{ listStyle: "none", padding: 0 }}>
            {todos.map((todo) => (
                <TodoItem
                    key={todo.id}
                    todo={todo}
                    onToggle={onToggle}
                    onRename={onRename}
                    onDelete={onDelete}
                />
            ))}
        </ul>
    );
}
