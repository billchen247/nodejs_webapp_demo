import type { InputHTMLAttributes } from "react";
import { inputStyle } from "./formStyles.ts";

interface FormFieldProps extends InputHTMLAttributes<HTMLInputElement> {
    id: string;
    label: string;
    hint?: string;
}

export default function FormField({ id, label, hint, ...inputProps }: FormFieldProps) {
    const hintId = hint ? `${id}-hint` : undefined;
    return (
        <div style={{ marginBottom: "1rem" }}>
            <label htmlFor={id}>{label}</label>
            <input id={id} aria-describedby={hintId} style={inputStyle} {...inputProps} />
            {hint && (
                <small id={hintId} style={{ color: "#666" }}>
                    {hint}
                </small>
            )}
        </div>
    );
}
