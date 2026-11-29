import { describe, expect, it } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import LoginForm from "../../components/auth/LoginForm.tsx";
import RegisterForm from "../../components/auth/RegisterForm.tsx";
import GoogleSignInButton from "../../components/auth/GoogleSignInButton.tsx";
import PasswordResetForm from "../../components/auth/PasswordResetForm.tsx";
import EmailVerificationBanner from "../../components/auth/EmailVerificationBanner.tsx";
import MfaCodeInput from "../../components/auth/MfaCodeInput.tsx";
import { AppError, ERROR_CANCELLED } from "../../domain/types/index.ts";
import { createFakeAuth, createFakeServices, makeUser, mfaRequired, renderWithApp } from "../helpers/fakeServices.tsx";
import { useState } from "react";
import { render } from "@testing-library/react";

const location = () => screen.getByTestId("location").textContent;

describe("LoginForm", () => {
    it("logs in and navigates to the dashboard", async () => {
        await renderWithApp(<LoginForm />, createFakeServices());
        await userEvent.type(screen.getByLabelText("Email"), "student@example.com");
        await userEvent.type(screen.getByLabelText("Password"), "password123");
        await userEvent.click(screen.getByRole("button", { name: "Log In" }));
        await waitFor(() => expect(location()).toBe("/dashboard"));
    });

    it("shows the error message when login fails and stays on the page", async () => {
        const auth = createFakeAuth();
        auth.loginImpl = async () => {
            throw new Error("Invalid email or password.");
        };
        await renderWithApp(<LoginForm />, createFakeServices({ auth }), { path: "/login" });
        await userEvent.type(screen.getByLabelText("Email"), "a@b.co");
        await userEvent.type(screen.getByLabelText("Password"), "wrong");
        await userEvent.click(screen.getByRole("button", { name: "Log In" }));
        expect(await screen.findByRole("alert")).toHaveTextContent("Invalid email or password.");
        expect(location()).toBe("/login");
    });

    it("disables the button and shows progress while logging in", async () => {
        const auth = createFakeAuth();
        let release!: () => void;
        auth.loginImpl = () =>
            new Promise((resolve) => {
                release = () => resolve(makeUser());
            });
        await renderWithApp(<LoginForm />, createFakeServices({ auth }));
        await userEvent.type(screen.getByLabelText("Email"), "a@b.co");
        await userEvent.type(screen.getByLabelText("Password"), "pw");
        await userEvent.click(screen.getByRole("button", { name: "Log In" }));
        expect(screen.getByRole("button", { name: "Logging in..." })).toBeDisabled();
        release();
        await waitFor(() => expect(location()).toBe("/dashboard"));
    });

    it("routes to the MFA challenge when a second factor is required", async () => {
        const auth = createFakeAuth(null, true);
        auth.loginImpl = async () => {
            throw mfaRequired();
        };
        await renderWithApp(<LoginForm />, createFakeServices({ auth, firebaseLike: true }), { path: "/login" });
        await userEvent.type(screen.getByLabelText("Email"), "a@b.co");
        await userEvent.type(screen.getByLabelText("Password"), "pw");
        await userEvent.click(screen.getByRole("button", { name: "Log In" }));
        await waitFor(() => expect(location()).toBe("/login/mfa"));
    });

    it("offers password reset and Google only when the backend supports them", async () => {
        const { unmount } = await renderWithApp(<LoginForm />, createFakeServices());
        expect(screen.queryByText("Forgot your password?")).not.toBeInTheDocument();
        expect(screen.queryByRole("button", { name: /google/i })).not.toBeInTheDocument();
        unmount();
        await renderWithApp(<LoginForm />, createFakeServices({ firebaseLike: true }));
        expect(screen.getByText("Forgot your password?")).toHaveAttribute("href", "/reset-password");
        expect(screen.getByRole("button", { name: /google/i })).toBeInTheDocument();
    });

    it("labels its inputs and marks them required", async () => {
        await renderWithApp(<LoginForm />, createFakeServices());
        expect(screen.getByLabelText("Email")).toBeRequired();
        expect(screen.getByLabelText("Password")).toHaveAttribute("autocomplete", "current-password");
    });
});

describe("RegisterForm", () => {
    it("registers and navigates to the dashboard", async () => {
        await renderWithApp(<RegisterForm />, createFakeServices());
        await userEvent.type(screen.getByLabelText("Name"), "New Student");
        await userEvent.type(screen.getByLabelText("Email"), "new@example.com");
        await userEvent.type(screen.getByLabelText("Password"), "password123");
        await userEvent.click(screen.getByRole("button", { name: "Register" }));
        await waitFor(() => expect(location()).toBe("/dashboard"));
    });

    it("validates required fields and the minimum password length natively", async () => {
        await renderWithApp(<RegisterForm />, createFakeServices());
        expect(screen.getByLabelText("Name")).toBeRequired();
        expect(screen.getByLabelText("Email")).toBeRequired();
        expect(screen.getByLabelText("Password")).toHaveAttribute("minlength", "8");
        expect(screen.getByLabelText("Password")).toHaveAttribute("autocomplete", "new-password");
    });

    it("shows a registration error and allows dismissing it", async () => {
        const auth = createFakeAuth();
        auth.register = async () => {
            throw new Error("Email already in use.");
        };
        await renderWithApp(<RegisterForm />, createFakeServices({ auth }), { path: "/register" });
        await userEvent.type(screen.getByLabelText("Name"), "N");
        await userEvent.type(screen.getByLabelText("Email"), "dup@example.com");
        await userEvent.type(screen.getByLabelText("Password"), "password123");
        await userEvent.click(screen.getByRole("button", { name: "Register" }));
        expect(await screen.findByRole("alert")).toHaveTextContent("Email already in use.");
        expect(location()).toBe("/register");
        await userEvent.click(screen.getByLabelText("Dismiss error"));
        expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });

    it("shows a loading state while registering", async () => {
        const auth = createFakeAuth();
        let release!: () => void;
        auth.register = () =>
            new Promise((resolve) => {
                release = () => resolve(makeUser());
            });
        await renderWithApp(<RegisterForm />, createFakeServices({ auth }));
        await userEvent.type(screen.getByLabelText("Name"), "N");
        await userEvent.type(screen.getByLabelText("Email"), "n@example.com");
        await userEvent.type(screen.getByLabelText("Password"), "password123");
        await userEvent.click(screen.getByRole("button", { name: "Register" }));
        expect(screen.getByRole("button", { name: "Registering..." })).toBeDisabled();
        release();
        await waitFor(() => expect(location()).toBe("/dashboard"));
    });
});

describe("GoogleSignInButton", async () => {
    const click = () => userEvent.click(screen.getByRole("button", { name: "Continue with Google" }));

    it("renders nothing when the backend has no Google support", async () => {
        await renderWithApp(<GoogleSignInButton />, createFakeServices());
        expect(screen.queryByRole("button")).not.toBeInTheDocument();
    });

    it("signs in and navigates to the dashboard", async () => {
        await renderWithApp(<GoogleSignInButton />, createFakeServices({ firebaseLike: true }));
        await click();
        await waitFor(() => expect(location()).toBe("/dashboard"));
    });

    it("shows a friendly message when the user closes the popup", async () => {
        const auth = createFakeAuth(null, true);
        auth.googleImpl = async () => {
            throw new AppError(ERROR_CANCELLED, "popup closed");
        };
        await renderWithApp(<GoogleSignInButton />, createFakeServices({ auth, firebaseLike: true }), { path: "/login" });
        await click();
        expect(await screen.findByRole("alert")).toHaveTextContent("Google sign-in was cancelled.");
        expect(location()).toBe("/login");
    });

    it("shows the account-exists conflict message", async () => {
        const auth = createFakeAuth(null, true);
        auth.googleImpl = async () => {
            throw new AppError(
                "auth/account-exists-with-different-credential",
                "An account already exists with this email using a different sign-in method.",
            );
        };
        await renderWithApp(<GoogleSignInButton />, createFakeServices({ auth, firebaseLike: true }), { path: "/login" });
        await click();
        expect(await screen.findByRole("alert")).toHaveTextContent("different sign-in method");
    });

    it("routes to the MFA challenge when Google sign-in needs a second factor", async () => {
        const auth = createFakeAuth(null, true);
        auth.googleImpl = async () => {
            throw mfaRequired();
        };
        await renderWithApp(<GoogleSignInButton />, createFakeServices({ auth, firebaseLike: true }), { path: "/login" });
        await click();
        await waitFor(() => expect(location()).toBe("/login/mfa"));
    });
});

describe("PasswordResetForm", () => {
    it("sends the reset email and shows a non-enumerating confirmation", async () => {
        const auth = createFakeAuth(null, true);
        let sentTo = "";
        auth.sendPasswordReset = async (email) => {
            sentTo = email;
        };
        await renderWithApp(<PasswordResetForm />, createFakeServices({ auth, firebaseLike: true }));
        await userEvent.type(screen.getByLabelText("Email"), "student@example.com");
        await userEvent.click(screen.getByRole("button", { name: "Send reset link" }));
        expect(await screen.findByRole("status")).toHaveTextContent("If an account exists for that email");
        expect(sentTo).toBe("student@example.com");
    });

    it("shows an error when sending fails", async () => {
        const auth = createFakeAuth(null, true);
        auth.sendPasswordReset = async () => {
            throw new Error("Too many requests. Try again later.");
        };
        await renderWithApp(<PasswordResetForm />, createFakeServices({ auth, firebaseLike: true }));
        await userEvent.type(screen.getByLabelText("Email"), "student@example.com");
        await userEvent.click(screen.getByRole("button", { name: "Send reset link" }));
        expect(await screen.findByRole("alert")).toHaveTextContent("Too many requests");
        expect(screen.queryByRole("status")).not.toBeInTheDocument();
    });

    it("explains when the backend has no password reset", async () => {
        await renderWithApp(<PasswordResetForm />, createFakeServices());
        expect(screen.getByText("Password reset is not available for this backend.")).toBeInTheDocument();
    });
});

describe("EmailVerificationBanner", () => {
    it("is hidden when the email is verified, the user is signed out, or the backend lacks the capability", async () => {
        const verified = createFakeAuth(makeUser({ emailVerified: true }), true);
        const { unmount } = await renderWithApp(<EmailVerificationBanner />, createFakeServices({ auth: verified, firebaseLike: true }));
        expect(screen.queryByRole("region")).not.toBeInTheDocument();
        unmount();

        const signedOut = createFakeAuth(null, true);
        const second = await renderWithApp(<EmailVerificationBanner />, createFakeServices({ auth: signedOut, firebaseLike: true }));
        expect(screen.queryByRole("region")).not.toBeInTheDocument();
        second.unmount();

        const mern = createFakeAuth(makeUser({ emailVerified: false }));
        await renderWithApp(<EmailVerificationBanner />, createFakeServices({ auth: mern }));
        expect(screen.queryByRole("region")).not.toBeInTheDocument();
    });

    it("resends the verification email", async () => {
        const auth = createFakeAuth(makeUser({ emailVerified: false }), true);
        let calls = 0;
        auth.sendEmailVerification = async () => {
            calls++;
        };
        await renderWithApp(<EmailVerificationBanner />, createFakeServices({ auth, firebaseLike: true }));
        expect(await screen.findByRole("region", { name: "Email verification" })).toHaveTextContent("student@example.com");
        await userEvent.click(screen.getByRole("button", { name: "Resend email" }));
        expect(await screen.findByRole("status")).toHaveTextContent("Verification email sent.");
        expect(calls).toBe(1);
    });

    it("shows an error when resending fails", async () => {
        const auth = createFakeAuth(makeUser({ emailVerified: false }), true);
        auth.sendEmailVerification = async () => {
            throw new Error("Too many requests.");
        };
        await renderWithApp(<EmailVerificationBanner />, createFakeServices({ auth, firebaseLike: true }));
        await userEvent.click(await screen.findByRole("button", { name: "Resend email" }));
        expect(await screen.findByRole("status")).toHaveTextContent("Too many requests.");
    });

    it("hides itself after the user verifies and refreshes", async () => {
        const auth = createFakeAuth(makeUser({ emailVerified: false }), true);
        auth.reloadUser = async () => {
            auth.setUser(makeUser({ emailVerified: true }));
        };
        await renderWithApp(<EmailVerificationBanner />, createFakeServices({ auth, firebaseLike: true }));
        await userEvent.click(await screen.findByRole("button", { name: "I have verified" }));
        await waitFor(() => expect(screen.queryByRole("region")).not.toBeInTheDocument());
    });
});

describe("MfaCodeInput", () => {
    function Harness() {
        const [value, setValue] = useState("");
        return (
            <>
                <MfaCodeInput value={value} onChange={setValue} />
                <output data-testid="value">{value}</output>
            </>
        );
    }

    it("accepts only digits, capped at six", async () => {
        render(<Harness />);
        await userEvent.type(screen.getByLabelText("6-digit authenticator code"), "12a3-456789");
        expect(screen.getByTestId("value")).toHaveTextContent("123456");
    });

    it("is configured for one-time codes", () => {
        render(<Harness />);
        const input = screen.getByLabelText("6-digit authenticator code");
        expect(input).toHaveAttribute("autocomplete", "one-time-code");
        expect(input).toHaveAttribute("inputmode", "numeric");
        expect(input).toBeRequired();
    });
});
