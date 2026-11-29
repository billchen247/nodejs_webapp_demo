/* =============================================================================
 * src/app/router.tsx — React Router configuration
 * =============================================================================
 *
 * @author Bill Chen
 * ===========================================================================
 */

import { Routes, Route } from "react-router";
import ProtectedRoute from "../components/common/ProtectedRoute.tsx";
import PublicOnlyRoute from "../components/common/PublicOnlyRoute.tsx";
import LoginPage from "../pages/LoginPage.tsx";
import RegisterPage from "../pages/RegisterPage.tsx";
import DashboardPage from "../pages/DashboardPage.tsx";
import TodosPage from "../pages/TodosPage.tsx";
import ProjectsPage from "../pages/ProjectsPage.tsx";
import ProjectDetailsPage from "../pages/ProjectDetailsPage.tsx";
import AccountPage from "../pages/AccountPage.tsx";
import SecuritySettingsPage from "../pages/SecuritySettingsPage.tsx";
import PasswordResetPage from "../pages/PasswordResetPage.tsx";
import MfaChallengePage from "../pages/MfaChallengePage.tsx";
import MfaEnrollmentPage from "../pages/MfaEnrollmentPage.tsx";
import NotFoundPage from "../pages/NotFoundPage.tsx";

export function AppRouter() {
    return (
        <Routes>
                <Route
                    path="/login"
                    element={
                        <PublicOnlyRoute>
                            <LoginPage />
                        </PublicOnlyRoute>
                    }
                />
                <Route
                    path="/register"
                    element={
                        <PublicOnlyRoute>
                            <RegisterPage />
                        </PublicOnlyRoute>
                    }
                />
                <Route
                    path="/login/mfa"
                    element={
                        <PublicOnlyRoute>
                            <MfaChallengePage />
                        </PublicOnlyRoute>
                    }
                />
                <Route path="/reset-password" element={<PasswordResetPage />} />
                <Route path="/" element={<DashboardPage />} />
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route
                    path="/todos"
                    element={
                        <ProtectedRoute>
                            <TodosPage />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/projects"
                    element={
                        <ProtectedRoute>
                            <ProjectsPage />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/projects/:projectId"
                    element={
                        <ProtectedRoute>
                            <ProjectDetailsPage />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/account"
                    element={
                        <ProtectedRoute>
                            <AccountPage />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/account/security"
                    element={
                        <ProtectedRoute>
                            <SecuritySettingsPage />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/account/security/mfa"
                    element={
                        <ProtectedRoute>
                            <MfaEnrollmentPage />
                        </ProtectedRoute>
                    }
                />
                <Route path="*" element={<NotFoundPage />} />
        </Routes>
    );
}
