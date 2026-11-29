/* =============================================================================
 * src/components/common/EmptyState.tsx — Empty state display
 * =============================================================================
 *
 * @author Bill Chen
 * ===========================================================================
 */

interface EmptyStateProps {
    icon?: string;
    title: string;
    description?: string;
}

export default function EmptyState({ icon, title, description }: EmptyStateProps) {
    return (
        <div style={{
            textAlign: "center",
            padding: "3rem 1rem",
            color: "#666",
        }}>
            {icon && <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>{icon}</div>}
            <h3 style={{ marginTop: 0 }}>{title}</h3>
            {description && <p>{description}</p>}
        </div>
    );
}
