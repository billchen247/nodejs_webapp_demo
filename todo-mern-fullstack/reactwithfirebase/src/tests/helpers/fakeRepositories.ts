/* =============================================================================
 * src/tests/helpers/fakeRepositories.ts — In-memory repositories for UI tests
 * =============================================================================
 *
 * Implements the domain interfaces so UI tests never need Axios or Firebase.
 *
 * @author Bill Chen
 * ===========================================================================
 */

import type { ProjectRepository, TodoRepository } from "../../domain/interfaces/index.ts";
import type { Project, Todo } from "../../domain/types/index.ts";

let counter = 0;
const now = () => new Date(2026, 0, 1, 0, 0, counter++).toISOString();

export function makeTodo(overrides: Partial<Todo> = {}): Todo {
    const stamp = now();
    return {
        id: `todo-${counter}`,
        title: "Seed todo",
        completed: false,
        createdAt: stamp,
        updatedAt: stamp,
        ...overrides,
    };
}

export function makeProject(overrides: Partial<Project> = {}): Project {
    const stamp = now();
    return {
        id: `project-${counter}`,
        name: "Seed project",
        description: "",
        createdAt: stamp,
        updatedAt: stamp,
        ...overrides,
    };
}

export interface FakeTodoRepository extends TodoRepository {
    failNext(message: string): void;
}

export function createFakeTodoRepository(seed: Todo[] = []): FakeTodoRepository {
    let items = [...seed];
    let nextFailure: string | null = null;
    const guard = () => {
        if (nextFailure) {
            const message = nextFailure;
            nextFailure = null;
            throw new Error(message);
        }
    };
    return {
        failNext: (message) => {
            nextFailure = message;
        },
        async getTodos() {
            guard();
            return [...items];
        },
        async getTodo(id) {
            guard();
            const found = items.find((t) => t.id === id);
            if (!found) throw new Error("Todo not found.");
            return found;
        },
        async createTodo(input) {
            guard();
            const todo = makeTodo({ title: input.title, completed: input.completed ?? false });
            items = [todo, ...items];
            return todo;
        },
        async updateTodo(id, input) {
            guard();
            const current = items.find((t) => t.id === id);
            if (!current) throw new Error("Todo not found.");
            const updated = { ...current, ...input, updatedAt: now() };
            items = items.map((t) => (t.id === id ? updated : t));
            return updated;
        },
        async deleteTodo(id) {
            guard();
            items = items.filter((t) => t.id !== id);
        },
    };
}

export interface FakeProjectRepository extends ProjectRepository {
    failNext(message: string): void;
}

export function createFakeProjectRepository(seed: Project[] = []): FakeProjectRepository {
    let items = [...seed];
    let nextFailure: string | null = null;
    const guard = () => {
        if (nextFailure) {
            const message = nextFailure;
            nextFailure = null;
            throw new Error(message);
        }
    };
    return {
        failNext: (message) => {
            nextFailure = message;
        },
        async getProjects() {
            guard();
            return [...items];
        },
        async getProject(id) {
            guard();
            const found = items.find((p) => p.id === id);
            if (!found) throw new Error("Project not found.");
            return found;
        },
        async createProject(input) {
            guard();
            const project = makeProject({ name: input.name, description: input.description ?? "" });
            items = [project, ...items];
            return project;
        },
        async updateProject(id, input) {
            guard();
            const current = items.find((p) => p.id === id);
            if (!current) throw new Error("Project not found.");
            const updated = { ...current, ...input, updatedAt: now() };
            items = items.map((p) => (p.id === id ? updated : p));
            return updated;
        },
        async deleteProject(id) {
            guard();
            items = items.filter((p) => p.id !== id);
        },
    };
}
