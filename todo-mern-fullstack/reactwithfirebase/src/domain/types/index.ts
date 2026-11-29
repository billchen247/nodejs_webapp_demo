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
    emailVerified?: boolean;
    providers?: string[];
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

export const ERROR_REQUIRES_RECENT_LOGIN = "REQUIRES_RECENT_LOGIN";
export const ERROR_MFA_CODE_REQUIRED = "MFA_CODE_REQUIRED";
export const ERROR_CANCELLED = "CANCELLED";

export interface MfaFactor {
    uid: string;
    displayName: string;
    enrolledAt: string;
}

export interface TotpEnrollmentChallenge {
    secretKey: string;
    otpAuthUri: string;
}

export interface ReauthInput {
    password?: string;
    totpCode?: string;
    useGoogle?: boolean;
}
