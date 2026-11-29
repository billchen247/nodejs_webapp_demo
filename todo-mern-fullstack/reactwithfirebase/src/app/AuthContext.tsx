/* =============================================================================
 * src/app/AuthContext.tsx — Authentication state and services provider
 * =============================================================================
 *
 * Single source of truth for "who is signed in". Providers with a native
 * auth-state stream (Firebase) are subscribed to; others (MERN) are updated from
 * the results of login/register/logout. A user whose login requires MFA is NOT
 * authenticated: the resolver is parked in `pendingMfa` until the second factor
 * is verified.
 *
 * @author Bill Chen
 * ===========================================================================
 */

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { MfaRequiredError, type BackendServices } from "../domain/interfaces/index.ts";
import type { LoginInput, RegisterInput, User } from "../domain/types/index.ts";
import { createServices } from "../services/providerFactory.ts";

export type LoginOutcome = "signed-in" | "mfa-required";

export interface AuthContextValue {
    user: User | null;
    isLoading: boolean;
    isAuthenticated: boolean;
    services: BackendServices;
    pendingMfa: unknown | null;
    login(input: LoginInput): Promise<LoginOutcome>;
    register(input: RegisterInput): Promise<void>;
    loginWithGoogle(): Promise<LoginOutcome>;
    completeMfaSignIn(code: string): Promise<void>;
    cancelMfa(): void;
    logout(): Promise<void>;
    refreshUser(): Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({
    children,
    services: injected,
}: {
    children: ReactNode;
    services?: BackendServices;
}) {
    const [services] = useState<BackendServices>(() => injected ?? createServices());
    const [user, setUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [pendingMfa, setPendingMfa] = useState<unknown | null>(null);

    useEffect(() => {
        let active = true;
        if (services.auth.subscribe) {
            return services.auth.subscribe((next) => {
                if (!active) return;
                setUser(next);
                setIsLoading(false);
            });
        }
        services.auth
            .getCurrentUser()
            .then((u) => active && setUser(u))
            .catch(() => active && setUser(null))
            .finally(() => active && setIsLoading(false));
        return () => {
            active = false;
        };
    }, [services]);

    const runSignIn = useCallback(async (action: () => Promise<User>): Promise<LoginOutcome> => {
        try {
            setUser(await action());
            setPendingMfa(null);
            return "signed-in";
        } catch (err) {
            if (err instanceof MfaRequiredError) {
                setPendingMfa(err.resolver);
                return "mfa-required";
            }
            throw err;
        }
    }, []);

    const value = useMemo<AuthContextValue>(
        () => ({
            user,
            isLoading,
            isAuthenticated: user !== null,
            services,
            pendingMfa,
            login: (input) => runSignIn(() => services.auth.login(input)),
            register: async (input) => {
                const registered = await services.auth.register(input);
                // Firebase signs the user in as soon as the account exists, so the user may already
                // have logged out again while profile/verification steps were still running. Re-read
                // the live auth state instead of resurrecting a stale session with `registered`.
                setUser(services.auth.subscribe ? await services.auth.getCurrentUser() : registered);
            },
            loginWithGoogle: () => {
                if (!services.auth.signInWithGoogle) {
                    return Promise.reject(new Error("Google sign-in is not supported by this backend."));
                }
                return runSignIn(() => services.auth.signInWithGoogle!());
            },
            completeMfaSignIn: async (code) => {
                if (!services.mfa || !pendingMfa) throw new Error("No MFA challenge in progress.");
                setUser(await services.mfa.completeSignIn(pendingMfa, code));
                setPendingMfa(null);
            },
            cancelMfa: () => setPendingMfa(null),
            logout: async () => {
                await services.auth.logout();
                setUser(null);
                setPendingMfa(null);
            },
            refreshUser: async () => {
                await services.auth.reloadUser?.();
                setUser(await services.auth.getCurrentUser());
            },
        }),
        [user, isLoading, services, pendingMfa, runSignIn],
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
    const context = useContext(AuthContext);
    if (!context) throw new Error("useAuth must be used within AuthProvider");
    return context;
}
