import { expect, test } from "@playwright/test";
import { addProject, addTodo, goTo, login, logout, register, uniqueUser } from "../shared/helpers";

test.describe("MERN provider: full user workflow", () => {
    test("register -> todos -> projects -> logout -> protected routes -> login again", async ({ page }) => {
        const user = uniqueUser();

        await test.step("1. register a new user", async () => {
            await register(page, user);
            await expect(page.getByTestId("dashboard-user")).toContainText(user.name);
        });

        await test.step("create, update, complete and delete a todo", async () => {
            await goTo(page, "Todos");
            await expect(page.getByRole("heading", { name: "My Todos" })).toBeVisible();
            await addTodo(page, "Complete React assignment");

            await page.getByTestId("todo-edit").click();
            await page.getByTestId("todo-edit-input").fill("Complete React assignment (edited)");
            await page.getByTestId("todo-save").click();
            await expect(page.getByTestId("todo-title")).toHaveText("Complete React assignment (edited)");

            const toggle = page.getByTestId("todo-toggle");
            await toggle.click(); // controlled input: flips after the server round-trip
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
            await expect(page.getByTestId("project-details-description")).toHaveText("A project created for the course");

            await page.getByTestId("project-edit").click();
            await page.getByTestId("project-name-input").fill("Renamed Project");
            await page.getByTestId("project-submit").click();
            await expect(page.getByTestId("project-details-name")).toHaveText("Renamed Project");

            await page.getByTestId("project-delete").click();
            await page.getByTestId("project-delete-confirm").click();
            await expect(page).toHaveURL(/\/projects$/);
            await expect(page.getByTestId("project-card")).toHaveCount(0);
        });

        await test.step("logout", async () => {
            await logout(page);
        });

        await test.step("protected routes redirect to /login when logged out", async () => {
            for (const path of ["/dashboard", "/todos", "/projects", "/account", "/account/security"]) {
                await page.goto(path);
                await expect(page).toHaveURL(/\/login/);
            }
        });

        await test.step("login again and the app works", async () => {
            await login(page, user);
            await goTo(page, "Todos");
            await addTodo(page, "After second login");
            await expect(page.getByTestId("todo-item")).toHaveCount(1);
        });
    });

    test("data persists server-side across sessions", async ({ page }) => {
        const user = uniqueUser();
        await register(page, user);
        await goTo(page, "Todos");
        await addTodo(page, "Persistent todo");
        await logout(page);

        await login(page, user);
        await goTo(page, "Todos");
        await expect(page.getByTestId("todo-title").filter({ hasText: "Persistent todo" })).toBeVisible();
    });

    test("invalid credentials show an error and stay on /login", async ({ page }) => {
        await page.goto("/login");
        await page.getByLabel("Email").fill("nobody@example.com");
        await page.getByLabel("Password").fill("password123");
        await page.getByRole("button", { name: "Log In" }).click();
        await expect(page.getByRole("alert")).toBeVisible();
        await expect(page).toHaveURL(/\/login/);
    });

    test("MERN user sees supported-features list and no Firebase MFA controls", async ({ page }) => {
        const user = uniqueUser();
        await register(page, user);
        await page.getByRole("navigation").getByRole("link", { name: user.name }).click();
        await expect(page.getByRole("heading", { name: "Account" })).toBeVisible();
        await expect(page.getByText("Two-factor authentication", { exact: true })).toHaveCount(0);

        await page.getByRole("button", { name: "Security settings" }).click();
        await expect(page).toHaveURL(/\/account\/security/);
        await expect(page.getByRole("heading", { name: "Authentication on this backend" })).toBeVisible();
        await expect(page.getByText(/intentionally kept unchanged/)).toBeVisible();
        await expect(page.getByRole("button", { name: /enroll|authenticator/i })).toHaveCount(0);
    });

    test("the JWT is never stored in localStorage or sessionStorage", async ({ page }) => {
        await register(page, uniqueUser());
        await goTo(page, "Todos");
        const dump = await page.evaluate(() => ({
            local: JSON.stringify({ ...localStorage }),
            session: JSON.stringify({ ...sessionStorage }),
        }));
        expect(dump.local).toBe("{}");
        expect(dump.session).toBe("{}");
        expect(dump.local + dump.session).not.toMatch(/eyJ/);
    });

    test("reload loses the in-memory token and returns the user to /login (documented limitation)", async ({ page }) => {
        await register(page, uniqueUser());
        await page.reload();
        await expect(page).toHaveURL(/\/login/);
    });
});
