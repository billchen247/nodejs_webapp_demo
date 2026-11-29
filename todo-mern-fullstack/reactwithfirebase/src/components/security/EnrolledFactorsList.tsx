import type { MfaFactor } from "../../domain/types/index.ts";

interface EnrolledFactorsListProps {
    factors: MfaFactor[];
    disabled?: boolean;
    onRemove: (factor: MfaFactor) => void;
}

export default function EnrolledFactorsList({ factors, disabled = false, onRemove }: EnrolledFactorsListProps) {
    if (factors.length === 0) {
        return <p>No second factors are enrolled.</p>;
    }
    return (
        <ul aria-label="Enrolled second factors" style={{ paddingLeft: "1.25rem" }}>
            {factors.map((factor) => (
                <li key={factor.uid} style={{ marginBottom: "0.5rem" }}>
                    {factor.displayName} — enrolled {new Date(factor.enrolledAt).toLocaleDateString()}{" "}
                    <button type="button" className="danger" disabled={disabled} onClick={() => onRemove(factor)}>
                        Remove
                    </button>
                </li>
            ))}
        </ul>
    );
}
