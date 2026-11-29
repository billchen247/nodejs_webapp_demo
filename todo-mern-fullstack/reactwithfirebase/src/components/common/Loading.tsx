/* =============================================================================
 * src/components/common/Loading.tsx — Loading spinner
 * =============================================================================
 *
 * @author Bill Chen
 * ===========================================================================
 */

interface LoadingProps {
    message?: string;
}

export default function Loading({ message = "Loading..." }: LoadingProps) {
    return (
        <div style={{
            textAlign: "center",
            padding: "2rem",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "1rem",
        }}>
            <div style={{
                width: "40px",
                height: "40px",
                border: "4px solid #e0e0e0",
                borderTop: "4px solid #007bff",
                borderRadius: "50%",
                animation: "spin 1s linear infinite",
            }} />
            <p>{message}</p>
            <style>{`
                @keyframes spin {
                    to { transform: rotate(360deg); }
                }
            `}</style>
        </div>
    );
}
