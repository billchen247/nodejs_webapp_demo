/* MERN integration tests: real adapters -> real (unmodified) Express backend -> in-memory MongoDB. */
import { beforeAll, describe, expect, it } from "vitest";
import axios from "axios";
import { createMernAuthService } from "../../../src/services/mern/mernAuthService.ts";
import { createMernTodoRepository } from "../../../src/services/mern/mernTodoRepository.ts";
import { createMernProjectRepository } from "../../../src/services/mern/mernProjectRepository.ts";

const API = "http://localhost:4100";
const unique = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

class MemoryStorage {
    private store = new Map<string, string>();
    get length() { return this.store.size; }
    getItem(k: string) { return this.store.get(k) ?? null; }
    setItem(k: string, v: string) { this.store.set(k, v); }
    removeItem(k: string) { this.store.delete(k); }
    clear() { this.store.clear(); }
    key(i: number) { return [...this.store.keys()][i] ?? null; }
}

const auth = createMernAuthService();
const todos = createMernTodoRepository();
const projects = createMernProjectRepository();
const email = `student-${unique()}@example.com`;
const password = "password123";

describe("MERN adapters against the real backend", () => {
    const local = new MemoryStorage();
    const session = new MemoryStorage();

    beforeAll(() => {
        Object.defineProperty(globalThis, "localStorage", { value: local, configurable: true });
        Object.defineProperty(globalThis, "sessionStorage", { value: session, configurable: true });
    });

    it("health endpoint is up", async () => {
        const res = await axios.get(`${API}/health`);
        expect(res.status).toBe(200);
    });

    it("rejects unauthenticated access with 401 (no session yet)", async () => {
        await expect(todos.getTodos()).rejects.toThrow();
        expect(await auth.getCurrentUser()).toBeNull();
        expect(auth.isAuthenticated()).toBe(false);
    });

    it("registers a user and returns the domain User shape", async () => {
        const user = await auth.register({ name: "Student", email, password });
        expect(user).toMatchObject({ name: "Student", email });
        expect(typeof user.id).toBe("string");
        expect(auth.isAuthenticated()).toBe(true);
    });

    it("rejects duplicate registration (409)", async () => {
        await expect(auth.register({ name: "Student", email, password })).rejects.toThrow(/already exists/i);
    });

    it("rejects invalid registration input with a field-level message", async () => {
        await expect(
            auth.register({ name: "X", email: "not-an-email", password: "short" }),
        ).rejects.toThrow(/valid email|at least 8/i);
    });

    it("rejects wrong password and unknown email", async () => {
        await expect(auth.login({ email, password: "wrong-password" })).rejects.toThrow(/invalid password/i);
        await expect(auth.login({ email: `nobody-${unique()}@example.com`, password })).rejects.toThrow(/invalid email/i);
    });

    it("logs in and fetches the profile", async () => {
        const user = await auth.login({ email, password });
        expect(user.email).toBe(email);
        const profile = await auth.getCurrentUser();
        expect(profile?.email).toBe(email);
    });

    it("todo CRUD", async () => {
        expect(await todos.getTodos()).toEqual([]);
        const created = await todos.createTodo({ title: "Complete React assignment" });
        expect(created).toMatchObject({ title: "Complete React assignment", completed: false });
        expect(typeof created.id).toBe("string");
        expect(Number.isNaN(Date.parse(created.createdAt))).toBe(false);

        expect((await todos.getTodo(created.id)).title).toBe("Complete React assignment");
        const updated = await todos.updateTodo(created.id, { completed: true });
        expect(updated.completed).toBe(true);
        const renamed = await todos.updateTodo(created.id, { title: "Renamed" });
        expect(renamed).toMatchObject({ title: "Renamed", completed: true });
        expect(await todos.getTodos()).toHaveLength(1);

        await todos.deleteTodo(created.id);
        expect(await todos.getTodos()).toEqual([]);
        await expect(todos.getTodo(created.id)).rejects.toThrow();
    });

    it("todo validation errors surface backend messages", async () => {
        await expect(todos.createTodo({ title: "" })).rejects.toThrow(/validation|title/i);
    });

    it("project CRUD", async () => {
        expect(await projects.getProjects()).toEqual([]);
        const created = await projects.createProject({ name: "My React Project", description: "A project created for the course" });
        expect(created).toMatchObject({ name: "My React Project", description: "A project created for the course" });

        expect((await projects.getProject(created.id)).name).toBe("My React Project");
        const updated = await projects.updateProject(created.id, { name: "Renamed", description: "New" });
        expect(updated).toMatchObject({ name: "Renamed", description: "New" });
        expect(await projects.getProjects()).toHaveLength(1);

        await projects.deleteProject(created.id);
        expect(await projects.getProjects()).toEqual([]);
    });

    it("logout clears the session and protected calls fail again", async () => {
        await auth.logout();
        expect(auth.isAuthenticated()).toBe(false);
        await expect(todos.getTodos()).rejects.toThrow();
        expect(await auth.getCurrentUser()).toBeNull();
    });

    it("never writes the JWT to localStorage or sessionStorage", async () => {
        await auth.login({ email, password });
        await todos.getTodos();
        expect(local.length).toBe(0);
        expect(session.length).toBe(0);
        await auth.logout();
    });
});

/* Raw-HTTP checks that characterise the EXISTING backend. These are observations, not endorsements. */
describe("Observed backend behaviour (documented limitations; backend is unmodified)", () => {
    async function registerRaw() {
        const res = await axios.post(`${API}/api/auth/register`, {
            name: "Raw",
            email: `raw-${unique()}@example.com`,
            password,
        });
        return { token: res.headers["x-auth-token"] as string, setCookie: res.headers["set-cookie"] };
    }

    it("register sets an HttpOnly cookie AND exposes X-Auth-Token header", async () => {
        const { token, setCookie } = await registerRaw();
        expect(token).toBeTruthy();
        expect(setCookie?.join(";")).toMatch(/token=/);
        expect(setCookie?.join(";")).toMatch(/HttpOnly/i);
    });

    it("OBSERVATION: the cookie alone is NOT accepted by requireAuth (header-only auth)", async () => {
        const reg = await axios.post(`${API}/api/auth/register`, {
            name: "Cookie",
            email: `cookie-${unique()}@example.com`,
            password,
        });
        const cookie = (reg.headers["set-cookie"] ?? []).map((c) => c.split(";")[0]).join("; ");
        const res = await axios.get(`${API}/api/todos`, { headers: { Cookie: cookie }, validateStatus: () => true });
        expect(res.status).toBe(401);
    });

    it("requests without a token get 401", async () => {
        for (const p of ["/api/todos", "/api/projects", "/api/profile"]) {
            const res = await axios.get(`${API}${p}`, { validateStatus: () => true });
            expect(res.status).toBe(401);
        }
    });

    it("OBSERVATION: list endpoints are scoped to the owner", async () => {
        const a = await registerRaw();
        const b = await registerRaw();
        await axios.post(`${API}/api/todos`, { title: "A's todo" }, { headers: { "X-Auth-Token": a.token } });
        const listB = await axios.get(`${API}/api/todos`, { headers: { "X-Auth-Token": b.token } });
        expect(listB.data).toEqual([]);
    });

    it("OBSERVATION (known limitation): GET/PATCH/DELETE by id are NOT owner-scoped", async () => {
        const a = await registerRaw();
        const b = await registerRaw();
        const created = await axios.post(`${API}/api/todos`, { title: "A's private todo" }, { headers: { "X-Auth-Token": a.token } });
        const id = created.data.id as string;
        const asB = { headers: { "X-Auth-Token": b.token }, validateStatus: () => true };

        const read = await axios.get(`${API}/api/todos/${id}`, asB);
        const patch = await axios.patch(`${API}/api/todos/${id}`, { completed: true }, asB);
        const del = await axios.delete(`${API}/api/todos/${id}`, asB);

        // Records CURRENT behaviour. If the backend ever adds ownership checks these become 403/404 and this test
        // should be updated to assert the safer behaviour.
        expect([read.status, patch.status, del.status]).toEqual([200, 200, 204]);
    });

    it("malformed ids return 400 and missing ids return 404", async () => {
        const a = await registerRaw();
        const opts = { headers: { "X-Auth-Token": a.token }, validateStatus: () => true };
        expect((await axios.get(`${API}/api/todos/not-an-id`, opts)).status).toBe(400);
        expect((await axios.get(`${API}/api/todos/64b7f0f0f0f0f0f0f0f0f0f0`, opts)).status).toBe(404);
    });

    it("a tampered token is rejected", async () => {
        const a = await registerRaw();
        const res = await axios.get(`${API}/api/profile`, {
            headers: { "X-Auth-Token": `${a.token}x` },
            validateStatus: () => true,
        });
        expect(res.status).toBe(401);
    });
});
