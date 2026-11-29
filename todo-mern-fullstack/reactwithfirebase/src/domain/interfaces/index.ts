/* =============================================================================
 * src/domain/interfaces/index.ts — Service interfaces for backend abstraction
 * =============================================================================
 *
 * These interfaces define the contract that all backend implementations must
 * follow. React components depend on these interfaces, not on specific
 * implementations (Axios, Firebase SDK, etc.).
 *
 * @author Bill Chen
 * ===========================================================================
 */

import type {
    User,
    Todo,
    Project,
    RegisterInput,
    LoginInput,
    CreateTodoInput,
    UpdateTodoInput,
    CreateProjectInput,
    UpdateProjectInput,
} from "../types/index.ts";

export interface AuthService {
    register(input: RegisterInput): Promise<User>;
    login(input: LoginInput): Promise<User>;
    logout(): Promise<void>;
    getCurrentUser(): Promise<User | null>;
    isAuthenticated(): boolean;
    sendEmailVerification?(): Promise<void>;
    sendPasswordReset?(email: string): Promise<void>;
    reloadUser?(): Promise<void>;
    signInWithGoogle?(): Promise<User>;
    isEmailVerified?(): boolean;
    getAuthProvider?(): string;
}

export interface TodoRepository {
    getTodos(): Promise<Todo[]>;
    getTodo(id: string): Promise<Todo>;
    createTodo(input: CreateTodoInput): Promise<Todo>;
    updateTodo(id: string, input: UpdateTodoInput): Promise<Todo>;
    deleteTodo(id: string): Promise<void>;
}

export interface ProjectRepository {
    getProjects(): Promise<Project[]>;
    getProject(id: string): Promise<Project>;
    createProject(input: CreateProjectInput): Promise<Project>;
    updateProject(id: string, input: UpdateProjectInput): Promise<Project>;
    deleteProject(id: string): Promise<void>;
}

export interface AuthCapabilities {
    supportsMfa: boolean;
    supportsGoogle: boolean;
    supportsEmailVerification: boolean;
    supportsPasswordReset: boolean;
}

export interface MfaService {
    enrollTotp(user?: User): Promise<{ secret: string; qrCodeUrl: string }>;
    verifyTotpEnrollment(user?: User, code?: string): Promise<void>;
    verifyTotp(user?: User, code?: string): Promise<boolean>;
    getEnrolledFactors(user?: User): Promise<string[]>;
    unenrollTotp(user?: User): Promise<void>;
}

export interface BackendServices {
    auth: AuthService;
    todos: TodoRepository;
    projects: ProjectRepository;
    capabilities: AuthCapabilities;
    mfa?: MfaService;
}

export class MfaRequiredError extends Error {
    constructor(
        public resolver: unknown,
    ) {
        super("MFA verification required");
        this.name = "MfaRequiredError";
    }
}
