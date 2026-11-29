/* =============================================================================
 * src/services/firebase/firebaseTodoRepository.ts — Todo repository for Firebase
 * =============================================================================
 *
 * Uses Cloud Firestore for CRUD operations on todos.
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
import type { Todo, CreateTodoInput, UpdateTodoInput } from "../../domain/types/index.ts";

function mapFirestoreDoc(id: string, data: unknown): Todo {
    const doc = data as Record<string, unknown>;
    return {
        id,
        title: (doc.title as string) || "",
        completed: (doc.completed as boolean) ?? false,
        createdAt: (doc.createdAt as string) || new Date().toISOString(),
        updatedAt: (doc.updatedAt as string) || new Date().toISOString(),
    };
}

export function createFirebaseTodoRepository(): TodoRepository {
    const getUserId = () => {
        const user = firebaseAuth.currentUser;
        if (!user) throw new Error("Not authenticated");
        return user.uid;
    };

    return {
        async getTodos(): Promise<Todo[]> {
            const userId = getUserId();
            const q = query(
                collection(firestore, `users/${userId}/todos`),
                orderBy("createdAt", "desc"),
            );
            const snap = await getDocs(q);
            return snap.docs.map((d) => mapFirestoreDoc(d.id, d.data()));
        },

        async getTodo(id: string): Promise<Todo> {
            const userId = getUserId();
            const snap = await getDoc(
                doc(firestore, `users/${userId}/todos/${id}`),
            );
            if (!snap.exists()) throw new Error("Todo not found");
            return mapFirestoreDoc(snap.id, snap.data());
        },

        async createTodo(input: CreateTodoInput): Promise<Todo> {
            const userId = getUserId();
            const now = new Date().toISOString();
            const ref = await addDoc(
                collection(firestore, `users/${userId}/todos`),
                {
                    title: input.title,
                    completed: input.completed ?? false,
                    createdAt: now,
                    updatedAt: now,
                },
            );
            return mapFirestoreDoc(ref.id, {
                title: input.title,
                completed: input.completed ?? false,
                createdAt: now,
                updatedAt: now,
            });
        },

        async updateTodo(id: string, input: UpdateTodoInput): Promise<Todo> {
            const userId = getUserId();
            const now = new Date().toISOString();
            const ref = doc(firestore, `users/${userId}/todos/${id}`);
            await updateDoc(ref, {
                ...input,
                updatedAt: now,
            });
            const snap = await getDoc(ref);
            return mapFirestoreDoc(snap.id, snap.data());
        },

        async deleteTodo(id: string): Promise<void> {
            const userId = getUserId();
            await deleteDoc(doc(firestore, `users/${userId}/todos/${id}`));
        },
    };
}
