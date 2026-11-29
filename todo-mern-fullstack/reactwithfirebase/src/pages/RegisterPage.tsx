import { Link } from "react-router";
import RegisterForm from "../components/auth/RegisterForm.tsx";
import GoogleSignInButton from "../components/auth/GoogleSignInButton.tsx";

export default function RegisterPage() {
    return (
        <div style={{ maxWidth: "400px", margin: "2rem auto", padding: "1rem" }}>
            <h1>Register</h1>
            <RegisterForm />
            <div style={{ marginTop: "1rem" }}>
                <GoogleSignInButton />
            </div>
            <p style={{ marginTop: "1rem", textAlign: "center" }}>
                Already registered? <Link to="/login">Log In</Link>
            </p>
        </div>
    );
}
