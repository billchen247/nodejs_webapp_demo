import { expect, test } from "@playwright/test";
import { addProject, addTodo, goTo, login, logout, register, uniqueUser } from "../shared/helpers";

test.describe("Firebase provider: full user workflow", () => {
    test("register -> todos -> projects -> logout -> protected routes -> login again", async ({ page }) => {
        const user = uniqueUser("fb");

        await test.step("register a new user (Firebase Auth)", async () => {
            await register(page, user);
            await expect(page.getByTestId("dashboard-user")).toContainText(user.name);
        });

        await test.step("create, update, complete and delete a todo (Firestore)", async () => {
            await goTo(page, "Todos");
            await addTodo(page, "Complete React assignment");

            await page.getByTestId("todo-edit").click();
            await page.getByTestId("todo-edit-input").fill("Complete React assignment (edited)");
            await page.getByTestId("todo-save").click();
            await expect(page.getByTestId("todo-title")).toHaveText("Complete React assignment (edited)");

            const toggle = page.getByTestId("todo-toggle");
            await toggle.click();
            await expect(toggle).toBeChecked();

            await page.getByTestId("todo-delete").click();
            await page.getByTestId("todo-delete-confirm").click();
            await expect(page.getByTestId("todo-item")).toHaveCount(0);
        });

        await test.step("create, update, view and delete a project", async () => {
            await goTo(page, "Projects");
            await addProject(page, "My React Project", "A project created for the course");

            await page.getByTestId("project-link").click();
            await expect(page.getByTestId("project-details-name")).toHaveText("My React Project");

            await page.getByTestId("project-edit").click();
            await page.getByTestId("project-name-input").fill("Renamed Project");
            await page.getByTestId("project-submit").click();
            await expect(page.getByTestId("project-details-name")).toHaveText("Renamed Project");

            await page.getByTestId("project-delete").click();
            await page.getByTestId("project-delete-confirm").click();
            await expect(page).toHaveURL(/\/projects$/);
            await expect(page.getByTestId("project-card")).toHaveCount(0);
        });

        await test.step("data persists across a full page reload (Firebase session persistence)", async () => {
            await goTo(page, "Todos");
            await addTodo(page, "Persistent todo");
            await page.reload();
            await expect(page.getByTestId("todo-title").filter({ hasText: "Persistent todo" })).toBeVisible();
        });

        await test.step("log out, then protected routes require authentication", async () => {
            await logout(page);
            for (const path of ["/dashboard", "/todos", "/projects", "/account", "/account/security"]) {
                await page.goto(path);
                await expect(page).toHaveURL(/\/login/);
            }
        });

        await test.step("log in again and the data is still there", async () => {
            await login(page, user);
            await goTo(page, "Todos");
            await expect(page.getByTestId("todo-title").filter({ hasText: "Persistent todo" })).toBeVisible();
        });
    });

    test("users cannot see each other's data", async ({ browser }) => {
        const a = await (await browser.newContext()).newPage();
        const b = await (await browser.newContext()).newPage();
        await register(a, uniqueUser("fb-a"));
        await goTo(a, "Todos");
        await addTodo(a, "Alice only");

        await register(b, uniqueUser("fb-b"));
        await goTo(b, "Todos");
        await expect(b.getByTestId("todo-item")).toHaveCount(0);
        await expect(b.getByText("Alice only")).toHaveCount(0);
    });
});
