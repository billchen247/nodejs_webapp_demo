import { useNavigate } from "react-router";
import { useAuth } from "../app/AuthContext.tsx";
import MfaFactorsManager from "../components/security/MfaFactorsManager.tsx";
import { cardStyle } from "../components/common/formStyles.ts";

export default function AccountPage() {
    const navigate = useNavigate();
    const { user, services, logout } = useAuth();

    const handleLogout = async () => {
        await logout();
        navigate("/login");
    };

    return (
        <div style={{ padding: "2rem", maxWidth: "600px", margin: "0 auto" }}>
            <h1>Account</h1>
            {user && (
                <section style={cardStyle} aria-labelledby="profile-heading">
                    <h2 id="profile-heading">Profile</h2>
                    <p><strong>Name:</strong> {user.name}</p>
                    <p><strong>Email:</strong> {user.email}</p>
                    {user.emailVerified !== undefined && (
                        <p>
                            <strong>Email verified:</strong> {user.emailVerified ? "Yes" : "No"}
                        </p>
                    )}
                    <p>
                        <strong>Sign-in methods:</strong>{" "}
                        {user.providers && user.providers.length > 0
                            ? user.providers.map((p) => (p === "password" ? "Email/password" : p === "google.com" ? "Google" : p)).join(", ")
                            : "Email/password (existing MERN API)"}
                    </p>
                    <p><strong>Member since:</strong> {new Date(user.createdAt).toLocaleDateString()}</p>
                </section>
            )}

            {services.capabilities.supportsMfa && (
                <section style={cardStyle} aria-labelledby="account-mfa">
                    <h2 id="account-mfa">Two-factor authentication</h2>
                    <MfaFactorsManager />
                </section>
            )}

            <div style={{ display: "flex", gap: "1rem" }}>
                <button onClick={() => navigate("/account/security")}>Security settings</button>
                <button className="danger" onClick={handleLogout}>Log Out</button>
            </div>
        </div>
    );
}
