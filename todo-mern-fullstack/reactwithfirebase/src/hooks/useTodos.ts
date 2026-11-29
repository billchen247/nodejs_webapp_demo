/* =============================================================================
 * src/hooks/useTodos.ts — Todo CRUD hook (depends only on the TodoRepository)
 * =============================================================================
 *
 * @author Bill Chen
 * ===========================================================================
 */

import { useCallback, useEffect, useState } from "react";
import type { CreateTodoInput, Todo, UpdateTodoInput } from "../domain/types/index.ts";
import { useAuth } from "./useAuth.ts";

export function useTodos() {
    const { services } = useAuth();
    const [todos, setTodos] = useState<Todo[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const loadTodos = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        try {
            setTodos(await services.todos.getTodos());
        } catch (err) {
            setError((err as Error).message);
        } finally {
            setIsLoading(false);
        }
    }, [services]);

    useEffect(() => {
        void loadTodos();
    }, [loadTodos]);

    const createTodo = useCallback(async (input: CreateTodoInput) => {
        const todo = await services.todos.createTodo(input);
        // The initial load may already include this todo (it can resolve after the write): dedupe by id.
        setTodos((prev) => [todo, ...prev.filter((t) => t.id !== todo.id)]);
        return todo;
    }, [services]);

    const updateTodo = useCallback(async (id: string, input: UpdateTodoInput) => {
        const updated = await services.todos.updateTodo(id, input);
        setTodos((prev) => prev.map((t) => (t.id === id ? updated : t)));
        return updated;
    }, [services]);

    const deleteTodo = useCallback(async (id: string) => {
        await services.todos.deleteTodo(id);
        setTodos((prev) => prev.filter((t) => t.id !== id));
    }, [services]);

    return {
        todos,
        isLoading,
        error,
        clearError: () => setError(null),
        loadTodos,
        createTodo,
        updateTodo,
        deleteTodo,
    };
}
