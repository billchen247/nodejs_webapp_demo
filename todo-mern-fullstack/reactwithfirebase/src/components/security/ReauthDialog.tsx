import { useState, type FormEvent } from "react";
import { useAuth } from "../../app/AuthContext.tsx";
import { ERROR_MFA_CODE_REQUIRED } from "../../domain/types/index.ts";
import ErrorMessage from "../common/ErrorMessage.tsx";
import FormField from "../common/FormField.tsx";
import MfaCodeInput from "../auth/MfaCodeInput.tsx";

interface ReauthDialogProps {
    open: boolean;
    onSuccess: () => void;
    onCancel: () => void;
}

export default function ReauthDialog({ open, onSuccess, onCancel }: ReauthDialogProps) {
    const { services } = useAuth();
    const [password, setPassword] = useState("");
    const [totpCode, setTotpCode] = useState("");
    const [needsCode, setNeedsCode] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isBusy, setIsBusy] = useState(false);

    if (!open || !services.mfa) return null;
    const mfa = services.mfa;
    const isGoogle = services.auth.getAuthProvider?.() === "google";

    const reset = () => {
        setPassword("");
        setTotpCode("");
        setNeedsCode(false);
        setError(null);
    };

    const attempt = async (e?: FormEvent) => {
        e?.preventDefault();
        setError(null);
        setIsBusy(true);
        try {
            await mfa.reauthenticate({
                password: isGoogle ? undefined : password,
                useGoogle: isGoogle && !needsCode,
                totpCode: needsCode ? totpCode : undefined,
            });
            reset();
            onSuccess();
        } catch (err) {
            if ((err as { code?: string }).code === ERROR_MFA_CODE_REQUIRED) {
                setNeedsCode(true);
                setError(null);
            } else {
                setError((err as Error).message);
            }
        } finally {
            setIsBusy(false);
        }
    };

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="reauth-title"
            style={{ border: "2px solid #007bff", borderRadius: "4px", padding: "1rem", margin: "1rem 0", backgroundColor: "#fff" }}
        >
            <h3 id="reauth-title">Confirm it's you</h3>
            <p>For your security, confirm your identity to continue.</p>
            {error && <ErrorMessage message={error} />}
            <form onSubmit={attempt} aria-label="Reauthenticate">
                {!isGoogle && !needsCode && (
                    <FormField
                        id="reauth-password"
                        label="Current password"
                        type="password"
                        autoComplete="current-password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                    />
                )}
                {needsCode && <MfaCodeInput id="reauth-code" value={totpCode} onChange={setTotpCode} />}
                <button type="submit" disabled={isBusy}>
                    {isGoogle && !needsCode ? "Re-authenticate with Google" : "Confirm"}
                </button>{" "}
                <button
                    type="button"
                    className="secondary"
                    disabled={isBusy}
                    onClick={() => {
                        reset();
                        onCancel();
                    }}
                >
                    Cancel
                </button>
            </form>
        </div>
    );
}
