/* =============================================================================
 * src/app/App.tsx — Main application component
 * =============================================================================
 *
 * @author Bill Chen
 * ===========================================================================
 */

import { BrowserRouter } from "react-router";
import { AuthProvider } from "./AuthContext.tsx";
import { AppRouter } from "./router.tsx";
import EmailVerificationBanner from "../components/auth/EmailVerificationBanner.tsx";
import Header from "../components/layout/Header.tsx";

export default function App() {
    return (
        <BrowserRouter>
        <AuthProvider>
            <div style={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
                <Header />
                <EmailVerificationBanner />
                <main style={{ flex: 1 }}>
                    <AppRouter />
                </main>
                <footer style={{
                    backgroundColor: "#f8f9fa",
                    borderTop: "1px solid #dee2e6",
                    padding: "2rem 1rem",
                    textAlign: "center",
                    color: "#666",
                    fontSize: "0.9rem",
                }}>
                    <p>&copy; 2026 Todo App. Built with React + MERN/Firebase.</p>
                </footer>
            </div>
        </AuthProvider>
        </BrowserRouter>
    );
}
