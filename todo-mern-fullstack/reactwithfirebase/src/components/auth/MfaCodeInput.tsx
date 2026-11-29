import FormField from "../common/FormField.tsx";

interface MfaCodeInputProps {
    id?: string;
    value: string;
    onChange: (value: string) => void;
    label?: string;
}

export default function MfaCodeInput({
    id = "mfa-code",
    value,
    onChange,
    label = "6-digit authenticator code",
}: MfaCodeInputProps) {
    return (
        <FormField
            id={id}
            label={label}
            hint="Open your authenticator app and enter the current code."
            value={value}
            onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 6))}
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="\d{6}"
            maxLength={6}
            required
        />
    );
}
