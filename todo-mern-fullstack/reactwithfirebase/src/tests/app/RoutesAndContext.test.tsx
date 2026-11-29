import { describe, expect, it, vi } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { AuthProvider, useAuth } from "../../app/AuthContext.tsx";
import ProtectedRoute from "../../components/common/ProtectedRoute.tsx";
import PublicOnlyRoute from "../../components/common/PublicOnlyRoute.tsx";
import NotFoundPage from "../../pages/NotFoundPage.tsx";
import type { User } from "../../domain/types/index.ts";
import { createFakeAuth, createFakeMfa, createFakeServices, makeUser, mfaRequired } from "../helpers/fakeServices.tsx";

function routes(initial: string, services = createFakeServices()) {
    return (
        <AuthProvider services={services}>
            <MemoryRouter initialEntries={[initial]}>
                <Routes>
                    <Route path="/login" element={<PublicOnlyRoute><div>login page</div></PublicOnlyRoute>} />
                    <Route path="/dashboard" element={<ProtectedRoute><div>dashboard page</div></ProtectedRoute>} />
                    <Route path="*" element={<NotFoundPage />} />
                </Routes>
            </MemoryRouter>
        </AuthProvider>
    );
}

async function renderRoutes(initial: string, user: User | null) {
    const services = createFakeServices({ auth: createFakeAuth(user) });
    await act(async () => {
        render(routes(initial, services));
    });
}

describe("ProtectedRoute and PublicOnlyRoute", () => {
    it("redirects unauthenticated users from a protected route to login", async () => {
        await renderRoutes("/dashboard", null);
        expect(screen.getByText("login page")).toBeInTheDocument();
        expect(screen.queryByText("dashboard page")).not.toBeInTheDocument();
    });

    it("lets authenticated users see protected content", async () => {
        await renderRoutes("/dashboard", makeUser());
        expect(screen.getByText("dashboard page")).toBeInTheDocument();
    });

    it("redirects authenticated users away from login to the dashboard", async () => {
        await renderRoutes("/login", makeUser());
        expect(screen.getByText("dashboard page")).toBeInTheDocument();
    });

    it("shows a loading state while the session is being checked", () => {
        const auth = createFakeAuth(makeUser());
        auth.getCurrentUser = () => new Promise(() => {});
        render(routes("/dashboard", createFakeServices({ auth })));
        expect(screen.getByText("Loading...")).toBeInTheDocument();
        expect(screen.queryByText("login page")).not.toBeInTheDocument();
        expect(screen.queryByText("dashboard page")).not.toBeInTheDocument();
    });

    it("treats an expired or invalid session (profile lookup rejects) as signed out", async () => {
        const auth = createFakeAuth(makeUser());
        auth.getCurrentUser = async () => {
            throw new Error("401");
        };
        await act(async () => {
            render(routes("/dashboard", createFakeServices({ auth })));
        });
        expect(screen.getByText("login page")).toBeInTheDocument();
    });
});

describe("NotFoundPage", () => {
    it("renders the 404 message with a link home", async () => {
        await renderRoutes("/does/not/exist", null);
        expect(screen.getByRole("heading", { name: /404/ })).toBeInTheDocument();
        expect(screen.getByRole("link")).toHaveAttribute("href", "/");
    });
});

function Probe() {
    const auth = useAuth();
    return (
        <div>
            <output data-testid="state">
                {auth.isLoading ? "loading" : auth.isAuthenticated ? `in:${auth.user?.email}` : "out"}
            </output>
            <output data-testid="pending">{auth.pendingMfa ? "pending" : "none"}</output>
            <button onClick={() => auth.login({ email: "a@b.co", password: "pw" }).catch(() => {})}>login</button>
            <button onClick={() => auth.completeMfaSignIn("123456").catch(() => {})}>complete</button>
            <button onClick={() => auth.cancelMfa()}>cancel</button>
            <button onClick={() => auth.logout()}>logout</button>
        </div>
    );
}

async function renderProbe(services = createFakeServices()) {
    await act(async () => {
        render(
            <AuthProvider services={services}>
                <Probe />
            </AuthProvider>,
        );
    });
}

describe("AuthContext", () => {
    it("initialises from the current session", async () => {
        await renderProbe(createFakeServices({ auth: createFakeAuth(makeUser()) }));
        expect(screen.getByTestId("state")).toHaveTextContent("in:student@example.com");
    });

    it("starts signed out when there is no session", async () => {
        await renderProbe();
        expect(screen.getByTestId("state")).toHaveTextContent("out");
    });

    it("updates state on login and logout", async () => {
        await renderProbe();
        await userEvent.click(screen.getByText("login"));
        await waitFor(() => expect(screen.getByTestId("state")).toHaveTextContent("in:student@example.com"));
        await userEvent.click(screen.getByText("logout"));
        await waitFor(() => expect(screen.getByTestId("state")).toHaveTextContent("out"));
    });

    it("does NOT authenticate a user whose login requires MFA until completeSignIn succeeds", async () => {
        const auth = createFakeAuth(null, true);
        auth.loginImpl = async () => {
            throw mfaRequired({ id: "resolver" });
        };
        const mfa = createFakeMfa();
        await renderProbe(createFakeServices({ auth, mfa, firebaseLike: true }));

        await userEvent.click(screen.getByText("login"));
        await waitFor(() => expect(screen.getByTestId("pending")).toHaveTextContent("pending"));
        expect(screen.getByTestId("state")).toHaveTextContent("out");

        await userEvent.click(screen.getByText("complete"));
        await waitFor(() => expect(screen.getByTestId("state")).toHaveTextContent("in:student@example.com"));
        expect(screen.getByTestId("pending")).toHaveTextContent("none");
    });

    it("stays unauthenticated when the second-factor code is rejected", async () => {
        const auth = createFakeAuth(null, true);
        auth.loginImpl = async () => {
            throw mfaRequired();
        };
        const mfa = createFakeMfa();
        mfa.completeSignIn = async () => {
            throw new Error("Invalid code");
        };
        await renderProbe(createFakeServices({ auth, mfa, firebaseLike: true }));
        await userEvent.click(screen.getByText("login"));
        await waitFor(() => expect(screen.getByTestId("pending")).toHaveTextContent("pending"));
        await userEvent.click(screen.getByText("complete"));
        await waitFor(() => expect(screen.getByTestId("state")).toHaveTextContent("out"));
        expect(screen.getByTestId("pending")).toHaveTextContent("pending");
    });

    it("clears a pending challenge when cancelled", async () => {
        const auth = createFakeAuth(null, true);
        auth.loginImpl = async () => {
            throw mfaRequired();
        };
        await renderProbe(createFakeServices({ auth, firebaseLike: true }));
        await userEvent.click(screen.getByText("login"));
        await waitFor(() => expect(screen.getByTestId("pending")).toHaveTextContent("pending"));
        await userEvent.click(screen.getByText("cancel"));
        expect(screen.getByTestId("pending")).toHaveTextContent("none");
        expect(screen.getByTestId("state")).toHaveTextContent("out");
    });

    it("follows the provider's auth-state stream when one exists", async () => {
        const auth = createFakeAuth(null, true);
        let push!: (u: User | null) => void;
        auth.subscribe = (listener) => {
            push = listener;
            listener(null);
            return () => {};
        };
        await renderProbe(createFakeServices({ auth, firebaseLike: true }));
        expect(screen.getByTestId("state")).toHaveTextContent("out");
        act(() => push(makeUser()));
        expect(screen.getByTestId("state")).toHaveTextContent("in:student@example.com");
        act(() => push(null));
        expect(screen.getByTestId("state")).toHaveTextContent("out");
    });

    it("throws a helpful error when useAuth is used outside the provider", () => {
        const spy = vi.spyOn(console, "error").mockImplementation(() => {});
        expect(() => render(<Probe />)).toThrow("useAuth must be used within AuthProvider");
        spy.mockRestore();
    });
});
