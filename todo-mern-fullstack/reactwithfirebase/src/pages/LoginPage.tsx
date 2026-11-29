import { Link } from "react-router";
import LoginForm from "../components/auth/LoginForm.tsx";

export default function LoginPage() {
    return (
        <div style={{ maxWidth: "400px", margin: "2rem auto", padding: "1rem" }}>
            <h1>Log In</h1>
            <LoginForm />
            <p style={{ marginTop: "1rem", textAlign: "center" }}>
                No account? <Link to="/register">Register</Link>
            </p>
        </div>
    );
}
