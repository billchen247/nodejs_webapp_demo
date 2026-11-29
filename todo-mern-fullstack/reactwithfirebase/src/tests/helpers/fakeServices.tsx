import type { ReactElement } from "react";
import { act, render } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { AuthProvider } from "../../app/AuthContext.tsx";
import {
    MfaRequiredError,
    type AuthService,
    type BackendServices,
    type MfaService,
} from "../../domain/interfaces/index.ts";
import type { MfaFactor, User } from "../../domain/types/index.ts";
import { createFakeProjectRepository, createFakeTodoRepository } from "./fakeRepositories.ts";

export function makeUser(overrides: Partial<User> = {}): User {
    return {
        id: "u1",
        name: "Test Student",
        email: "student@example.com",
        role: "student",
        createdAt: "2026-01-01T00:00:00.000Z",
        ...overrides,
    };
}

export interface FakeAuth extends AuthService {
    setUser(user: User | null): void;
    loginImpl: (input: { email: string; password: string }) => Promise<User>;
    googleImpl: () => Promise<User>;
}

export function createFakeAuth(initial: User | null = null, firebaseLike = false): FakeAuth {
    let current = initial;
    const fake: FakeAuth = {
        setUser: (u) => {
            current = u;
        },
        loginImpl: async () => {
            current = makeUser();
            return current;
        },
        googleImpl: async () => {
            current = makeUser();
            return current;
        },
        async register(input) {
            current = makeUser({ name: input.name, email: input.email });
            return current;
        },
        login: (input) => fake.loginImpl(input),
        async logout() {
            current = null;
        },
        async getCurrentUser() {
            return current;
        },
        isAuthenticated: () => current !== null,
    };
    if (firebaseLike) {
        fake.signInWithGoogle = () => fake.googleImpl();
        fake.sendEmailVerification = async () => {};
        fake.sendPasswordReset = async () => {};
        fake.reloadUser = async () => {};
        fake.getAuthProvider = () => "email";
    }
    return fake;
}

export interface FakeMfa extends MfaService {
    factors: MfaFactor[];
}

export function createFakeMfa(factors: MfaFactor[] = []): FakeMfa {
    const fake: FakeMfa = {
        factors,
        async listFactors() {
            return [...fake.factors];
        },
        async startTotpEnrollment() {
            return {
                secretKey: "JBSWY3DPEHPK3PXP",
                otpAuthUri: "otpauth://totp/Todo:student@example.com?secret=JBSWY3DPEHPK3PXP&issuer=Todo",
            };
        },
        async finishTotpEnrollment() {
            fake.factors = [{ uid: "f1", displayName: "Authenticator app", enrolledAt: "2026-01-02T00:00:00.000Z" }];
            return fake.factors;
        },
        async unenrollFactor(uid) {
            fake.factors = fake.factors.filter((f) => f.uid !== uid);
        },
        async reauthenticate() {},
        async completeSignIn() {
            return makeUser();
        },
    };
    return fake;
}

export function createFakeServices(
    options: { auth?: FakeAuth; mfa?: MfaService | null; firebaseLike?: boolean } = {},
): BackendServices {
    const firebaseLike = options.firebaseLike ?? (options.mfa !== undefined && options.mfa !== null);
    const mfa = options.mfa === undefined ? (firebaseLike ? createFakeMfa() : undefined) : (options.mfa ?? undefined);
    return {
        auth: options.auth ?? createFakeAuth(null, firebaseLike),
        todos: createFakeTodoRepository(),
        projects: createFakeProjectRepository(),
        mfa,
        capabilities: {
            supportsMfa: firebaseLike,
            supportsGoogle: firebaseLike,
            supportsEmailVerification: firebaseLike,
            supportsPasswordReset: firebaseLike,
        },
    };
}

export function mfaRequired(resolver: unknown = { resolver: true }): MfaRequiredError {
    return new MfaRequiredError(resolver);
}

function LocationProbe() {
    const location = useLocation();
    return <div data-testid="location">{location.pathname}</div>;
}

export async function renderWithApp(
    ui: ReactElement,
    services: BackendServices,
    options: { path?: string; routes?: Array<{ path: string; element: ReactElement }> } = {},
) {
    const path = options.path ?? "/";
    let result!: ReturnType<typeof render>;
    await act(async () => {
        result = render(
        <AuthProvider services={services}>
            <MemoryRouter initialEntries={[path]}>
                <LocationProbe />
                <Routes>
                    <Route path={path.split("?")[0]} element={ui} />
                    {options.routes?.map((r) => (
                        <Route key={r.path} path={r.path} element={r.element} />
                    ))}
                    <Route path="*" element={<div>elsewhere</div>} />
                </Routes>
            </MemoryRouter>
        </AuthProvider>,
        );
    });
    return result;
}
