const AUTH = "http://localhost:9099";
const PROJECT = "demo-todo-app";

interface OobCode {
    email: string;
    requestType: string;
    oobCode: string;
}

async function oobCodes(): Promise<OobCode[]> {
    const res = await fetch(`${AUTH}/emulator/v1/projects/${PROJECT}/oobCodes`);
    return ((await res.json()) as { oobCodes: OobCode[] }).oobCodes;
}

export async function latestCode(email: string, requestType: "VERIFY_EMAIL" | "PASSWORD_RESET"): Promise<string | undefined> {
    return (await oobCodes()).filter((c) => c.email === email && c.requestType === requestType).pop()?.oobCode;
}

export async function verifyEmailViaEmulator(email: string): Promise<void> {
    const oobCode = await latestCode(email, "VERIFY_EMAIL");
    if (!oobCode) throw new Error(`No verification code for ${email}`);
    const res = await fetch(`${AUTH}/identitytoolkit.googleapis.com/v1/accounts:update?key=demo-api-key`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ oobCode }),
    });
    if (!res.ok) throw new Error(await res.text());
}

export async function resetPasswordViaEmulator(email: string, newPassword: string): Promise<void> {
    const oobCode = await latestCode(email, "PASSWORD_RESET");
    if (!oobCode) throw new Error(`No reset code for ${email}`);
    const res = await fetch(`${AUTH}/identitytoolkit.googleapis.com/v1/accounts:resetPassword?key=demo-api-key`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ oobCode, newPassword }),
    });
    if (!res.ok) throw new Error(await res.text());
}
