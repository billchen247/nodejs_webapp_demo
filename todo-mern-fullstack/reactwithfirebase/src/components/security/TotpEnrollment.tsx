import { useEffect, useState, type FormEvent } from "react";
import QRCode from "qrcode";
import { useMfa } from "../../hooks/useMfa.ts";
import { useReauthRetry } from "../../hooks/useReauthRetry.tsx";
import type { TotpEnrollmentChallenge } from "../../domain/types/index.ts";
import ErrorMessage from "../common/ErrorMessage.tsx";
import StatusMessage from "../common/StatusMessage.tsx";
import MfaCodeInput from "../auth/MfaCodeInput.tsx";

interface TotpEnrollmentProps {
    emailVerified: boolean;
    onEnrolled: () => void;
}

export default function TotpEnrollment({ emailVerified, onEnrolled }: TotpEnrollmentProps) {
    const mfa = useMfa();
    const { run, dialog } = useReauthRetry();
    const [challenge, setChallenge] = useState<TotpEnrollmentChallenge | null>(null);
    const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
    const [code, setCode] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [done, setDone] = useState(false);
    const [isBusy, setIsBusy] = useState(false);

    useEffect(() => {
        if (!challenge) return;
        let active = true;
        QRCode.toDataURL(challenge.otpAuthUri, { margin: 1, width: 220 })
            .then((url) => active && setQrDataUrl(url))
            .catch(() => active && setQrDataUrl(null));
        return () => {
            active = false;
        };
    }, [challenge]);

    if (!mfa) return <p>Two-factor authentication is not supported by this backend.</p>;

    if (!emailVerified) {
        return <p role="note">Verify your email address before enabling two-factor authentication.</p>;
    }

    const start = async () => {
        setError(null);
        setIsBusy(true);
        try {
            setChallenge(await run(() => mfa.startTotpEnrollment()));
        } catch (err) {
            setError((err as Error).message);
        } finally {
            setIsBusy(false);
        }
    };

    const finish = async (e: FormEvent) => {
        e.preventDefault();
        setError(null);
        setIsBusy(true);
        try {
            await run(() => mfa.finishTotpEnrollment(code));
            setDone(true);
            setChallenge(null);
            setCode("");
            onEnrolled();
        } catch (err) {
            setError((err as Error).message);
        } finally {
            setIsBusy(false);
        }
    };

    return (
        <div>
            {dialog}
            {error && <ErrorMessage message={error} onDismiss={() => setError(null)} />}
            {done && <StatusMessage message="Two-factor authentication is now enabled." />}
            {!challenge && (
                <div>
                    <ol>
                        <li>Install an authenticator app (Google Authenticator, Authy, 1Password, ...).</li>
                        <li>Select "Start enrollment" to generate a secret and QR code.</li>
                        <li>Scan the QR code, then enter the 6-digit code the app shows.</li>
                    </ol>
                    <button type="button" onClick={start} disabled={isBusy}>
                        {isBusy ? "Starting..." : "Start enrollment"}
                    </button>
                </div>
            )}
            {challenge && (
                <div>
                    {qrDataUrl && <img src={qrDataUrl} alt="QR code to scan with your authenticator app" width={220} height={220} />}
                    <p>
                        Can't scan? Enter this key manually:
                        <br />
                        <code data-testid="manual-secret">{challenge.secretKey}</code>
                    </p>
                    <form onSubmit={finish} aria-label="Verify authenticator code">
                        <MfaCodeInput value={code} onChange={setCode} />
                        <button type="submit" disabled={isBusy || code.length !== 6}>
                            {isBusy ? "Verifying..." : "Verify and enable"}
                        </button>{" "}
                        <button type="button" className="secondary" onClick={() => setChallenge(null)} disabled={isBusy}>
                            Cancel
                        </button>
                    </form>
                </div>
            )}
        </div>
    );
}
