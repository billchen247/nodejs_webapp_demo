/* =============================================================================
 * src/services/mern/mernAuthService.ts — Auth adapter for the Express API
 * =============================================================================
 *
 * Uses the existing Express endpoints and HttpOnly cookie.
 * The JWT is handled by apiClient (in memory only); this service never persists it.
 *
 * @author Bill Chen
 * ===========================================================================
 */

import type { AuthService } from "../../domain/interfaces/index.ts";
import type { User, RegisterInput, LoginInput } from "../../domain/types/index.ts";
import apiClient, { setAuthToken } from "./apiClient.ts";

let currentUser: User | null = null;

export function createMernAuthService(): AuthService {
    return {
        async register(input: RegisterInput): Promise<User> {
            const response = await apiClient.post<{ user: User }>("/api/auth/register", input);
            currentUser = response.data.user;
            return response.data.user;
        },

        async login(input: LoginInput): Promise<User> {
            const response = await apiClient.post<{ user: User }>("/api/auth/login", input);
            currentUser = response.data.user;
            return response.data.user;
        },

        async logout(): Promise<void> {
            try {
                await apiClient.post("/api/auth/logout", {});
            } finally {
                currentUser = null;
                setAuthToken(null);
            }
        },

        async getCurrentUser(): Promise<User | null> {
            try {
                const response = await apiClient.get<{ user: User }>("/api/profile");
                currentUser = response.data.user;
                return response.data.user;
            } catch {
                currentUser = null;
                setAuthToken(null);
                return null;
            }
        },

        isAuthenticated(): boolean {
            return currentUser !== null;
        },
    };
}
