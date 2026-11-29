/* =============================================================================
 * src/services/mern/mappers.ts — Express API JSON -> domain types
 * =============================================================================
 *
 * The backend's toJSON transform already renames `_id` to `id`; we still accept
 * `_id` so the adapter keeps working if that transform changes.
 *
 * @author Bill Chen
 * ===========================================================================
 */

import { AppError, type Project, type Todo } from "../../domain/types/index.ts";
import { toIsoString } from "../../utils/timestamps.ts";

function readId(raw: Record<string, unknown>): string {
    const id = raw.id ?? raw._id;
    if (typeof id !== "string" || id === "") {
        throw new AppError("INVALID_RESPONSE", "API response is missing an id.");
    }
    return id;
}

function asRecord(raw: unknown): Record<string, unknown> {
    if (typeof raw !== "object" || raw === null) {
        throw new AppError("INVALID_RESPONSE", "API returned an unexpected response.");
    }
    return raw as Record<string, unknown>;
}

export function mapTodo(raw: unknown): Todo {
    const r = asRecord(raw);
    return {
        id: readId(r),
        title: typeof r.title === "string" ? r.title : "",
        completed: r.completed === true,
        createdAt: toIsoString(r.createdAt),
        updatedAt: toIsoString(r.updatedAt),
    };
}

export function mapProject(raw: unknown): Project {
    const r = asRecord(raw);
    return {
        id: readId(r),
        name: typeof r.name === "string" ? r.name : "",
        description: typeof r.description === "string" ? r.description : "",
        createdAt: toIsoString(r.createdAt),
        updatedAt: toIsoString(r.updatedAt),
    };
}

export function mapList<T>(raw: unknown, mapItem: (item: unknown) => T): T[] {
    if (!Array.isArray(raw)) {
        throw new AppError("INVALID_RESPONSE", "API returned an unexpected list response.");
    }
    return raw.map(mapItem);
}
