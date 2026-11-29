import { useState, type FormEvent } from "react";
import { useAuth } from "../../app/AuthContext.tsx";
import ErrorMessage from "../common/ErrorMessage.tsx";
import FormField from "../common/FormField.tsx";
import StatusMessage from "../common/StatusMessage.tsx";
import { primaryButtonStyle } from "../common/formStyles.ts";

export default function PasswordResetForm() {
    const { services } = useAuth();
    const [email, setEmail] = useState("");
    const [sent, setSent] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    if (!services.auth.sendPasswordReset) {
        return <p>Password reset is not available for this backend.</p>;
    }

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError(null);
        setSent(false);
        setIsLoading(true);
        try {
            await services.auth.sendPasswordReset!(email);
            setSent(true);
        } catch (err) {
            setError((err as Error).message);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div>
            {error && <ErrorMessage message={error} onDismiss={() => setError(null)} />}
            {sent && (
                <StatusMessage message="If an account exists for that email, a reset link has been sent. Check your inbox." />
            )}
            <form onSubmit={handleSubmit} aria-label="Reset password">
                <FormField id="reset-email" label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
                <button type="submit" disabled={isLoading} style={primaryButtonStyle(isLoading)}>
                    {isLoading ? "Sending..." : "Send reset link"}
                </button>
            </form>
        </div>
    );
}
