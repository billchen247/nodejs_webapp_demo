import type { MfaService } from "../domain/interfaces/index.ts";
import { useAuth } from "./useAuth.ts";

export function useMfa(): MfaService | null {
    const { services } = useAuth();
    return services.mfa ?? null;
}
