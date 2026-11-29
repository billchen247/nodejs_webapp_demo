import { Link } from "react-router";
import PasswordResetForm from "../components/auth/PasswordResetForm.tsx";

export default function PasswordResetPage() {
    return (
        <div style={{ maxWidth: "400px", margin: "2rem auto", padding: "1rem" }}>
            <h1>Reset Password</h1>
            <p>Enter your account email and we will send you a reset link.</p>
            <PasswordResetForm />
            <p style={{ marginTop: "1rem", textAlign: "center" }}>
                <Link to="/login">Back to log in</Link>
            </p>
        </div>
    );
}
