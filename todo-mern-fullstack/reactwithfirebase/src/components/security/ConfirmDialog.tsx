interface ConfirmDialogProps {
    open: boolean;
    title: string;
    message: string;
    confirmLabel?: string;
    isBusy?: boolean;
    onConfirm: () => void;
    onCancel: () => void;
}

export default function ConfirmDialog({
    open,
    title,
    message,
    confirmLabel = "Confirm",
    isBusy = false,
    onConfirm,
    onCancel,
}: ConfirmDialogProps) {
    if (!open) return null;
    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-dialog-title"
            style={{ border: "2px solid #dc3545", borderRadius: "4px", padding: "1rem", margin: "1rem 0", backgroundColor: "#fff" }}
        >
            <h3 id="confirm-dialog-title">{title}</h3>
            <p>{message}</p>
            <button type="button" className="danger" disabled={isBusy} onClick={onConfirm}>
                {confirmLabel}
            </button>{" "}
            <button type="button" className="secondary" disabled={isBusy} onClick={onCancel}>
                Cancel
            </button>
        </div>
    );
}
