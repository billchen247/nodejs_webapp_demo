import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import TodosPage from "../../pages/TodosPage.tsx";
import { createFakeTodoRepository, makeTodo, type FakeTodoRepository } from "../helpers/fakeRepositories.ts";

let todos: FakeTodoRepository;
const auth = vi.hoisted(() => ({ value: {} as unknown }));

vi.mock("../../hooks/useAuth.ts", () => ({
    useAuth: () => auth.value,
}));

function useRepository(repo: FakeTodoRepository) {
    todos = repo;
    auth.value = { services: { todos: repo } };
}

describe("TodosPage (with a mocked TodoRepository)", () => {
    beforeEach(() => {
        useRepository(createFakeTodoRepository());
    });

    it("shows loading, then the empty state", async () => {
        render(<TodosPage />);
        expect(screen.getByText("Loading todos...")).toBeInTheDocument();
        expect(await screen.findByText("No todos yet")).toBeInTheDocument();
    });

    it("shows an error state when loading fails", async () => {
        todos.failNext("Cannot reach server");
        render(<TodosPage />);
        expect(await screen.findByText("Cannot reach server")).toBeInTheDocument();
    });

    it("supports the full CRUD cycle", async () => {
        render(<TodosPage />);
        await screen.findByText("No todos yet");

        await userEvent.type(screen.getByTestId("todo-title-input"), "Write report");
        await userEvent.click(screen.getByTestId("add-todo"));
        const item = await screen.findByTestId("todo-item");
        expect(within(item).getByTestId("todo-title")).toHaveTextContent("Write report");

        await userEvent.click(within(item).getByTestId("todo-toggle"));
        await waitFor(() => expect(within(screen.getByTestId("todo-item")).getByTestId("todo-toggle")).toBeChecked());
        expect(screen.getByTestId("todo-progress")).toHaveTextContent("1 of 1 todos completed (100%)");

        await userEvent.click(within(screen.getByTestId("todo-item")).getByTestId("todo-edit"));
        const edit = screen.getByTestId("todo-edit-input");
        await userEvent.clear(edit);
        await userEvent.type(edit, "Write final report");
        await userEvent.click(screen.getByTestId("todo-save"));
        await waitFor(() =>
            expect(screen.getByTestId("todo-title")).toHaveTextContent("Write final report"),
        );

        await userEvent.click(screen.getByTestId("todo-delete"));
        await userEvent.click(screen.getByTestId("todo-delete-confirm"));
        expect(await screen.findByText("No todos yet")).toBeInTheDocument();
    });

    it("lists existing todos", async () => {
        useRepository(createFakeTodoRepository([makeTodo({ title: "One" }), makeTodo({ title: "Two", completed: true })]));
        render(<TodosPage />);
        expect(await screen.findAllByTestId("todo-item")).toHaveLength(2);
        expect(screen.getByTestId("todo-progress")).toHaveTextContent("1 of 2");
    });
});
