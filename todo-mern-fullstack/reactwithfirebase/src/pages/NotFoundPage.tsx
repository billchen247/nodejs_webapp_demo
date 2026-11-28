/* =============================================================================
 * src/pages/NotFoundPage.tsx — 404 page
 * =============================================================================
 *
 * @author Bill Chen
 * ===========================================================================
 */

import { Link } from "react-router";

export default function NotFoundPage() {
    return (
        <div style={{ textAlign: "center", padding: "2rem" }}>
            <h1>404 - Page Not Found</h1>
            <p>The page you're looking for doesn't exist.</p>
            <Link to="/">
                <button>Go Home</button>
            </Link>
        </div>
    );
}
