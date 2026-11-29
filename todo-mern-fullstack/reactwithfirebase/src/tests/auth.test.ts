import { describe, it, expect } from "vitest";
import type { RegisterInput, LoginInput } from "../domain/types";

describe("Auth Service Interface", () => {
    it("validates RegisterInput type", () => {
        const input: RegisterInput = {
            name: "Test User",
            email: "test@example.com",
            password: "password123",
        };
        expect(input.email).toBe("test@example.com");
    });

    it("validates LoginInput type", () => {
        const input: LoginInput = {
            email: "test@example.com",
            password: "password123",
        };
        expect(input.email).toBe("test@example.com");
    });
});
