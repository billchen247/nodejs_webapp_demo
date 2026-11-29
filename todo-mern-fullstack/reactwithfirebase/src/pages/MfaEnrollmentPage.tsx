import { useState } from "react";
import { Link, Navigate } from "react-router";
import { useAuth } from "../app/AuthContext.tsx";
import MfaFactorsManager from "../components/security/MfaFactorsManager.tsx";
import TotpEnrollment from "../components/security/TotpEnrollment.tsx";
import { cardStyle } from "../components/common/formStyles.ts";

export default function MfaEnrollmentPage() {
    const { user, services } = useAuth();
    const [refreshKey, setRefreshKey] = useState(0);

    if (!services.capabilities.supportsMfa) return <Navigate to="/account/security" replace />;

    return (
        <div style={{ padding: "2rem", maxWidth: "600px", margin: "0 auto" }}>
            <h1>Two-Factor Authentication</h1>
            <section style={cardStyle} aria-labelledby="mfa-current">
                <h2 id="mfa-current">Current status</h2>
                <MfaFactorsManager refreshKey={refreshKey} />
            </section>
            <section style={cardStyle} aria-labelledby="mfa-add">
                <h2 id="mfa-add">Add an authenticator app</h2>
                <TotpEnrollment
                    emailVerified={user?.emailVerified === true}
                    onEnrolled={() => setRefreshKey((k) => k + 1)}
                />
            </section>
            <Link to="/account/security">Back to security settings</Link>
        </div>
    );
}
