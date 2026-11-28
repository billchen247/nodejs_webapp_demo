/* =============================================================================
 * src/services/firebase/firebaseTodoRepository.ts — Todo CRUD for Firestore
 * =============================================================================
 *
 * @author Bill Chen
 * ===========================================================================
 */

import {
    collection,
    query,
    orderBy,
    getDocs,
    getDoc,
    addDoc,
    updateDoc,
    deleteDoc,
    doc,
} from "firebase/firestore";
import type { TodoRepository } from "../../domain/interfaces/index.ts";
import type { Todo, CreateTodoInput, UpdateTodoInput } from "../../domain/types/index.ts";
import { firestore, firebaseAuth } from "./firebaseConfig.ts";

function mapFirestoreDoc(id: string, data: any): Todo {
    return {
        id,
        title: data.title,
        completed: data.completed,
        createdAt: data.createdAt?.toISOString() || new Date().toISOString(),
        updatedAt: data.updatedAt?.toISOString() || new Date().toISOString(),
    };
}

export function createFirebaseTodoRepository(): TodoRepository {
    return {
        async getTodos(): Promise<Todo[]> {
            const uid = firebaseAuth.currentUser?.uid;
            if (!uid) throw new Error("Not authenticated");

            const q = query(
                collection(firestore, "users", uid, "todos"),
                orderBy("createdAt", "desc"),
            );
            const snap = await getDocs(q);
            return snap.docs.map((d) => mapFirestoreDoc(d.id, d.data()));
        },

        async getTodo(id: string): Promise<Todo> {
            const uid = firebaseAuth.currentUser?.uid;
            if (!uid) throw new Error("Not authenticated");

            const snap = await getDoc(doc(firestore, "users", uid, "todos", id));
            if (!snap.exists()) throw new Error("Todo not found");
            return mapFirestoreDoc(snap.id, snap.data());
        },

        async createTodo(input: CreateTodoInput): Promise<Todo> {
            const uid = firebaseAuth.currentUser?.uid;
            if (!uid) throw new Error("Not authenticated");

            const now = new Date();
            const ref = await addDoc(collection(firestore, "users", uid, "todos"), {
                title: input.title,
                completed: input.completed ?? false,
                createdAt: now,
                updatedAt: now,
            });
            return mapFirestoreDoc(ref.id, {
                title: input.title,
                completed: input.completed ?? false,
                createdAt: now,
                updatedAt: now,
            });
        },

        async updateTodo(id: string, input: UpdateTodoInput): Promise<Todo> {
            const uid = firebaseAuth.currentUser?.uid;
            if (!uid) throw new Error("Not authenticated");

            const now = new Date();
            const docRef = doc(firestore, "users", uid, "todos", id);
            await updateDoc(docRef, {
                ...input,
                updatedAt: now,
            });
            const snap = await getDoc(docRef);
            return mapFirestoreDoc(snap.id, snap.data());
        },

        async deleteTodo(id: string): Promise<void> {
            const uid = firebaseAuth.currentUser?.uid;
            if (!uid) throw new Error("Not authenticated");

            await deleteDoc(doc(firestore, "users", uid, "todos", id));
        },
    };
}
