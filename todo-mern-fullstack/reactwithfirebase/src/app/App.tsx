/* =============================================================================
 * src/app/App.tsx — Main application component
 * =============================================================================
 *
 * @author Bill Chen
 * ===========================================================================
 */

import { AuthProvider } from "./AuthContext.tsx";
import { AppRouter } from "./router.tsx";

export default function App() {
    return (
        <AuthProvider>
            <AppRouter />
        </AuthProvider>
    );
}
