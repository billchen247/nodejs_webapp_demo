/* =============================================================================
 * src/components/layout/DashboardSummary.tsx — Count card for the dashboard
 * =============================================================================
 *
 * @author Bill Chen
 * ===========================================================================
 */

import { Link } from "react-router";

interface DashboardSummaryProps {
    title: string;
    count: number;
    caption: string;
    linkTo: string;
    linkLabel: string;
    testId: string;
}

export default function DashboardSummary({
    title,
    count,
    caption,
    linkTo,
    linkLabel,
    testId,
}: DashboardSummaryProps) {
    return (
        <section
            data-testid={testId}
            aria-label={title}
            style={{
                padding: "1.5rem",
                border: "1px solid var(--color-border)",
                borderRadius: "8px",
            }}
        >
            <h3>{title}</h3>
            <p style={{ fontSize: "2.5rem", fontWeight: "bold", margin: "0.5rem 0" }}>{count}</p>
            <p style={{ color: "#666", margin: "0.5rem 0" }}>{caption}</p>
            <Link to={linkTo}>{linkLabel}</Link>
        </section>
    );
}
