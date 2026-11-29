/* =============================================================================
 * src/pages/TodosPage.tsx — Todos page
 * =============================================================================
 *
 * @author Bill Chen
 * ===========================================================================
 */

import { useTodos } from "../hooks/useTodos.ts";
import Loading from "../components/common/Loading.tsx";
import ErrorMessage from "../components/common/ErrorMessage.tsx";
import TodoForm from "../components/todos/TodoForm.tsx";
import TodoList from "../components/todos/TodoList.tsx";
import TodoProgress from "../components/todos/TodoProgress.tsx";

export default function TodosPage() {
    const { todos, isLoading, error, clearError, createTodo, updateTodo, deleteTodo } = useTodos();

    return (
        <div style={{ padding: "2rem", maxWidth: "800px", margin: "0 auto" }}>
            <h1>My Todos</h1>

            {error && <ErrorMessage message={error} onDismiss={clearError} />}

            <TodoForm onCreate={async (title) => void (await createTodo({ title, completed: false }))} />

            {isLoading ? (
                <Loading message="Loading todos..." />
            ) : (
                <>
                    {todos.length > 0 && <TodoProgress todos={todos} />}
                    <TodoList
                        todos={todos}
                        onToggle={async (id, completed) => void (await updateTodo(id, { completed }))}
                        onRename={async (id, title) => void (await updateTodo(id, { title }))}
                        onDelete={deleteTodo}
                    />
                </>
            )}
        </div>
    );
}
