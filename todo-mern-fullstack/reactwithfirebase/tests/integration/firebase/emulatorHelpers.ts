export const PROJECT_ID = "demo-todo-app";
const AUTH = "http://localhost:9099";
const IDTK = `${AUTH}/identitytoolkit.googleapis.com/v1`;

interface OobCode {
    email: string;
    requestType: string;
    oobCode: string;
}

export async function clearEmulators(): Promise<void> {
    await fetch(`${AUTH}/emulator/v1/projects/${PROJECT_ID}/accounts`, { method: "DELETE" });
    await fetch(`http://localhost:8080/emulator/v1/projects/${PROJECT_ID}/databases/(default)/documents`, {
        method: "DELETE",
    });
}

export async function listOobCodes(): Promise<OobCode[]> {
    const res = await fetch(`${AUTH}/emulator/v1/projects/${PROJECT_ID}/oobCodes`);
    return ((await res.json()) as { oobCodes: OobCode[] }).oobCodes;
}

export async function latestOobCode(email: string, requestType: "VERIFY_EMAIL" | "PASSWORD_RESET"): Promise<string> {
    const match = (await listOobCodes()).filter((c) => c.email === email && c.requestType === requestType).pop();
    if (!match) throw new Error(`No ${requestType} code issued for ${email}`);
    return match.oobCode;
}

export async function applyVerifyEmail(oobCode: string): Promise<void> {
    const res = await fetch(`${IDTK}/accounts:update?key=demo-api-key`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ oobCode }),
    });
    if (!res.ok) throw new Error(`verifyEmail failed: ${await res.text()}`);
}

export async function applyPasswordReset(oobCode: string, newPassword: string): Promise<void> {
    const res = await fetch(`${IDTK}/accounts:resetPassword?key=demo-api-key`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ oobCode, newPassword }),
    });
    if (!res.ok) throw new Error(`resetPassword failed: ${await res.text()}`);
}
