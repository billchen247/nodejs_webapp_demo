/* =============================================================================
 * src/services/firebase/firebaseProjectRepository.ts — Project CRUD for Firestore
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
import type { ProjectRepository } from "../../domain/interfaces/index.ts";
import type { Project, CreateProjectInput, UpdateProjectInput } from "../../domain/types/index.ts";
import { firestore, firebaseAuth } from "./firebaseConfig.ts";

function mapFirestoreDoc(id: string, data: any): Project {
    return {
        id,
        name: data.name,
        description: data.description || "",
        createdAt: data.createdAt?.toISOString() || new Date().toISOString(),
        updatedAt: data.updatedAt?.toISOString() || new Date().toISOString(),
    };
}

export function createFirebaseProjectRepository(): ProjectRepository {
    return {
        async getProjects(): Promise<Project[]> {
            const uid = firebaseAuth.currentUser?.uid;
            if (!uid) throw new Error("Not authenticated");

            const q = query(
                collection(firestore, "users", uid, "projects"),
                orderBy("createdAt", "desc"),
            );
            const snap = await getDocs(q);
            return snap.docs.map((d) => mapFirestoreDoc(d.id, d.data()));
        },

        async getProject(id: string): Promise<Project> {
            const uid = firebaseAuth.currentUser?.uid;
            if (!uid) throw new Error("Not authenticated");

            const snap = await getDoc(doc(firestore, "users", uid, "projects", id));
            if (!snap.exists()) throw new Error("Project not found");
            return mapFirestoreDoc(snap.id, snap.data());
        },

        async createProject(input: CreateProjectInput): Promise<Project> {
            const uid = firebaseAuth.currentUser?.uid;
            if (!uid) throw new Error("Not authenticated");

            const now = new Date();
            const ref = await addDoc(collection(firestore, "users", uid, "projects"), {
                name: input.name,
                description: input.description || "",
                createdAt: now,
                updatedAt: now,
            });
            return mapFirestoreDoc(ref.id, {
                name: input.name,
                description: input.description || "",
                createdAt: now,
                updatedAt: now,
            });
        },

        async updateProject(id: string, input: UpdateProjectInput): Promise<Project> {
            const uid = firebaseAuth.currentUser?.uid;
            if (!uid) throw new Error("Not authenticated");

            const now = new Date();
            const docRef = doc(firestore, "users", uid, "projects", id);
            await updateDoc(docRef, {
                ...input,
                updatedAt: now,
            });
            const snap = await getDoc(docRef);
            return mapFirestoreDoc(snap.id, snap.data());
        },

        async deleteProject(id: string): Promise<void> {
            const uid = firebaseAuth.currentUser?.uid;
            if (!uid) throw new Error("Not authenticated");

            await deleteDoc(doc(firestore, "users", uid, "projects", id));
        },
    };
}
