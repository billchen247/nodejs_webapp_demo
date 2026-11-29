import { describe, expect, it } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { AuthProvider } from "../../app/AuthContext.tsx";
import Header from "../../components/layout/Header.tsx";
import type { User } from "../../domain/types/index.ts";
import { createFakeAuth, createFakeServices, makeUser } from "../helpers/fakeServices.tsx";

async function renderHeader(user: User | null) {
    const services = createFakeServices({ auth: createFakeAuth(user) });
    await act(async () => {
        render(
            <AuthProvider services={services}>
                <MemoryRouter><Header /></MemoryRouter>
            </AuthProvider>,
        );
    });
}

describe("Header", () => {
    it("shows Sign in and Sign up links when signed out", async () => {
        await renderHeader(null);
        expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/login");
        expect(screen.getByRole("link", { name: "Sign up" })).toHaveAttribute("href", "/register");
        expect(screen.queryByRole("button", { name: "Logout" })).not.toBeInTheDocument();
        expect(screen.queryByRole("link", { name: "Todos" })).not.toBeInTheDocument();
    });

    it("shows the app navigation and logout, but no sign in/up, when signed in", async () => {
        await renderHeader(makeUser());
        expect(screen.getByRole("link", { name: "Todos" })).toHaveAttribute("href", "/todos");
        expect(screen.getByRole("button", { name: "Logout" })).toBeInTheDocument();
        expect(screen.queryByRole("link", { name: "Sign in" })).not.toBeInTheDocument();
        expect(screen.queryByRole("link", { name: "Sign up" })).not.toBeInTheDocument();
    });
});
