import { useCallback, useEffect, useState } from "react";
import { useMfa } from "../../hooks/useMfa.ts";
import { useReauthRetry } from "../../hooks/useReauthRetry.tsx";
import { ERROR_CANCELLED, type MfaFactor } from "../../domain/types/index.ts";
import ErrorMessage from "../common/ErrorMessage.tsx";
import Loading from "../common/Loading.tsx";
import StatusMessage from "../common/StatusMessage.tsx";
import ConfirmDialog from "./ConfirmDialog.tsx";
import EnrolledFactorsList from "./EnrolledFactorsList.tsx";
import MfaStatus from "./MfaStatus.tsx";

interface MfaFactorsManagerProps {
    refreshKey?: number;
}

export default function MfaFactorsManager({ refreshKey = 0 }: MfaFactorsManagerProps) {
    const mfa = useMfa();
    const { run, dialog } = useReauthRetry();
    const [factors, setFactors] = useState<MfaFactor[] | null>(null);
    const [toRemove, setToRemove] = useState<MfaFactor | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [message, setMessage] = useState<string | null>(null);
    const [isBusy, setIsBusy] = useState(false);

    const load = useCallback(async () => {
        if (!mfa) return;
        try {
            setFactors(await mfa.listFactors());
        } catch (err) {
            setError((err as Error).message);
            setFactors([]);
        }
    }, [mfa]);

    useEffect(() => {
        void load();
    }, [load, refreshKey]);

    if (!mfa) return null;
    if (factors === null) return <Loading message="Loading security settings..." />;

    const confirmRemove = async () => {
        if (!toRemove) return;
        setIsBusy(true);
        setError(null);
        try {
            await run(() => mfa.unenrollFactor(toRemove.uid));
            setMessage("Authenticator removed.");
            setToRemove(null);
            await load();
        } catch (err) {
            if ((err as { code?: string }).code !== ERROR_CANCELLED) setError((err as Error).message);
            setToRemove(null);
        } finally {
            setIsBusy(false);
        }
    };

    return (
        <div>
            {dialog}
            {error && <ErrorMessage message={error} onDismiss={() => setError(null)} />}
            {message && <StatusMessage message={message} />}
            <MfaStatus factorCount={factors.length} />
            <EnrolledFactorsList factors={factors} disabled={isBusy} onRemove={setToRemove} />
            <ConfirmDialog
                open={toRemove !== null}
                title="Remove authenticator?"
                message="Your account will only be protected by your first factor until you enroll again."
                confirmLabel="Remove authenticator"
                isBusy={isBusy}
                onConfirm={confirmRemove}
                onCancel={() => setToRemove(null)}
            />
        </div>
    );
}
