/* =============================================================================
 * src/services/firebase/firebaseMfaService.ts — MFA service for Firebase
 * =============================================================================
 *
 * Implements TOTP-based Multi-Factor Authentication using Firebase Identity Platform.
 *
 * @author Bill Chen
 * ===========================================================================
 */

import type { MfaService } from "../../domain/interfaces/index.ts";

export function createFirebaseMfaService(): MfaService {
    return {
        async enrollTotp(): Promise<{ secret: string; qrCodeUrl: string }> {
            throw new Error("TOTP MFA enrollment requires Firebase Identity Platform. See docs/MFA_LEARNING.md");
        },

        async verifyTotpEnrollment(): Promise<void> {
            throw new Error("TOTP MFA enrollment requires Firebase Identity Platform. See docs/MFA_LEARNING.md");
        },

        async verifyTotp(): Promise<boolean> {
            throw new Error("TOTP MFA requires Firebase Identity Platform. See docs/MFA_LEARNING.md");
        },

        async getEnrolledFactors(): Promise<string[]> {
            throw new Error("TOTP MFA requires Firebase Identity Platform. See docs/MFA_LEARNING.md");
        },

        async unenrollTotp(): Promise<void> {
            throw new Error("TOTP MFA unenrollment requires Firebase Identity Platform. See docs/MFA_LEARNING.md");
        },
    };
}
