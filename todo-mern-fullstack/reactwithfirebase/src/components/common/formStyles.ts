import type { CSSProperties } from "react";

export const inputStyle: CSSProperties = {
    width: "100%",
    display: "block",
    marginTop: "0.5rem",
    padding: "0.5rem",
    border: "1px solid #ddd",
    borderRadius: "4px",
    fontSize: "1rem",
    boxSizing: "border-box",
};

export const primaryButtonStyle = (disabled: boolean): CSSProperties => ({
    width: "100%",
    padding: "0.75rem",
    backgroundColor: "#007bff",
    color: "white",
    border: "none",
    borderRadius: "4px",
    fontSize: "1rem",
    cursor: disabled ? "not-allowed" : "pointer",
    opacity: disabled ? 0.7 : 1,
});

export const cardStyle: CSSProperties = {
    padding: "1rem",
    border: "1px solid #dee2e6",
    borderRadius: "4px",
    marginBottom: "1.5rem",
};
