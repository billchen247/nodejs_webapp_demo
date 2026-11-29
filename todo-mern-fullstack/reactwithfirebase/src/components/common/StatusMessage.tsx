interface StatusMessageProps {
    message: string;
}

export default function StatusMessage({ message }: StatusMessageProps) {
    return (
        <div
            role="status"
            style={{
                backgroundColor: "#d4edda",
                border: "1px solid #c3e6cb",
                borderRadius: "4px",
                padding: "1rem",
                marginBottom: "1rem",
                color: "#155724",
            }}
        >
            {message}
        </div>
    );
}
