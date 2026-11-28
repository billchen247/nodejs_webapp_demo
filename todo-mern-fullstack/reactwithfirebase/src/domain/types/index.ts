/* =============================================================================
 * src/domain/types/index.ts — Domain model types shared by both providers
 * =============================================================================
 *
 * These types represent the core business domain: users, todos, and projects.
 * Both MERN and Firebase adapters normalize their responses to these types.
 *
 * @author Bill Chen
 * ===========================================================================
 */

export interface User {
    id: string;
    name: string;
    email: string;
    role: string;
    createdAt: string;
}

export interface Todo {
    id: string;
    title: string;
    completed: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface Project {
    id: string;
    name: string;
    description: string;
    createdAt: string;
    updatedAt: string;
}

export interface RegisterInput {
    name: string;
    email: string;
    password: string;
}

export interface LoginInput {
    email: string;
    password: string;
}

export interface CreateTodoInput {
    title: string;
    completed?: boolean;
}

export interface UpdateTodoInput {
    title?: string;
    completed?: boolean;
}

export interface CreateProjectInput {
    name: string;
    description?: string;
}

export interface UpdateProjectInput {
    name?: string;
    description?: string;
}

export class AppError extends Error {
    constructor(
        public code: string,
        message: string,
        public details?: unknown,
    ) {
        super(message);
        this.name = "AppError";
    }
}
