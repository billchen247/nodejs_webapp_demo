import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import ProjectsPage from "../../pages/ProjectsPage.tsx";
import ProjectDetailsPage from "../../pages/ProjectDetailsPage.tsx";
import { createFakeProjectRepository, makeProject, type FakeProjectRepository } from "../helpers/fakeRepositories.ts";

let projects: FakeProjectRepository;
const auth = vi.hoisted(() => ({ value: {} as unknown }));

vi.mock("../../hooks/useAuth.ts", () => ({
    useAuth: () => auth.value,
}));

function useRepository(repo: FakeProjectRepository) {
    projects = repo;
    auth.value = { services: { projects: repo } };
}

function renderApp(initialPath: string) {
    return render(
        <MemoryRouter initialEntries={[initialPath]}>
            <Routes>
                <Route path="/projects" element={<ProjectsPage />} />
                <Route path="/projects/:projectId" element={<ProjectDetailsPage />} />
            </Routes>
        </MemoryRouter>,
    );
}

describe("ProjectsPage", () => {
    beforeEach(() => {
        useRepository(createFakeProjectRepository());
    });

    it("shows loading, then the empty state", async () => {
        renderApp("/projects");
        expect(screen.getByText("Loading projects...")).toBeInTheDocument();
        expect(await screen.findByText("No projects yet")).toBeInTheDocument();
    });

    it("shows an error state when loading fails", async () => {
        projects.failNext("Boom");
        renderApp("/projects");
        expect(await screen.findByText("Boom")).toBeInTheDocument();
    });

    it("validates a missing name", async () => {
        renderApp("/projects");
        await screen.findByText("No projects yet");
        await userEvent.click(screen.getByTestId("project-submit"));
        expect(screen.getByText("Project name is required.")).toBeInTheDocument();
    });

    it("creates then deletes a project (with confirmation)", async () => {
        renderApp("/projects");
        await screen.findByText("No projects yet");
        await userEvent.type(screen.getByTestId("project-name-input"), "React Course");
        await userEvent.type(screen.getByTestId("project-description-input"), "Final project");
        await userEvent.click(screen.getByTestId("project-submit"));

        const card = await screen.findByTestId("project-card");
        expect(card).toHaveTextContent("React Course");
        expect(card).toHaveTextContent("Final project");
        expect(screen.getByTestId("project-name-input")).toHaveValue("");

        await userEvent.click(screen.getByTestId("project-delete"));
        await userEvent.click(screen.getByTestId("project-delete-confirm"));
        expect(await screen.findByText("No projects yet")).toBeInTheDocument();
    });
});

describe("ProjectDetailsPage", () => {
    it("shows details, edits name/description, and deletes", async () => {
        const seeded = makeProject({ id: "p1", name: "Original", description: "Old text" });
        useRepository(createFakeProjectRepository([seeded]));
        renderApp("/projects/p1");

        expect(await screen.findByTestId("project-details-name")).toHaveTextContent("Original");
        expect(screen.getByTestId("project-details-description")).toHaveTextContent("Old text");

        await userEvent.click(screen.getByTestId("project-edit"));
        const name = screen.getByTestId("project-name-input");
        await userEvent.clear(name);
        await userEvent.type(name, "Renamed");
        const description = screen.getByTestId("project-description-input");
        await userEvent.clear(description);
        await userEvent.type(description, "New text");
        await userEvent.click(screen.getByTestId("project-submit"));

        await waitFor(() => expect(screen.getByTestId("project-details-name")).toHaveTextContent("Renamed"));
        expect(screen.getByTestId("project-details-description")).toHaveTextContent("New text");

        await userEvent.click(screen.getByTestId("project-delete"));
        await userEvent.click(screen.getByTestId("project-delete-confirm"));
        expect(await screen.findByText("No projects yet")).toBeInTheDocument();
    });

    it("shows an error for a project that does not exist", async () => {
        useRepository(createFakeProjectRepository());
        renderApp("/projects/missing");
        expect(await screen.findByText("Project not found.")).toBeInTheDocument();
    });
});
