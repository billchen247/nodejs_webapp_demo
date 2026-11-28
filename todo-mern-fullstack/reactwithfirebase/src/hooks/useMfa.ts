/* =============================================================================
 * src/hooks/useMfa.ts — MFA hook (Firebase only)
 * =============================================================================
 *
 * @author Bill Chen
 * ===========================================================================
 */

import { useAuth } from "./useAuth.ts";

export function useMfa() {
    const { user, services } = useAuth();
    const mfaService = services.mfa;

    if (!mfaService) {
        return {
            isSupported: false,
            enrollTotp: null,
            verifyTotpEnrollment: null,
            getEnrolledFactors: null,
            unenrollTotp: null,
        };
    }

    return {
        isSupported: true,
        enrollTotp: user ? () => mfaService.enrollTotp(user) : null,
        verifyTotpEnrollment: user ? (code: string) => mfaService.verifyTotpEnrollment(user, code) : null,
        getEnrolledFactors: user ? () => mfaService.getEnrolledFactors(user) : null,
        unenrollTotp: user ? () => mfaService.unenrollTotp(user) : null,
    };
}
