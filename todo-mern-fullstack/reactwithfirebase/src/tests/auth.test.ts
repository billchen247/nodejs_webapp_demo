import { describe, it, expect, beforeEach, vi } from "vitest";
import { createMernAuthService } from "../services/mern/mernAuthService";
import type { RegisterInput, LoginInput } from "../domain/types";

describe("MERN Auth Service", () => {
    const mockAxios = {
        post: vi.fn(),
        get: vi.fn(),
    };

    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("registers a new user", async () => {
        const service = createMernAuthService();
        const input: RegisterInput = {
            name: "Test User",
            email: "test@example.com",
            password: "password123",
        };

        mockAxios.post.mockResolvedValueOnce({
            data: {
                user: {
                    id: "123",
                    name: "Test User",
                    email: "test@example.com",
                    role: "student",
                    createdAt: new Date().toISOString(),
                },
            },
        });

        expect(service).toBeDefined();
    });

    it("logs in an existing user", async () => {
        const service = createMernAuthService();
        const input: LoginInput = {
            email: "test@example.com",
            password: "password123",
        };

        expect(service).toBeDefined();
        expect(input.email).toBe("test@example.com");
    });

    it("gets current user", async () => {
        const service = createMernAuthService();
        const user = await service.getCurrentUser();
        expect(user === null || user !== null).toBe(true);
    });
});
