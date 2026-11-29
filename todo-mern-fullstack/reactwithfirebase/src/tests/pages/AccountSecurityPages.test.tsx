import { describe, expect, it } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import AccountPage from "../../pages/AccountPage.tsx";
import SecuritySettingsPage from "../../pages/SecuritySettingsPage.tsx";
import NotFoundPage from "../../pages/NotFoundPage.tsx";
import type { MfaFactor } from "../../domain/types/index.ts";
import { createFakeAuth, createFakeMfa, createFakeServices, makeUser, renderWithApp } from "../helpers/fakeServices.tsx";

const factor: MfaFactor = { uid: "f1", displayName: "Authenticator app", enrolledAt: "2026-01-02T00:00:00.000Z" };
const location = () => screen.getByTestId("location").textContent;

function firebaseServices(userOverrides = {}, factors: MfaFactor[] = [factor]) {
    const auth = createFakeAuth(
        makeUser({ emailVerified: true, providers: ["password"], ...userOverrides }),
        true,
    );
    const mfa = createFakeMfa(factors);
    return { auth, mfa, services: createFakeServices({ auth, mfa, firebaseLike: true }) };
}

describe("AccountPage", () => {
    it("shows profile, verification status, providers and MFA status for Firebase", async () => {
        const { services } = firebaseServices({ providers: ["password", "google.com"] });
        await renderWithApp(<AccountPage />, services);
        expect(screen.getByText("student@example.com")).toBeInTheDocument();
        expect(screen.getByText(/Email verified:/).parentElement).toHaveTextContent("Yes");
        expect(screen.getByText(/Sign-in methods:/).parentElement).toHaveTextContent("Email/password, Google");
        expect(await screen.findByText("Enabled (1 authenticator)")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Remove" })).toBeInTheDocument();
    });

    it("shows an unverified email as No", async () => {
        const { services } = firebaseServices({ emailVerified: false });
        await renderWithApp(<AccountPage />, services);
        expect(screen.getByText(/Email verified:/).parentElement).toHaveTextContent("No");
    });

    it("shows no MFA section and no verification line for MERN", async () => {
        const services = createFakeServices({ auth: createFakeAuth(makeUser(), false) });
        await renderWithApp(<AccountPage />, services);
        expect(screen.getByText("Test Student")).toBeInTheDocument();
        expect(screen.getByText(/Email\/password \(existing MERN API\)/)).toBeInTheDocument();
        expect(screen.queryByText(/Email verified/)).not.toBeInTheDocument();
        expect(screen.queryByRole("heading", { name: "Two-factor authentication" })).not.toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Remove" })).not.toBeInTheDocument();
    });

    it("navigates to security settings", async () => {
        await renderWithApp(<AccountPage />, createFakeServices({ auth: createFakeAuth(makeUser(), false) }));
        await userEvent.click(screen.getByRole("button", { name: "Security settings" }));
        expect(location()).toBe("/account/security");
    });

    it("logs out and goes to /login", async () => {
        const services = createFakeServices({ auth: createFakeAuth(makeUser(), false) });
        await renderWithApp(<AccountPage />, services);
        await userEvent.click(screen.getByRole("button", { name: "Log Out" }));
        await waitFor(() => expect(location()).toBe("/login"));
    });
});

describe("SecuritySettingsPage", () => {
    it("shows email status, password reset, MFA factors and enroll control for Firebase", async () => {
        const { services } = firebaseServices();
        await renderWithApp(<SecuritySettingsPage />, services);
        expect(screen.getByText("student@example.com")).toBeInTheDocument();
        expect(screen.getByText(/Verified:/).parentElement).toHaveTextContent("Yes");
        expect(screen.queryByRole("button", { name: "Send verification email" })).not.toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Send password reset email" })).toBeEnabled();
        expect(await screen.findByText("Enabled (1 authenticator)")).toBeInTheDocument();
        expect(screen.getByRole("list", { name: "Enrolled second factors" })).toHaveTextContent("Authenticator app");
        expect(screen.getByRole("button", { name: "Remove" })).toBeInTheDocument();
        await userEvent.click(screen.getByRole("button", { name: "Add or manage authenticator" }));
        expect(location()).toBe("/account/security/mfa");
    });

    it("offers to send a verification email when unverified, and reports success", async () => {
        const { auth, services } = firebaseServices({ emailVerified: false });
        let sent = 0;
        auth.sendEmailVerification = async () => {
            sent++;
        };
        await renderWithApp(<SecuritySettingsPage />, services);
        await userEvent.click(screen.getByRole("button", { name: "Send verification email" }));
        expect(await screen.findByRole("status")).toHaveTextContent("Verification email sent.");
        expect(sent).toBe(1);
    });

    it("shows an error when sending fails", async () => {
        const { auth, services } = firebaseServices({ emailVerified: false });
        auth.sendEmailVerification = async () => {
            throw new Error("Too many requests");
        };
        await renderWithApp(<SecuritySettingsPage />, services);
        await userEvent.click(screen.getByRole("button", { name: "Send verification email" }));
        expect(await screen.findByRole("alert")).toHaveTextContent("Too many requests");
    });

    it("sends a password reset to the account email", async () => {
        const { auth, services } = firebaseServices();
        const emails: string[] = [];
        auth.sendPasswordReset = async (email: string) => {
            emails.push(email);
        };
        await renderWithApp(<SecuritySettingsPage />, services);
        await userEvent.click(screen.getByRole("button", { name: "Send password reset email" }));
        expect(await screen.findByRole("status")).toHaveTextContent("Password reset email sent.");
        expect(emails).toEqual(["student@example.com"]);
    });

    it("disables password reset for Google-only accounts", async () => {
        const { services } = firebaseServices({ providers: ["google.com"] });
        await renderWithApp(<SecuritySettingsPage />, services);
        expect(screen.getByRole("button", { name: "Send password reset email" })).toBeDisabled();
        expect(screen.getByText(/signs in with Google/)).toBeInTheDocument();
    });

    it("lets the user remove a factor with confirmation", async () => {
        const { mfa, services } = firebaseServices();
        await renderWithApp(<SecuritySettingsPage />, services);
        await userEvent.click(await screen.findByRole("button", { name: "Remove" }));
        await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Remove authenticator" }));
        await waitFor(() => expect(mfa.factors).toHaveLength(0));
        expect(await screen.findByText("Not enabled")).toBeInTheDocument();
    });

    it("shows NO MFA controls and explains MFA is intentionally not implemented for MERN", async () => {
        const services = createFakeServices({ auth: createFakeAuth(makeUser(), false) });
        await renderWithApp(<SecuritySettingsPage />, services);
        expect(screen.getByText(/intentionally kept unchanged, so it does not\s+implement MFA/)).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Add or manage authenticator" })).not.toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Remove" })).not.toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Send verification email" })).not.toBeInTheDocument();
        expect(screen.queryByText(/Enabled|Not enabled/)).not.toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Back to account" })).toHaveAttribute("href", "/account");
    });
});

describe("NotFoundPage", () => {
    it("shows 404 with a link home", () => {
        render(
            <MemoryRouter>
                <NotFoundPage />
            </MemoryRouter>,
        );
        expect(screen.getByRole("heading", { name: /404/ })).toBeInTheDocument();
        expect(screen.getByRole("link")).toHaveAttribute("href", "/");
    });
});
