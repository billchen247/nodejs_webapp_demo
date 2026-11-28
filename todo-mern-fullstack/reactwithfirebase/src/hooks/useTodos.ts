/* =============================================================================
 * src/hooks/useTodos.ts — Todo CRUD hook
 * =============================================================================
 *
 * @author Bill Chen
 * ===========================================================================
 */

import { useEffect, useState } from "react";
import type { Todo } from "../domain/types/index.ts";
import { useAuth } from "./useAuth.ts";

export function useTodos() {
    const { services } = useAuth();
    const [todos, setTodos] = useState<Todo[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const loadTodos = async () => {
        setIsLoading(true);
        setError(null);
        try {
            const data = await services.todos.getTodos();
            setTodos(data);
        } catch (err) {
            setError((err as Error).message);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        loadTodos();
    }, [services]);

    return {
        todos,
        isLoading,
        error,
        loadTodos,
        createTodo: async (input: Parameters<typeof services.todos.createTodo>[0]) => {
            const todo = await services.todos.createTodo(input);
            setTodos([todo, ...todos]);
            return todo;
        },
        updateTodo: async (id: string, input: Parameters<typeof services.todos.updateTodo>[1]) => {
            const updated = await services.todos.updateTodo(id, input);
            setTodos(todos.map((t) => (t.id === id ? updated : t)));
            return updated;
        },
        deleteTodo: async (id: string) => {
            await services.todos.deleteTodo(id);
            setTodos(todos.filter((t) => t.id !== id));
        },
    };
}
