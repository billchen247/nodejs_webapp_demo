/* =============================================================================
 * src/services/mern/mernTodoRepository.ts — Todo CRUD for the Express API
 * =============================================================================
 *
 * Maps the backend's bare object/array responses to the domain Todo type.
 *
 * @author Bill Chen
 * ===========================================================================
 */

import type { TodoRepository } from "../../domain/interfaces/index.ts";
import type { Todo, CreateTodoInput, UpdateTodoInput } from "../../domain/types/index.ts";
import apiClient from "./apiClient.ts";

export function createMernTodoRepository(): TodoRepository {
    return {
        async getTodos(): Promise<Todo[]> {
            const response = await apiClient.get<Todo[]>("/api/todos");
            return response.data;
        },

        async getTodo(id: string): Promise<Todo> {
            const response = await apiClient.get<Todo>(`/api/todos/${id}`);
            return response.data;
        },

        async createTodo(input: CreateTodoInput): Promise<Todo> {
            const response = await apiClient.post<Todo>("/api/todos", input);
            return response.data;
        },

        async updateTodo(id: string, input: UpdateTodoInput): Promise<Todo> {
            const response = await apiClient.patch<Todo>(`/api/todos/${id}`, input);
            return response.data;
        },

        async deleteTodo(id: string): Promise<void> {
            await apiClient.delete(`/api/todos/${id}`);
        },
    };
}
