/* =============================================================================
 * src/pages/AccountPage.tsx — Account page
 * =============================================================================
 *
 * @author Bill Chen
 * ===========================================================================
 */

import { useNavigate } from "react-router";
import { useAuth } from "../app/AuthContext.tsx";

export default function AccountPage() {
    const navigate = useNavigate();
    const { user, services } = useAuth();

    const handleLogout = async () => {
        await services.auth.logout();
        navigate("/login");
    };

    return (
        <div style={{ padding: "2rem", maxWidth: "600px", margin: "0 auto" }}>
            <h1>Account Settings</h1>
            {user && (
                <div
                    style={{
                        padding: "1rem",
                        border: `1px solid var(--color-border)`,
                        borderRadius: "4px",
                        marginBottom: "2rem",
                    }}
                >
                    <p>
                        <strong>Name:</strong> {user.name}
                    </p>
                    <p>
                        <strong>Email:</strong> {user.email}
                    </p>
                    <p>
                        <strong>Role:</strong> {user.role}
                    </p>
                    <p>
                        <strong>Member since:</strong> {new Date(user.createdAt).toLocaleDateString()}
                    </p>
                </div>
            )}

            <div>
                <h2>Security</h2>
                <button
                    onClick={() => navigate("/account/security")}
                    style={{ marginRight: "1rem" }}
                >
                    View Security Settings
                </button>
            </div>

            <div style={{ marginTop: "2rem" }}>
                <h2>Sign Out</h2>
                <button className="danger" onClick={handleLogout}>
                    Log Out
                </button>
            </div>
        </div>
    );
}
