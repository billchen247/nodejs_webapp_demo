/* =============================================================================
 * src/app/AuthContext.tsx — Authentication state and services provider
 * =============================================================================
 *
 * @author Bill Chen
 * ===========================================================================
 */

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { BackendServices } from "../domain/interfaces/index.ts";
import type { User } from "../domain/types/index.ts";
import { createServices } from "../services/providerFactory.ts";

interface AuthContextValue {
    user: User | null;
    isLoading: boolean;
    isAuthenticated: boolean;
    services: BackendServices;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [services] = useState(() => createServices());

    useEffect(() => {
        const initAuth = async () => {
            try {
                const currentUser = await services.auth.getCurrentUser();
                setUser(currentUser);
            } catch {
                setUser(null);
            } finally {
                setIsLoading(false);
            }
        };

        initAuth();
    }, [services]);

    return (
        <AuthContext.Provider
            value={{
                user,
                isLoading,
                isAuthenticated: user !== null,
                services,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error("useAuth must be used within AuthProvider");
    }
    return context;
}
