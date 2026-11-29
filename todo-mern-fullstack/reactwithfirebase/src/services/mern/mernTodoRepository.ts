/* =============================================================================
 * src/services/mern/mernTodoRepository.ts — Todo CRUD for the Express API
 * =============================================================================
 *
 * The backend returns bare objects/arrays (no wrapper) and 204 for DELETE.
 *
 * @author Bill Chen
 * ===========================================================================
 */

import type { TodoRepository } from "../../domain/interfaces/index.ts";
import type { Todo, CreateTodoInput, UpdateTodoInput } from "../../domain/types/index.ts";
import apiClient from "./apiClient.ts";
import { mapList, mapTodo } from "./mappers.ts";

export function createMernTodoRepository(): TodoRepository {
    return {
        async getTodos(): Promise<Todo[]> {
            const response = await apiClient.get<unknown>("/api/todos");
            return mapList(response.data, mapTodo);
        },

        async getTodo(id: string): Promise<Todo> {
            const response = await apiClient.get<unknown>(`/api/todos/${encodeURIComponent(id)}`);
            return mapTodo(response.data);
        },

        async createTodo(input: CreateTodoInput): Promise<Todo> {
            const response = await apiClient.post<unknown>("/api/todos", input);
            return mapTodo(response.data);
        },

        async updateTodo(id: string, input: UpdateTodoInput): Promise<Todo> {
            const response = await apiClient.patch<unknown>(
                `/api/todos/${encodeURIComponent(id)}`,
                input,
            );
            return mapTodo(response.data);
        },

        async deleteTodo(id: string): Promise<void> {
            await apiClient.delete(`/api/todos/${encodeURIComponent(id)}`);
        },
    };
}
