import { describe, expect, it } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import MfaChallengePage from "../../pages/MfaChallengePage.tsx";
import TotpEnrollment from "../../components/security/TotpEnrollment.tsx";
import MfaFactorsManager from "../../components/security/MfaFactorsManager.tsx";
import EnrolledFactorsList from "../../components/security/EnrolledFactorsList.tsx";
import MfaStatus from "../../components/security/MfaStatus.tsx";
import ConfirmDialog from "../../components/security/ConfirmDialog.tsx";
import ReauthDialog from "../../components/security/ReauthDialog.tsx";
import { render } from "@testing-library/react";
import { useNavigate } from "react-router";
import { useAuth } from "../../app/AuthContext.tsx";
import {
    AppError,
    ERROR_CANCELLED,
    ERROR_MFA_CODE_REQUIRED,
    ERROR_REQUIRES_RECENT_LOGIN,
    type MfaFactor,
} from "../../domain/types/index.ts";
import {
    createFakeAuth,
    createFakeMfa,
    createFakeServices,
    makeUser,
    mfaRequired,
    renderWithApp,
} from "../helpers/fakeServices.tsx";

const factor: MfaFactor = { uid: "f1", displayName: "Authenticator app", enrolledAt: "2026-01-02T00:00:00.000Z" };
const location = () => screen.getByTestId("location").textContent;

describe("MfaChallengePage", () => {
    async function startChallenge(mfa = createFakeMfa([factor])) {
        const auth = createFakeAuth(null, true);
        auth.loginImpl = async () => {
            throw mfaRequired({ resolver: "r" });
        };
        const services = createFakeServices({ auth, mfa, firebaseLike: true });
        const { unmount } = await renderWithApp(
            <Harness />,
            services,
            { path: "/start", routes: [{ path: "/login/mfa", element: <MfaChallengePage /> }, { path: "/login", element: <div>login screen</div> }] },
        );
        void unmount;
        await userEvent.click(screen.getByText("start login"));
        await screen.findByRole("heading", { name: "Two-Factor Verification" });
        return mfa;
    }

    function Harness() {
        return <HarnessInner />;
    }
    function HarnessInner() {
        const auth = useAuth();
        const navigate = useNavigate();
        return (
            <button
                onClick={async () => {
                    const outcome = await auth.login({ email: "a@b.co", password: "pw" });
                    navigate(outcome === "mfa-required" ? "/login/mfa" : "/dashboard");
                }}
            >
                start login
            </button>
        );
    }

    it("redirects to login when there is no challenge in progress", async () => {
        await renderWithApp(<MfaChallengePage />, createFakeServices({ firebaseLike: true }), {
            path: "/login/mfa",
            routes: [{ path: "/login", element: <div>login screen</div> }],
        });
        expect(screen.getByText("login screen")).toBeInTheDocument();
    });

    it("keeps Verify disabled until six digits are entered", async () => {
        await startChallenge();
        const verify = screen.getByRole("button", { name: "Verify" });
        expect(verify).toBeDisabled();
        await userEvent.type(screen.getByLabelText("6-digit authenticator code"), "12345");
        expect(verify).toBeDisabled();
        await userEvent.type(screen.getByLabelText("6-digit authenticator code"), "6");
        expect(verify).toBeEnabled();
    });

    it("completes sign-in with a valid code and navigates to the dashboard", async () => {
        const mfa = createFakeMfa([factor]);
        let received: { resolver: unknown; code: string } | null = null;
        const original = mfa.completeSignIn;
        mfa.completeSignIn = async (resolver, code) => {
            received = { resolver, code };
            return original(resolver, code);
        };
        await startChallenge(mfa);
        await userEvent.type(screen.getByLabelText("6-digit authenticator code"), "123456");
        await userEvent.click(screen.getByRole("button", { name: "Verify" }));
        await waitFor(() => expect(location()).toBe("/dashboard"));
        expect(received).toEqual({ resolver: { resolver: "r" }, code: "123456" });
    });

    it("shows the error and clears the field when the code is invalid", async () => {
        const mfa = createFakeMfa([factor]);
        mfa.completeSignIn = async () => {
            throw new Error("That code is not valid. Check your authenticator app and try again.");
        };
        await startChallenge(mfa);
        await userEvent.type(screen.getByLabelText("6-digit authenticator code"), "000000");
        await userEvent.click(screen.getByRole("button", { name: "Verify" }));
        expect(await screen.findByRole("alert")).toHaveTextContent("not valid");
        expect(screen.getByLabelText("6-digit authenticator code")).toHaveValue("");
        expect(location()).toBe("/login/mfa");
    });

    it("shows an error when the code is expired or the challenge was rejected", async () => {
        const mfa = createFakeMfa([factor]);
        mfa.completeSignIn = async () => {
            throw new Error("Your sign-in attempt expired. Please log in again.");
        };
        await startChallenge(mfa);
        await userEvent.type(screen.getByLabelText("6-digit authenticator code"), "111111");
        await userEvent.click(screen.getByRole("button", { name: "Verify" }));
        expect(await screen.findByRole("alert")).toHaveTextContent("expired");
        expect(location()).toBe("/login/mfa");
    });

    it("lets the user cancel back to login, dropping the challenge", async () => {
        await startChallenge();
        await userEvent.click(screen.getByRole("button", { name: "Cancel and return to log in" }));
        await waitFor(() => expect(location()).toBe("/login"));
    });

    it("explains that lost-authenticator recovery is not an in-app bypass", async () => {
        await startChallenge();
        expect(screen.getByText(/Recovery is handled by Firebase account recovery/)).toBeInTheDocument();
    });
});

describe("TotpEnrollment", () => {
    async function setup(mfa = createFakeMfa(), emailVerified = true, onEnrolled = () => {}) {
        await renderWithApp(
            <TotpEnrollment emailVerified={emailVerified} onEnrolled={onEnrolled} />,
            createFakeServices({ auth: createFakeAuth(makeUser({ emailVerified }), true), mfa, firebaseLike: true }),
        );
        return mfa;
    }

    it("asks for email verification first", async () => {
        await setup(createFakeMfa(), false);
        expect(screen.getByRole("note")).toHaveTextContent("Verify your email address");
        expect(screen.queryByRole("button", { name: "Start enrollment" })).not.toBeInTheDocument();
    });

    it("explains support is missing on backends without MFA", async () => {
        await renderWithApp(<TotpEnrollment emailVerified onEnrolled={() => {}} />, createFakeServices());
        expect(screen.getByText("Two-factor authentication is not supported by this backend.")).toBeInTheDocument();
    });

    it("shows a QR code and the manual secret key after starting", async () => {
        await setup();
        await userEvent.click(screen.getByRole("button", { name: "Start enrollment" }));
        expect(await screen.findByTestId("manual-secret")).toHaveTextContent("JBSWY3DPEHPK3PXP");
        const qr = await screen.findByAltText("QR code to scan with your authenticator app");
        expect(qr).toHaveAttribute("src", expect.stringMatching(/^data:image\/png;base64,/));
    });

    it("enrolls with a valid code and reports success", async () => {
        let enrolled = 0;
        const mfa = await setup(createFakeMfa(), true, () => enrolled++);
        await userEvent.click(screen.getByRole("button", { name: "Start enrollment" }));
        await userEvent.type(await screen.findByLabelText("6-digit authenticator code"), "123456");
        await userEvent.click(screen.getByRole("button", { name: "Verify and enable" }));
        expect(await screen.findByRole("status")).toHaveTextContent("Two-factor authentication is now enabled.");
        expect(mfa.factors).toHaveLength(1);
        expect(enrolled).toBe(1);
        expect(screen.queryByTestId("manual-secret")).not.toBeInTheDocument();
    });

    it("keeps Verify disabled until six digits are entered", async () => {
        await setup();
        await userEvent.click(screen.getByRole("button", { name: "Start enrollment" }));
        await userEvent.type(await screen.findByLabelText("6-digit authenticator code"), "123");
        expect(screen.getByRole("button", { name: "Verify and enable" })).toBeDisabled();
    });

    it("shows an error for an invalid code and stays in enrollment", async () => {
        const mfa = createFakeMfa();
        mfa.finishTotpEnrollment = async () => {
            throw new Error("That code is not valid. Check your authenticator app and try again.");
        };
        await setup(mfa);
        await userEvent.click(screen.getByRole("button", { name: "Start enrollment" }));
        await userEvent.type(await screen.findByLabelText("6-digit authenticator code"), "999999");
        await userEvent.click(screen.getByRole("button", { name: "Verify and enable" }));
        expect(await screen.findByRole("alert")).toHaveTextContent("not valid");
        expect(screen.getByTestId("manual-secret")).toBeInTheDocument();
        expect(screen.queryByRole("status")).not.toBeInTheDocument();
    });

    it("can be cancelled before verifying", async () => {
        await setup();
        await userEvent.click(screen.getByRole("button", { name: "Start enrollment" }));
        await screen.findByTestId("manual-secret");
        await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
        expect(screen.getByRole("button", { name: "Start enrollment" })).toBeInTheDocument();
    });

    it("re-authenticates with the password and retries when Firebase demands a recent login", async () => {
        const mfa = createFakeMfa();
        let attempts = 0;
        let reauthed = false;
        const original = mfa.startTotpEnrollment;
        mfa.startTotpEnrollment = async () => {
            attempts++;
            if (!reauthed) throw new AppError(ERROR_REQUIRES_RECENT_LOGIN, "Please sign in again.");
            return original();
        };
        mfa.reauthenticate = async (input) => {
            expect(input.password).toBe("password123");
            reauthed = true;
        };
        await setup(mfa);
        await userEvent.click(screen.getByRole("button", { name: "Start enrollment" }));
        const dialog = await screen.findByRole("dialog");
        await userEvent.type(within(dialog).getByLabelText("Current password"), "password123");
        await userEvent.click(within(dialog).getByRole("button", { name: "Confirm" }));
        expect(await screen.findByTestId("manual-secret")).toBeInTheDocument();
        expect(attempts).toBe(2);
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
});

describe("EnrolledFactorsList, MfaStatus and ConfirmDialog", () => {
    it("lists factors and reports the factor to remove", async () => {
        const removed: string[] = [];
        render(<EnrolledFactorsList factors={[factor]} onRemove={(f) => removed.push(f.uid)} />);
        const list = screen.getByRole("list", { name: "Enrolled second factors" });
        expect(list).toHaveTextContent("Authenticator app");
        await userEvent.click(within(list).getByRole("button", { name: "Remove" }));
        expect(removed).toEqual(["f1"]);
    });

    it("shows an empty message", () => {
        render(<EnrolledFactorsList factors={[]} onRemove={() => {}} />);
        expect(screen.getByText("No second factors are enrolled.")).toBeInTheDocument();
    });

    it("reports MFA status", () => {
        const { rerender } = render(<MfaStatus factorCount={0} />);
        expect(screen.getByText("Not enabled")).toBeInTheDocument();
        rerender(<MfaStatus factorCount={1} />);
        expect(screen.getByText("Enabled (1 authenticator)")).toBeInTheDocument();
    });

    it("renders nothing when closed and wires confirm/cancel when open", async () => {
        let confirmed = 0;
        let cancelled = 0;
        const props = { title: "T", message: "M", onConfirm: () => confirmed++, onCancel: () => cancelled++ };
        const { rerender } = render(<ConfirmDialog open={false} {...props} />);
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        rerender(<ConfirmDialog open {...props} confirmLabel="Do it" />);
        await userEvent.click(screen.getByRole("button", { name: "Do it" }));
        await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
        expect([confirmed, cancelled]).toEqual([1, 1]);
    });
});

describe("MfaFactorsManager", () => {
    async function setup(mfa = createFakeMfa([factor])) {
        await renderWithApp(
            <MfaFactorsManager />,
            createFakeServices({ auth: createFakeAuth(makeUser({ emailVerified: true }), true), mfa, firebaseLike: true }),
        );
        return mfa;
    }

    it("shows enrolled factors and status", async () => {
        await setup();
        expect(await screen.findByText("Enabled (1 authenticator)")).toBeInTheDocument();
        expect(screen.getByRole("list", { name: "Enrolled second factors" })).toHaveTextContent("Authenticator app");
    });

    it("asks for confirmation before removing, and cancelling removes nothing", async () => {
        const mfa = await setup();
        await userEvent.click(await screen.findByRole("button", { name: "Remove" }));
        const dialog = screen.getByRole("dialog");
        expect(dialog).toHaveTextContent("Remove authenticator?");
        expect(mfa.factors).toHaveLength(1);
        await userEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        expect(mfa.factors).toHaveLength(1);
    });

    it("removes the factor after confirmation", async () => {
        const mfa = await setup();
        await userEvent.click(await screen.findByRole("button", { name: "Remove" }));
        await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Remove authenticator" }));
        expect(await screen.findByRole("status")).toHaveTextContent("Authenticator removed.");
        expect(mfa.factors).toHaveLength(0);
        expect(await screen.findByText("Not enabled")).toBeInTheDocument();
    });

    it("requires re-authentication when Firebase asks for a recent login, then removes", async () => {
        const mfa = createFakeMfa([factor]);
        let reauthed = false;
        const originalUnenroll = mfa.unenrollFactor;
        mfa.unenrollFactor = async (uid) => {
            if (!reauthed) throw new AppError(ERROR_REQUIRES_RECENT_LOGIN, "Please sign in again.");
            return originalUnenroll(uid);
        };
        mfa.reauthenticate = async () => {
            reauthed = true;
        };
        await setup(mfa);
        await userEvent.click(await screen.findByRole("button", { name: "Remove" }));
        await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Remove authenticator" }));
        const reauth = await screen.findByRole("form", { name: "Reauthenticate" });
        await userEvent.type(within(reauth).getByLabelText("Current password"), "password123");
        await userEvent.click(within(reauth).getByRole("button", { name: "Confirm" }));
        await waitFor(() => expect(mfa.factors).toHaveLength(0));
    });

    it("keeps the factor and shows no error when the user cancels re-authentication", async () => {
        const mfa = createFakeMfa([factor]);
        mfa.unenrollFactor = async () => {
            throw new AppError(ERROR_REQUIRES_RECENT_LOGIN, "Please sign in again.");
        };
        await setup(mfa);
        await userEvent.click(await screen.findByRole("button", { name: "Remove" }));
        await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Remove authenticator" }));
        const reauth = await screen.findByRole("form", { name: "Reauthenticate" });
        await userEvent.click(within(reauth.closest("[role=dialog]") as HTMLElement).getByRole("button", { name: "Cancel" }));
        await waitFor(() => expect(screen.queryByRole("form", { name: "Reauthenticate" })).not.toBeInTheDocument());
        expect(mfa.factors).toHaveLength(1);
        expect(screen.queryByRole("alert")).not.toBeInTheDocument();
        expect(ERROR_CANCELLED).toBe("CANCELLED");
    });

    it("shows an error if removal fails", async () => {
        const mfa = createFakeMfa([factor]);
        mfa.unenrollFactor = async () => {
            throw new Error("Network error");
        };
        await setup(mfa);
        await userEvent.click(await screen.findByRole("button", { name: "Remove" }));
        await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Remove authenticator" }));
        expect(await screen.findByRole("alert")).toHaveTextContent("Network error");
    });

    it("renders nothing on a backend without MFA", async () => {
        const { container } = await renderWithApp(<MfaFactorsManager />, createFakeServices());
        expect(container.querySelector("[role=status], ul")).toBeNull();
        expect(screen.queryByText(/Two-factor/)).not.toBeInTheDocument();
    });
});

describe("ReauthDialog", () => {
    it("asks for a TOTP code when the account has MFA", async () => {
        const mfa = createFakeMfa([factor]);
        const calls: unknown[] = [];
        mfa.reauthenticate = async (input) => {
            calls.push(input);
            if (!input.totpCode) throw new AppError(ERROR_MFA_CODE_REQUIRED, "Enter your authenticator code.");
        };
        let ok = 0;
        await renderWithApp(
            <ReauthDialog open onSuccess={() => ok++} onCancel={() => {}} />,
            createFakeServices({ auth: createFakeAuth(makeUser(), true), mfa, firebaseLike: true }),
        );
        await userEvent.type(screen.getByLabelText("Current password"), "password123");
        await userEvent.click(screen.getByRole("button", { name: "Confirm" }));
        await userEvent.type(await screen.findByLabelText("6-digit authenticator code"), "123456");
        await userEvent.click(screen.getByRole("button", { name: "Confirm" }));
        await waitFor(() => expect(ok).toBe(1));
        expect(calls).toHaveLength(2);
        expect(calls[1]).toMatchObject({ totpCode: "123456" });
    });

    it("shows an error for a wrong password and does not succeed", async () => {
        const mfa = createFakeMfa();
        mfa.reauthenticate = async () => {
            throw new Error("Incorrect email or password.");
        };
        let ok = 0;
        await renderWithApp(
            <ReauthDialog open onSuccess={() => ok++} onCancel={() => {}} />,
            createFakeServices({ auth: createFakeAuth(makeUser(), true), mfa, firebaseLike: true }),
        );
        await userEvent.type(screen.getByLabelText("Current password"), "bad");
        await userEvent.click(screen.getByRole("button", { name: "Confirm" }));
        expect(await screen.findByRole("alert")).toHaveTextContent("Incorrect");
        expect(ok).toBe(0);
    });

    it("offers Google re-authentication for Google accounts", async () => {
        const auth = createFakeAuth(makeUser(), true);
        auth.getAuthProvider = () => "google";
        const mfa = createFakeMfa();
        const inputs: unknown[] = [];
        mfa.reauthenticate = async (input) => {
            inputs.push(input);
        };
        await renderWithApp(
            <ReauthDialog open onSuccess={() => {}} onCancel={() => {}} />,
            createFakeServices({ auth, mfa, firebaseLike: true }),
        );
        expect(screen.queryByLabelText("Current password")).not.toBeInTheDocument();
        await userEvent.click(screen.getByRole("button", { name: "Re-authenticate with Google" }));
        await waitFor(() => expect(inputs).toHaveLength(1));
        expect(inputs[0]).toMatchObject({ useGoogle: true });
    });

    it("renders nothing when closed", async () => {
        await renderWithApp(
            <ReauthDialog open={false} onSuccess={() => {}} onCancel={() => {}} />,
            createFakeServices({ firebaseLike: true }),
        );
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
});
