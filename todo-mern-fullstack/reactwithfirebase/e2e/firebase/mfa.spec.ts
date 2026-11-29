import { expect, test } from "@playwright/test";
import { register, uniqueUser } from "../shared/helpers";
import { verifyEmailViaEmulator } from "./emulator";

/*
 * The Firebase Auth emulator does NOT support TOTP MFA: its mfaEnrollment:start endpoint
 * rejects totpEnrollmentInfo ("Missing phoneEnrollmentInfo"; only phone MFA is emulated).
 * So enrollment, MFA-required sign-in, valid/invalid second-factor codes and unenrollment
 * can only be verified against a real Firebase project with Identity Platform.
 * See docs/MFA_MANUAL_TEST_PROCEDURE.md. Service-level logic is unit-tested with a mocked SDK
 * in src/tests/firebaseMfaService.test.ts.
 */
const NOT_IN_EMULATOR = "Auth emulator does not support TOTP MFA; verify manually (docs/MFA_MANUAL_TEST_PROCEDURE.md)";

test.describe("Firebase MFA: behaviour the emulator can exercise", () => {
    test("security page shows MFA as not enabled and offers enrollment", async ({ page }) => {
        await register(page, uniqueUser("fb-mfa"));
        await page.goto("/account/security");
        await expect(page.getByRole("heading", { name: /two-factor authentication/i })).toBeVisible();
        await page.getByRole("button", { name: /add or manage authenticator/i }).click();
        await expect(page).toHaveURL(/\/account\/security\/mfa/);
        await expect(page.getByText(/not enabled|no authenticator|no second factor/i).first()).toBeVisible();
    });

    test("enrollment is blocked in the UI until the email is verified", async ({ page }) => {
        await register(page, uniqueUser("fb-mfa-unverified"));
        await page.goto("/account/security/mfa");
        await expect(page.getByText(/verify your email address before enabling/i)).toBeVisible();
        await expect(page.getByRole("button", { name: "Start enrollment" })).toHaveCount(0);
    });

    test("with a verified email, a failed enrollment start is shown as an error (no QR code, no crash)", async ({ page }) => {
        const user = uniqueUser("fb-mfa-verified");
        await register(page, user);
        await verifyEmailViaEmulator(user.email);
        await page.goto("/account/security/mfa");
        await page.getByRole("button", { name: "Start enrollment" }).click();
        await expect(page.getByRole("alert")).toBeVisible();
        await expect(page.getByTestId("manual-secret")).toHaveCount(0);
        await expect(page.getByAltText(/qr code/i)).toHaveCount(0);
    });
});

test.describe("Firebase MFA: requires a real Firebase project", () => {
    test.skip(true, NOT_IN_EMULATOR);

    test("enroll TOTP with a valid code", async () => {});
    test("enroll TOTP with an invalid code is rejected", async () => {});
    test("MFA-required sign-in shows the challenge and does not authenticate before it completes", async () => {});
    test("valid second-factor code completes sign-in", async () => {});
    test("invalid second-factor code is rejected", async () => {});
    test("unenroll a factor after reauthentication", async () => {});
});
