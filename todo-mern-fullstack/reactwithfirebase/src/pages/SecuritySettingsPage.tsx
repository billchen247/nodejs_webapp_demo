/* =============================================================================
 * src/pages/SecuritySettingsPage.tsx — Security and MFA settings
 * =============================================================================
 *
 * @author Bill Chen
 * ===========================================================================
 */

import { useNavigate } from "react-router";
import { useAuth } from "../app/AuthContext.tsx";
import { useMfa } from "../hooks/useMfa.ts";

export default function SecuritySettingsPage() {
    const navigate = useNavigate();
    const { services } = useAuth();
    const mfa = useMfa();

    return (
        <div style={{ padding: "2rem", maxWidth: "600px", margin: "0 auto" }}>
            <h1>Security Settings</h1>

            <div
                style={{
                    padding: "1rem",
                    border: `1px solid var(--color-border)`,
                    borderRadius: "4px",
                    marginBottom: "2rem",
                }}
            >
                <h2>Two-Factor Authentication (2FA)</h2>
                {services.capabilities.supportsMfa ? (
                    <div>
                        <p>MFA is available on this account.</p>
                        <button
                            onClick={() => navigate("/account/security/mfa")}
                        >
                            Manage MFA
                        </button>
                    </div>
                ) : (
                    <p>MFA is not available for the {import.meta.env.VITE_BACKEND} backend.</p>
                )}
            </div>

            <div
                style={{
                    padding: "1rem",
                    border: `1px solid var(--color-border)`,
                    borderRadius: "4px",
                }}
            >
                <h2>Email Verification</h2>
                {services.capabilities.supportsEmailVerification ? (
                    <p>Email verification is available.</p>
                ) : (
                    <p>Email verification is not available for the {import.meta.env.VITE_BACKEND} backend.</p>
                )}
            </div>

            <div style={{ marginTop: "2rem" }}>
                <button className="secondary" onClick={() => navigate("/account")}>
                    Back to Account
                </button>
            </div>
        </div>
    );
}
