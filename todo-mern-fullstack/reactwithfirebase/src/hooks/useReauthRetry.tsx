import { useCallback, useState, type ReactNode } from "react";
import ReauthDialog from "../components/security/ReauthDialog.tsx";
import { AppError, ERROR_CANCELLED, ERROR_REQUIRES_RECENT_LOGIN } from "../domain/types/index.ts";

interface Pending {
    retry: () => void;
    cancel: () => void;
}

export function useReauthRetry(): { run: <T>(action: () => Promise<T>) => Promise<T>; dialog: ReactNode } {
    const [pending, setPending] = useState<Pending | null>(null);

    const run = useCallback(async <T,>(action: () => Promise<T>): Promise<T> => {
        try {
            return await action();
        } catch (err) {
            if ((err as { code?: string }).code !== ERROR_REQUIRES_RECENT_LOGIN) throw err;
            return new Promise<T>((resolve, reject) => {
                setPending({
                    retry: () => action().then(resolve, reject),
                    cancel: () => reject(new AppError(ERROR_CANCELLED, "Re-authentication was cancelled.")),
                });
            });
        }
    }, []);

    const dialog = (
        <ReauthDialog
            open={pending !== null}
            onSuccess={() => {
                const p = pending;
                setPending(null);
                p?.retry();
            }}
            onCancel={() => {
                const p = pending;
                setPending(null);
                p?.cancel();
            }}
        />
    );

    return { run, dialog };
}
