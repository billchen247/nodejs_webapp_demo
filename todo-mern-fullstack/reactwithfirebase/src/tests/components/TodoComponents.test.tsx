import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import TodoForm from "../../components/todos/TodoForm.tsx";
import TodoItem from "../../components/todos/TodoItem.tsx";
import TodoList from "../../components/todos/TodoList.tsx";
import TodoProgress from "../../components/todos/TodoProgress.tsx";
import { makeTodo } from "../helpers/fakeRepositories.ts";

describe("TodoForm", () => {
    it("rejects an empty title without calling onCreate", async () => {
        const onCreate = vi.fn();
        render(<TodoForm onCreate={onCreate} />);
        await userEvent.click(screen.getByTestId("add-todo"));
        expect(screen.getByText("Title is required.")).toBeInTheDocument();
        expect(onCreate).not.toHaveBeenCalled();
    });

    it("submits a trimmed title, clears the input and disables the button while submitting", async () => {
        let resolve: () => void = () => {};
        const onCreate = vi.fn(() => new Promise<void>((r) => { resolve = r; }));
        render(<TodoForm onCreate={onCreate} />);
        await userEvent.type(screen.getByTestId("todo-title-input"), "  Write tests  ");
        await userEvent.click(screen.getByTestId("add-todo"));
        expect(onCreate).toHaveBeenCalledWith("Write tests");
        expect(screen.getByTestId("add-todo")).toBeDisabled();
        resolve();
        await waitFor(() => expect(screen.getByTestId("todo-title-input")).toHaveValue(""));
        expect(screen.getByTestId("add-todo")).toBeEnabled();
    });

    it("shows the error when onCreate fails and keeps the typed title", async () => {
        render(<TodoForm onCreate={() => Promise.reject(new Error("Server down"))} />);
        await userEvent.type(screen.getByTestId("todo-title-input"), "Keep me");
        await userEvent.click(screen.getByTestId("add-todo"));
        expect(await screen.findByText("Server down")).toBeInTheDocument();
        expect(screen.getByTestId("todo-title-input")).toHaveValue("Keep me");
    });
});

describe("TodoItem", () => {
    const setup = (overrides = {}) => {
        const handlers = {
            onToggle: vi.fn().mockResolvedValue(undefined),
            onRename: vi.fn().mockResolvedValue(undefined),
            onDelete: vi.fn().mockResolvedValue(undefined),
        };
        render(
            <ul>
                <TodoItem todo={makeTodo({ id: "t1", title: "Buy milk", ...overrides })} {...handlers} />
            </ul>,
        );
        return handlers;
    };

    it("toggles completion", async () => {
        const handlers = setup();
        await userEvent.click(screen.getByTestId("todo-toggle"));
        expect(handlers.onToggle).toHaveBeenCalledWith("t1", true);
    });

    it("renames the todo and leaves edit mode", async () => {
        const handlers = setup();
        await userEvent.click(screen.getByTestId("todo-edit"));
        const input = screen.getByTestId("todo-edit-input");
        await userEvent.clear(input);
        await userEvent.type(input, "Buy oat milk");
        await userEvent.click(screen.getByTestId("todo-save"));
        expect(handlers.onRename).toHaveBeenCalledWith("t1", "Buy oat milk");
        await waitFor(() => expect(screen.queryByTestId("todo-edit-input")).not.toBeInTheDocument());
    });

    it("refuses an empty rename", async () => {
        const handlers = setup();
        await userEvent.click(screen.getByTestId("todo-edit"));
        await userEvent.clear(screen.getByTestId("todo-edit-input"));
        await userEvent.click(screen.getByTestId("todo-save"));
        expect(screen.getByRole("alert")).toHaveTextContent("Title is required.");
        expect(handlers.onRename).not.toHaveBeenCalled();
    });

    it("requires confirmation before deleting", async () => {
        const handlers = setup();
        await userEvent.click(screen.getByTestId("todo-delete"));
        expect(handlers.onDelete).not.toHaveBeenCalled();
        await userEvent.click(screen.getByTestId("todo-delete-confirm"));
        expect(handlers.onDelete).toHaveBeenCalledWith("t1");
    });

    it("can cancel a pending delete", async () => {
        const handlers = setup();
        await userEvent.click(screen.getByTestId("todo-delete"));
        await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
        expect(screen.queryByTestId("todo-delete-confirm")).not.toBeInTheDocument();
        expect(handlers.onDelete).not.toHaveBeenCalled();
    });

    it("surfaces an action error", async () => {
        const onToggle = vi.fn().mockRejectedValue(new Error("Toggle failed"));
        render(
            <ul>
                <TodoItem todo={makeTodo({ id: "t1" })} onToggle={onToggle} onRename={vi.fn()} onDelete={vi.fn()} />
            </ul>,
        );
        await userEvent.click(screen.getByTestId("todo-toggle"));
        expect(await screen.findByRole("alert")).toHaveTextContent("Toggle failed");
    });
});

describe("TodoList and TodoProgress", () => {
    it("renders the empty state when there are no todos", () => {
        render(<TodoList todos={[]} onToggle={vi.fn()} onRename={vi.fn()} onDelete={vi.fn()} />);
        expect(screen.getByText("No todos yet")).toBeInTheDocument();
    });

    it("renders one row per todo", () => {
        const todos = [makeTodo({ title: "A" }), makeTodo({ title: "B" })];
        render(<TodoList todos={todos} onToggle={vi.fn()} onRename={vi.fn()} onDelete={vi.fn()} />);
        expect(screen.getAllByTestId("todo-item")).toHaveLength(2);
    });

    it("computes completion progress", () => {
        const todos = [makeTodo({ completed: true }), makeTodo({ completed: false }), makeTodo({ completed: false }), makeTodo({ completed: true })];
        render(<TodoProgress todos={todos} />);
        expect(screen.getByTestId("todo-progress")).toHaveTextContent("2 of 4 todos completed (50%)");
    });
});
