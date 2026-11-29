import { expect, test } from "@playwright/test";
import { login, logout, register, uniqueUser } from "../shared/helpers";
import { latestCode, resetPasswordViaEmulator, verifyEmailViaEmulator } from "./emulator";

test.describe("Firebase authentication features", () => {
    test("login with a wrong password shows an error and stays signed out", async ({ page }) => {
        const user = uniqueUser("fb-bad");
        await register(page, user);
        await logout(page);

        await page.getByLabel("Email").fill(user.email);
        await page.getByLabel("Password").fill("not-the-password");
        await page.getByRole("button", { name: "Log In" }).click();
        await expect(page.getByRole("alert")).toContainText(/incorrect email or password/i);
        await expect(page).toHaveURL(/\/login/);
    });

    test("duplicate registration is rejected with a friendly message", async ({ page }) => {
        const user = uniqueUser("fb-dup");
        await register(page, user);
        await logout(page);
        await page.goto("/register");
        await page.getByLabel("Name").fill(user.name);
        await page.getByLabel("Email").fill(user.email);
        await page.getByLabel("Password").fill(user.password);
        await page.getByRole("button", { name: "Register" }).click();
        await expect(page.getByRole("alert")).toContainText(/already exists/i);
    });

    test("email verification: banner shows until the emailed link is used", async ({ page }) => {
        const user = uniqueUser("fb-verify");
        await register(page, user);

        const banner = page.getByRole("region", { name: "Email verification" });
        await expect(banner).toBeVisible();
        await expect.poll(() => latestCode(user.email, "VERIFY_EMAIL")).toBeTruthy();

        await verifyEmailViaEmulator(user.email);
        await banner.getByRole("button", { name: "I have verified" }).click();
        await expect(banner).toBeHidden();

        await page.goto("/account");
        await expect(page.getByText(/verified/i).first()).toBeVisible();
    });

    test("password reset: request an email, set a new password, sign in with it", async ({ page }) => {
        const user = uniqueUser("fb-reset");
        await register(page, user);
        await logout(page);

        await page.goto("/reset-password");
        await page.getByLabel("Email").fill(user.email);
        await page.getByRole("button", { name: "Send reset link" }).click();
        await expect(page.getByText(/reset link has been sent/i)).toBeVisible();

        await expect.poll(() => latestCode(user.email, "PASSWORD_RESET")).toBeTruthy();
        await resetPasswordViaEmulator(user.email, "brand-new-pass1");

        await page.goto("/login");
        await page.getByLabel("Email").fill(user.email);
        await page.getByLabel("Password").fill(user.password);
        await page.getByRole("button", { name: "Log In" }).click();
        await expect(page.getByRole("alert")).toContainText(/incorrect/i);

        await login(page, { email: user.email, password: "brand-new-pass1" });
    });

    test("Google sign-in through the Auth emulator's fake provider popup", async ({ page }) => {
        await page.goto("/login");
        const popupPromise = page.waitForEvent("popup");
        await page.getByRole("button", { name: "Continue with Google" }).click();
        const popup = await popupPromise;

        await popup.waitForLoadState("domcontentloaded");
        await popup.getByRole("button", { name: /add new account/i }).click();
        await popup.getByRole("button", { name: /auto-generate user information/i }).click();
        await popup.getByRole("button", { name: /sign in with google/i }).click();

        await expect(page).toHaveURL(/\/dashboard/);
        await expect(page.getByTestId("dashboard-user")).toBeVisible();
        await page.goto("/account");
        await expect(page.getByText(/google/i).first()).toBeVisible();
    });

    test("closing the Google popup is handled as a cancellation, not a crash", async ({ page }) => {
        await page.goto("/login");
        const popupPromise = page.waitForEvent("popup");
        await page.getByRole("button", { name: "Continue with Google" }).click();
        const popup = await popupPromise;
        await popup.close();
        await expect(page.getByRole("alert")).toContainText(/cancel/i, { timeout: 20_000 });
        await expect(page).toHaveURL(/\/login/);
    });
});
