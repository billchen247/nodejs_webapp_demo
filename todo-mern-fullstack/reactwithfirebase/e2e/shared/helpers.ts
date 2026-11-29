import { expect, type Page } from "@playwright/test";

export const PASSWORD = "password123";

export function uniqueUser(prefix = "student") {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    return { name: `Student ${id}`, email: `${prefix}-${id}@example.com`, password: PASSWORD };
}

export async function register(page: Page, user: { name: string; email: string; password: string }) {
    await page.goto("/register");
    await page.getByLabel("Name").fill(user.name);
    await page.getByLabel("Email").fill(user.email);
    await page.getByLabel("Password").fill(user.password);
    await page.getByRole("button", { name: "Register" }).click();
    await expect(page).toHaveURL(/\/dashboard/);
}

export async function login(page: Page, user: { email: string; password: string }) {
    await page.goto("/login");
    await page.getByLabel("Email").fill(user.email);
    await page.getByLabel("Password").fill(user.password);
    await page.getByRole("button", { name: "Log In" }).click();
    await expect(page).toHaveURL(/\/dashboard/);
}

export async function logout(page: Page) {
    await page.getByRole("button", { name: "Logout" }).click();
    await expect(page).toHaveURL(/\/login/);
}

/* Client-side navigation (no reload): the MERN token only lives in memory. */
export async function goTo(page: Page, name: "Dashboard" | "Todos" | "Projects") {
    await page.getByRole("navigation").getByRole("link", { name, exact: true }).click();
}

export async function addTodo(page: Page, title: string) {
    await page.getByTestId("todo-title-input").fill(title);
    await page.getByTestId("add-todo").click();
    await expect(page.getByTestId("todo-title").filter({ hasText: title })).toBeVisible();
}

export async function addProject(page: Page, name: string, description = "") {
    await page.getByTestId("project-name-input").fill(name);
    if (description) await page.getByTestId("project-description-input").fill(description);
    await page.getByTestId("project-submit").click();
    await expect(page.getByTestId("project-card").filter({ hasText: name })).toBeVisible();
}
