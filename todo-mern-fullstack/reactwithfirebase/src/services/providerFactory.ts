/* =============================================================================
 * src/services/providerFactory.ts — Dependency injection via environment config
 * =============================================================================
 *
 * This factory validates VITE_BACKEND and instantiates the appropriate
 * services and capabilities. React components import from this factory, not
 * from specific implementations.
 *
 * @author Bill Chen
 * ===========================================================================
 */

import type { BackendServices, AuthCapabilities } from "../domain/interfaces/index.ts";
import { createMernAuthService } from "./mern/mernAuthService.ts";
import { createMernTodoRepository } from "./mern/mernTodoRepository.ts";
import { createMernProjectRepository } from "./mern/mernProjectRepository.ts";
import { createFirebaseAuthService } from "./firebase/firebaseAuthService.ts";
import { createFirebaseTodoRepository } from "./firebase/firebaseTodoRepository.ts";
import { createFirebaseProjectRepository } from "./firebase/firebaseProjectRepository.ts";
import { createFirebaseMfaService } from "./firebase/firebaseMfaService.ts";

function validateBackend(): "mern" | "firebase" {
    const backend = import.meta.env.VITE_BACKEND?.toLowerCase() as string | undefined;
    if (backend !== "mern" && backend !== "firebase") {
        throw new Error(
            `Invalid VITE_BACKEND: "${backend}". Must be "mern" or "firebase".`,
        );
    }
    return backend;
}

export function createServices(): BackendServices {
    const backend = validateBackend();

    if (backend === "mern") {
        return {
            auth: createMernAuthService(),
            todos: createMernTodoRepository(),
            projects: createMernProjectRepository(),
            capabilities: {
                supportsMfa: false,
                supportsGoogle: false,
                supportsEmailVerification: false,
                supportsPasswordReset: false,
            },
        };
    }

    // Firebase
    return {
        auth: createFirebaseAuthService(),
        todos: createFirebaseTodoRepository(),
        projects: createFirebaseProjectRepository(),
        mfa: createFirebaseMfaService(),
        capabilities: {
            supportsMfa: true,
            supportsGoogle: true,
            supportsEmailVerification: true,
            supportsPasswordReset: true,
        },
    };
}
