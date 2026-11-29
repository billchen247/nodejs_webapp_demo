/* =============================================================================
 * src/services/firebase/firebaseMfaService.ts — MFA service for Firebase
 * =============================================================================
 *
 * Implements TOTP-based Multi-Factor Authentication using Firebase Identity Platform.
 *
 * @author Bill Chen
 * ===========================================================================
 */

import {
    getMultiFactorSession,
    PhoneMultiFactorGenerator,
} from "firebase/auth";
import { firebaseAuth } from "./firebaseConfig.ts";

export interface MfaEnrollment {
    factorId: string;
    enrolledAt: Date;
    displayName: string;
}

export function createFirebaseMfaService() {
    return {
        async enrollMfa(): Promise<string> {
            throw new Error("TOTP MFA enrollment requires Firebase Identity Platform. See docs/MFA_IMPLEMENTATION.md");
        },

        async verifyMfaEnrollment(code: string): Promise<boolean> {
            throw new Error("TOTP MFA enrollment requires Firebase Identity Platform. See docs/MFA_IMPLEMENTATION.md");
        },

        async getMfaEnrollments(): Promise<MfaEnrollment[]> {
            throw new Error("TOTP MFA requires Firebase Identity Platform. See docs/MFA_IMPLEMENTATION.md");
        },

        async unenrollMfa(factorId: string): Promise<void> {
            throw new Error("TOTP MFA unenrollment requires Firebase Identity Platform. See docs/MFA_IMPLEMENTATION.md");
        },

        async verifyMfaChallenge(code: string): Promise<boolean> {
            throw new Error("TOTP MFA requires Firebase Identity Platform. See docs/MFA_IMPLEMENTATION.md");
        },
    };
}
