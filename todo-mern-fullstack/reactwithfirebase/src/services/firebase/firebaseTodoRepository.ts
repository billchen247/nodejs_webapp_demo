/* =============================================================================
 * src/services/firebase/firebaseTodoRepository.ts — Todo repository for Firebase
 * =============================================================================
 *
 * Cloud Firestore path: users/{uid}/todos/{todoId}. Ownership is encoded in the
 * path and enforced by firestore.rules. Timestamps are stored as ISO strings.
 *
 * @author Bill Chen
 * ===========================================================================
 */

import {
    collection,
    addDoc,
    getDocs,
    getDoc,
    updateDoc,
    deleteDoc,
    doc,
    query,
    orderBy,
} from "firebase/firestore";
import { firestore, firebaseAuth } from "./firebaseConfig.ts";
import type { TodoRepository } from "../../domain/interfaces/index.ts";
import {
    AppError,
    type Todo,
    type CreateTodoInput,
    type UpdateTodoInput,
} from "../../domain/types/index.ts";
import { stripUndefined, toIsoString } from "../../utils/timestamps.ts";

function mapTodoDoc(id: string, data: Record<string, unknown>): Todo {
    return {
        id,
        title: typeof data.title === "string" ? data.title : "",
        completed: data.completed === true,
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
    };
}

function requireUserId(): string {
    const user = firebaseAuth.currentUser;
    if (!user) throw new AppError("UNAUTHENTICATED", "Not authenticated");
    return user.uid;
}

export function createFirebaseTodoRepository(): TodoRepository {
    const todosPath = (uid: string) => `users/${uid}/todos`;

    return {
        async getTodos(): Promise<Todo[]> {
            const uid = requireUserId();
            const q = query(collection(firestore, todosPath(uid)), orderBy("createdAt", "desc"));
            const snap = await getDocs(q);
            return snap.docs.map((d) => mapTodoDoc(d.id, d.data()));
        },

        async getTodo(id: string): Promise<Todo> {
            const uid = requireUserId();
            const snap = await getDoc(doc(firestore, todosPath(uid), id));
            if (!snap.exists()) throw new AppError("NOT_FOUND", "Todo not found.");
            return mapTodoDoc(snap.id, snap.data());
        },

        async createTodo(input: CreateTodoInput): Promise<Todo> {
            const uid = requireUserId();
            const now = new Date().toISOString();
            const data = {
                title: input.title.trim(),
                completed: input.completed ?? false,
                createdAt: now,
                updatedAt: now,
            };
            const ref = await addDoc(collection(firestore, todosPath(uid)), data);
            return mapTodoDoc(ref.id, data);
        },

        async updateTodo(id: string, input: UpdateTodoInput): Promise<Todo> {
            const uid = requireUserId();
            const ref = doc(firestore, todosPath(uid), id);
            const patch = stripUndefined({
                title: input.title?.trim(),
                completed: input.completed,
            });
            await updateDoc(ref, { ...patch, updatedAt: new Date().toISOString() });
            const snap = await getDoc(ref);
            if (!snap.exists()) throw new AppError("NOT_FOUND", "Todo not found.");
            return mapTodoDoc(snap.id, snap.data());
        },

        async deleteTodo(id: string): Promise<void> {
            const uid = requireUserId();
            await deleteDoc(doc(firestore, todosPath(uid), id));
        },
    };
}
