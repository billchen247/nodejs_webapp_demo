/* =============================================================================
 * src/services/firebase/firebaseProjectRepository.ts — Project repository
 * =============================================================================
 *
 * Cloud Firestore path: users/{uid}/projects/{projectId}. Ownership is encoded
 * in the path and enforced by firestore.rules. Timestamps are stored as ISO
 * strings.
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
import {
    AppError,
    type Project,
    type CreateProjectInput,
    type UpdateProjectInput,
} from "../../domain/types/index.ts";
import { stripUndefined, toIsoString } from "../../utils/timestamps.ts";

function mapProjectDoc(id: string, data: Record<string, unknown>): Project {
    return {
        id,
        name: typeof data.name === "string" ? data.name : "",
        description: typeof data.description === "string" ? data.description : "",
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
    };
}

function requireUserId(): string {
    const user = firebaseAuth.currentUser;
    if (!user) throw new AppError("UNAUTHENTICATED", "Not authenticated");
    return user.uid;
}

export function createFirebaseProjectRepository(): ProjectRepository {
    const projectsPath = (uid: string) => `users/${uid}/projects`;

    return {
        async getProjects(): Promise<Project[]> {
            const uid = requireUserId();
            const q = query(collection(firestore, projectsPath(uid)), orderBy("createdAt", "desc"));
            const snap = await getDocs(q);
            return snap.docs.map((d) => mapProjectDoc(d.id, d.data()));
        },

        async getProject(id: string): Promise<Project> {
            const uid = requireUserId();
            const snap = await getDoc(doc(firestore, projectsPath(uid), id));
            if (!snap.exists()) throw new AppError("NOT_FOUND", "Project not found.");
            return mapProjectDoc(snap.id, snap.data());
        },

        async createProject(input: CreateProjectInput): Promise<Project> {
            const uid = requireUserId();
            const now = new Date().toISOString();
            const data = {
                name: input.name.trim(),
                description: (input.description ?? "").trim(),
                createdAt: now,
                updatedAt: now,
            };
            const ref = await addDoc(collection(firestore, projectsPath(uid)), data);
            return mapProjectDoc(ref.id, data);
        },

        async updateProject(id: string, input: UpdateProjectInput): Promise<Project> {
            const uid = requireUserId();
            const ref = doc(firestore, projectsPath(uid), id);
            const patch = stripUndefined({
                name: input.name?.trim(),
                description: input.description?.trim(),
            });
            await updateDoc(ref, { ...patch, updatedAt: new Date().toISOString() });
            const snap = await getDoc(ref);
            if (!snap.exists()) throw new AppError("NOT_FOUND", "Project not found.");
            return mapProjectDoc(snap.id, snap.data());
        },

        async deleteProject(id: string): Promise<void> {
            const uid = requireUserId();
            await deleteDoc(doc(firestore, projectsPath(uid), id));
        },
    };
}
