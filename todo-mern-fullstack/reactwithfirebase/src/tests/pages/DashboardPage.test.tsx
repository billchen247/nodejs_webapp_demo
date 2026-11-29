import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import DashboardPage from "../../pages/DashboardPage.tsx";
import {
    createFakeProjectRepository,
    createFakeTodoRepository,
    makeProject,
    makeTodo,
} from "../helpers/fakeRepositories.ts";

const todos = createFakeTodoRepository([makeTodo({ completed: true }), makeTodo()]);
const projects = createFakeProjectRepository([makeProject()]);

let auth: { user: unknown; isLoading?: boolean; services: unknown };
const signedIn = {
    user: { id: "u1", name: "Ada", email: "ada@example.com", role: "student", createdAt: "" },
    services: { todos, projects },
};

vi.mock("../../hooks/useAuth.ts", () => ({
    useAuth: () => auth,
}));

describe("DashboardPage", () => {
    beforeEach(() => {
        auth = signedIn;
    });

    it("shows a guest welcome with sign in / sign up links when signed out, without loading data", () => {
        const getTodos = vi.spyOn(todos, "getTodos");
        auth = { user: null, services: { todos, projects } };
        render(<MemoryRouter><DashboardPage /></MemoryRouter>);
        expect(screen.getByTestId("dashboard-guest")).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/login");
        expect(screen.getByRole("link", { name: "Sign up" })).toHaveAttribute("href", "/register");
        expect(screen.queryByTestId("dashboard-user")).not.toBeInTheDocument();
        expect(getTodos).not.toHaveBeenCalled();
    });

    it("shows a loading state instead of the guest view while the session is checked", () => {
        auth = { user: null, isLoading: true, services: { todos, projects } };
        render(<MemoryRouter><DashboardPage /></MemoryRouter>);
        expect(screen.queryByTestId("dashboard-guest")).not.toBeInTheDocument();
    });

    it("shows the current user and todo/project summaries", async () => {
        render(<MemoryRouter><DashboardPage /></MemoryRouter>);
        expect(screen.getByTestId("dashboard-user")).toHaveTextContent("Ada");
        expect(screen.getByTestId("dashboard-user")).toHaveTextContent("ada@example.com");
        const todoCard = await screen.findByTestId("dashboard-todos");
        expect(todoCard).toHaveTextContent("2");
        expect(todoCard).toHaveTextContent("1 completed");
        expect(screen.getByTestId("dashboard-projects")).toHaveTextContent("1");
        expect(screen.getByRole("link", { name: "Security settings" })).toHaveAttribute("href", "/account/security");
    });
});
