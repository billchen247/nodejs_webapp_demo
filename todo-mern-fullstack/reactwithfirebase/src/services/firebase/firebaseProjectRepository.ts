/* =============================================================================
 * src/services/firebase/firebaseProjectRepository.ts — Project repository
 * =============================================================================
 *
 * Uses Cloud Firestore for project CRUD operations.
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
import type { ProjectRepository } from "../../domain/interfaces/index.ts";
import type { Project, CreateProjectInput, UpdateProjectInput } from "../../domain/types/index.ts";

function mapFirestoreDoc(id: string, data: any): Project {
    return {
        id,
        name: data.name || "",
        description: data.description || "",
        createdAt: data.createdAt || new Date().toISOString(),
        updatedAt: data.updatedAt || new Date().toISOString(),
    };
}

export function createFirebaseProjectRepository(): ProjectRepository {
    const getUserId = () => {
        const user = firebaseAuth.currentUser;
        if (!user) throw new Error("Not authenticated");
        return user.uid;
    };

    return {
        async getProjects(): Promise<Project[]> {
            const userId = getUserId();
            const q = query(
                collection(firestore, `users/${userId}/projects`),
                orderBy("createdAt", "desc"),
            );
            const snap = await getDocs(q);
            return snap.docs.map((d) => mapFirestoreDoc(d.id, d.data()));
        },

        async getProject(id: string): Promise<Project> {
            const userId = getUserId();
            const snap = await getDoc(
                doc(firestore, `users/${userId}/projects/${id}`),
            );
            if (!snap.exists()) throw new Error("Project not found");
            return mapFirestoreDoc(snap.id, snap.data());
        },

        async createProject(input: CreateProjectInput): Promise<Project> {
            const userId = getUserId();
            const now = new Date().toISOString();
            const ref = await addDoc(
                collection(firestore, `users/${userId}/projects`),
                {
                    name: input.name,
                    description: input.description || "",
                    createdAt: now,
                    updatedAt: now,
                },
            );
            return mapFirestoreDoc(ref.id, {
                name: input.name,
                description: input.description || "",
                createdAt: now,
                updatedAt: now,
            });
        },

        async updateProject(id: string, input: UpdateProjectInput): Promise<Project> {
            const userId = getUserId();
            const now = new Date().toISOString();
            const ref = doc(firestore, `users/${userId}/projects/${id}`);
            await updateDoc(ref, {
                ...input,
                updatedAt: now,
            });
            const snap = await getDoc(ref);
            return mapFirestoreDoc(snap.id, snap.data());
        },

        async deleteProject(id: string): Promise<void> {
            const userId = getUserId();
            await deleteDoc(doc(firestore, `users/${userId}/projects/${id}`));
        },
    };
}
