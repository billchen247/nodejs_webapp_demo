import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { AxiosRequestConfig, AxiosResponse, InternalAxiosRequestConfig } from "axios";
import apiClient, { MernApiError, setAuthToken } from "../../services/mern/apiClient.ts";
import { createMernAuthService } from "../../services/mern/mernAuthService.ts";

type Handler = (config: InternalAxiosRequestConfig) => { status?: number; data?: unknown; headers?: Record<string, string> };

let seen: InternalAxiosRequestConfig[] = [];
const originalAdapter = apiClient.defaults.adapter;

function mockApi(handler: Handler) {
    seen = [];
    apiClient.defaults.adapter = async (config) => {
        seen.push(config);
        const { status = 200, data = {}, headers = {} } = handler(config);
        const response: AxiosResponse = { status, statusText: String(status), data, headers, config };
        if (status >= 400) {
            const err = Object.assign(new Error(`Request failed with status code ${status}`), {
                isAxiosError: true,
                response,
                config,
                toJSON: () => ({}),
            });
            throw err;
        }
        return response;
    };
}

const user = { id: "1", name: "S", email: "s@example.com", role: "student", createdAt: "2026-01-01T00:00:00.000Z" };
const headerOf = (config: AxiosRequestConfig, name: string) => (config.headers as Record<string, unknown> | undefined)?.[name];

beforeEach(() => {
    setAuthToken(null);
    localStorage.clear();
    sessionStorage.clear();
});

afterEach(() => {
    apiClient.defaults.adapter = originalAdapter;
});

describe("MERN apiClient", () => {
    it("is configured to send the HttpOnly cookie", () => {
        expect(apiClient.defaults.withCredentials).toBe(true);
    });

    it("never writes the token to localStorage or sessionStorage", async () => {
        mockApi((c) => (c.url === "/api/auth/login" ? { data: { user }, headers: { "x-auth-token": "jwt.value.here" } } : { data: {} }));
        await createMernAuthService().login({ email: "s@example.com", password: "password123" });
        expect(localStorage.length).toBe(0);
        expect(sessionStorage.length).toBe(0);
        const everything = JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }) + document.cookie;
        expect(everything).not.toContain("jwt.value.here");
    });

    it("holds the backend's token only in memory and replays it as a request header", async () => {
        mockApi((c) => (c.url === "/api/auth/login" ? { data: { user }, headers: { "x-auth-token": "jwt.value.here" } } : { data: [] }));
        const auth = createMernAuthService();
        await auth.login({ email: "s@example.com", password: "password123" });
        await apiClient.get("/api/todos");
        expect(headerOf(seen[0]!, "X-Auth-Token")).toBeUndefined();
        expect(headerOf(seen[1]!, "X-Auth-Token")).toBe("jwt.value.here");
    });

    it("sends no token header before login", async () => {
        mockApi(() => ({ data: [] }));
        await apiClient.get("/api/todos");
        expect(headerOf(seen[0]!, "X-Auth-Token")).toBeUndefined();
    });

    it("clears the in-memory token on logout", async () => {
        mockApi((c) => (c.url === "/api/auth/login" ? { data: { user }, headers: { "x-auth-token": "tok" } } : { data: {} }));
        const auth = createMernAuthService();
        await auth.login({ email: "s@example.com", password: "password123" });
        await auth.logout();
        expect(auth.isAuthenticated()).toBe(false);
        await apiClient.get("/api/todos");
        expect(headerOf(seen.at(-1)!, "X-Auth-Token")).toBeUndefined();
    });

    it("still clears the token when the logout request fails", async () => {
        mockApi((c) =>
            c.url === "/api/auth/login"
                ? { data: { user }, headers: { "x-auth-token": "tok" } }
                : c.url === "/api/auth/logout"
                  ? { status: 500, data: { error: "boom" } }
                  : { data: [] },
        );
        const auth = createMernAuthService();
        await auth.login({ email: "s@example.com", password: "password123" });
        await expect(auth.logout()).rejects.toBeInstanceOf(MernApiError);
        await apiClient.get("/api/todos");
        expect(headerOf(seen.at(-1)!, "X-Auth-Token")).toBeUndefined();
    });

    it("returns null and drops the token when the profile call is unauthorized", async () => {
        mockApi((c) => (c.url === "/api/profile" ? { status: 401, data: { error: "missing Authentication token." } } : { data: {} }));
        setAuthToken("stale");
        const result = await createMernAuthService().getCurrentUser();
        expect(result).toBeNull();
        await apiClient.get("/api/todos").catch(() => {});
        expect(headerOf(seen.at(-1)!, "X-Auth-Token")).toBeUndefined();
    });

    it("returns the profile user when the session is valid", async () => {
        mockApi(() => ({ data: { user } }));
        expect(await createMernAuthService().getCurrentUser()).toEqual(user);
    });

    it("turns API errors into MernApiError with the backend message and validation details", async () => {
        mockApi(() => ({
            status: 400,
            data: { error: "Validation failed.", details: [{ path: "email", message: "Invalid email" }] },
        }));
        const error = await createMernAuthService()
            .register({ name: "S", email: "nope", password: "password123" })
            .catch((e: unknown) => e);
        expect(error).toBeInstanceOf(MernApiError);
        expect((error as Error).message).toBe("Validation failed. Invalid email");
    });

    it("uses the documented endpoints", async () => {
        mockApi(() => ({ data: { user } }));
        const auth = createMernAuthService();
        await auth.register({ name: "S", email: "s@example.com", password: "password123" });
        await auth.login({ email: "s@example.com", password: "password123" });
        await auth.getCurrentUser();
        await auth.logout();
        expect(seen.map((c) => `${c.method?.toUpperCase()} ${c.url}`)).toEqual([
            "POST /api/auth/register",
            "POST /api/auth/login",
            "GET /api/profile",
            "POST /api/auth/logout",
        ]);
    });
});
