/* =============================================================================
 * src/services/firebase/firebaseMfaService.ts — MFA service stub
 * =============================================================================
 *
 * To be implemented in Phase 7 after Firebase Identity Platform review.
 *
 * @author Bill Chen
 * ===========================================================================
 */

import type { MfaService } from "../../domain/interfaces/index.ts";
import type { User } from "../../domain/types/index.ts";

export function createFirebaseMfaService(): MfaService {
    return {
        async enrollTotp(_user: User): Promise<{ secret: string; qrCodeUrl: string }> {
            throw new Error("MFA not yet implemented");
        },

        async verifyTotpEnrollment(_user: User, _code: string): Promise<void> {
            throw new Error("MFA not yet implemented");
        },

        async verifyTotp(_user: User, _code: string): Promise<boolean> {
            throw new Error("MFA not yet implemented");
        },

        async getEnrolledFactors(_user: User): Promise<string[]> {
            throw new Error("MFA not yet implemented");
        },

        async unenrollTotp(_user: User): Promise<void> {
            throw new Error("MFA not yet implemented");
        },
    };
}
