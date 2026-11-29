interface MfaStatusProps {
    factorCount: number;
}

export default function MfaStatus({ factorCount }: MfaStatusProps) {
    const enabled = factorCount > 0;
    return (
        <p>
            <strong>Two-factor authentication:</strong>{" "}
            <span style={{ color: enabled ? "#155724" : "#856404" }}>
                {enabled ? `Enabled (${factorCount} authenticator${factorCount > 1 ? "s" : ""})` : "Not enabled"}
            </span>
        </p>
    );
}
