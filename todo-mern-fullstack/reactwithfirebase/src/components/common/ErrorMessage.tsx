/* =============================================================================
 * src/components/common/ErrorMessage.tsx — Error message display
 * =============================================================================
 *
 * @author Bill Chen
 * ===========================================================================
 */

interface ErrorMessageProps {
    message: string;
    onDismiss?: () => void;
}

export default function ErrorMessage({ message, onDismiss }: ErrorMessageProps) {
    return (
        <div role="alert" style={{
            backgroundColor: "#f8d7da",
            border: "1px solid #f5c6cb",
            borderRadius: "4px",
            padding: "1rem",
            marginBottom: "1rem",
            color: "#721c24",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
        }}>
            <span>{message}</span>
            {onDismiss && (
                <button
                    onClick={onDismiss}
                    style={{
                        background: "none",
                        border: "none",
                        color: "#721c24",
                        cursor: "pointer",
                        fontSize: "1.5rem",
                        lineHeight: "1",
                    }}
                    aria-label="Dismiss error"
                >
                    ×
                </button>
            )}
        </div>
    );
}
