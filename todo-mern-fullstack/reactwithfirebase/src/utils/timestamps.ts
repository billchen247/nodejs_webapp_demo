/* =============================================================================
 * src/utils/timestamps.ts — Normalize backend timestamps to ISO-8601 strings
 * =============================================================================
 *
 * MongoDB (via JSON) gives ISO strings; Firestore may give Timestamp objects.
 * The domain model always uses ISO strings.
 *
 * @author Bill Chen
 * ===========================================================================
 */

const EPOCH = new Date(0).toISOString();

export function toIsoString(value: unknown): string {
    if (value instanceof Date) {
        return Number.isNaN(value.getTime()) ? EPOCH : value.toISOString();
    }
    if (typeof value === "string" || typeof value === "number") {
        const date = new Date(value);
        return Number.isNaN(date.getTime()) ? EPOCH : date.toISOString();
    }
    if (
        typeof value === "object" &&
        value !== null &&
        "toDate" in value &&
        typeof (value as { toDate: unknown }).toDate === "function"
    ) {
        return toIsoString((value as { toDate: () => Date }).toDate());
    }
    return EPOCH;
}

export function stripUndefined<T extends Record<string, unknown>>(input: T): Partial<T> {
    return Object.fromEntries(
        Object.entries(input).filter(([, v]) => v !== undefined),
    ) as Partial<T>;
}
