/* =============================================================================
 * src/services/mern/mernAuthService.ts — Auth adapter for the Express API
 * =============================================================================
 *
 * Uses the existing Express endpoints and HttpOnly cookie.
 * Never reads or stores the JWT.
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
            await apiClient.post("/api/auth/logout", {});
            currentUser = null;
            setAuthToken(null);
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
