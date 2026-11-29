import { describe, expect, it } from "vitest";
import { mapList, mapProject, mapTodo } from "../services/mern/mappers.ts";
import { stripUndefined, toIsoString } from "../utils/timestamps.ts";

describe("MERN mappers (shapes taken from the real Express controllers)", () => {
    it("maps a todo as returned by res.json(todoDoc)", () => {
        const todo = mapTodo({
            id: "665f1c2e8f1b2a0012345678",
            ownerId: "665f1c2e8f1b2a0012345600",
            title: "Complete React assignment",
            completed: false,
            createdAt: "2026-01-02T03:04:05.000Z",
            updatedAt: "2026-01-02T03:04:05.000Z",
        });
        expect(todo).toEqual({
            id: "665f1c2e8f1b2a0012345678",
            title: "Complete React assignment",
            completed: false,
            createdAt: "2026-01-02T03:04:05.000Z",
            updatedAt: "2026-01-02T03:04:05.000Z",
        });
        expect(todo).not.toHaveProperty("ownerId");
    });

    it("accepts a raw Mongo _id as a fallback", () => {
        expect(mapTodo({ _id: "abc", title: "x", completed: true }).id).toBe("abc");
    });

    it("defaults a missing project description to an empty string", () => {
        expect(mapProject({ id: "p1", name: "P" }).description).toBe("");
    });

    it("rejects responses without an id or with the wrong shape", () => {
        expect(() => mapTodo({ title: "no id" })).toThrow(/missing an id/);
        expect(() => mapTodo("nope")).toThrow(/unexpected response/);
        expect(() => mapList({ todos: [] }, mapTodo)).toThrow(/unexpected list/);
    });

    it("maps lists", () => {
        expect(mapList([{ id: "1", name: "A" }, { id: "2", name: "B" }], mapProject).map((p) => p.name)).toEqual(["A", "B"]);
    });
});

describe("timestamp helpers", () => {
    it("normalizes strings, Dates and Firestore-like Timestamps to ISO", () => {
        const iso = "2026-03-04T05:06:07.000Z";
        expect(toIsoString(iso)).toBe(iso);
        expect(toIsoString(new Date(iso))).toBe(iso);
        expect(toIsoString({ toDate: () => new Date(iso) })).toBe(iso);
    });

    it("falls back to the epoch for garbage", () => {
        expect(toIsoString(undefined)).toBe("1970-01-01T00:00:00.000Z");
        expect(toIsoString("not a date")).toBe("1970-01-01T00:00:00.000Z");
    });

    it("strips undefined so Firestore updateDoc does not throw", () => {
        expect(stripUndefined({ a: 1, b: undefined, c: false })).toEqual({ a: 1, c: false });
    });
});
