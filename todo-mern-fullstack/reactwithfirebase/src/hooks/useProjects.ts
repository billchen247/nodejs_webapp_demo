/* =============================================================================
 * src/hooks/useProjects.ts — Project CRUD hook
 * =============================================================================
 *
 * @author Bill Chen
 * ===========================================================================
 */

import { useEffect, useState } from "react";
import type { Project } from "../domain/types/index.ts";
import { useAuth } from "./useAuth.ts";

export function useProjects() {
    const { services } = useAuth();
    const [projects, setProjects] = useState<Project[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const loadProjects = async () => {
        setIsLoading(true);
        setError(null);
        try {
            const data = await services.projects.getProjects();
            setProjects(data);
        } catch (err) {
            setError((err as Error).message);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        loadProjects();
    }, [services]);

    return {
        projects,
        isLoading,
        error,
        loadProjects,
        createProject: async (
            input: Parameters<typeof services.projects.createProject>[0],
        ) => {
            const project = await services.projects.createProject(input);
            setProjects([project, ...projects]);
            return project;
        },
        updateProject: async (
            id: string,
            input: Parameters<typeof services.projects.updateProject>[1],
        ) => {
            const updated = await services.projects.updateProject(id, input);
            setProjects(projects.map((p) => (p.id === id ? updated : p)));
            return updated;
        },
        deleteProject: async (id: string) => {
            await services.projects.deleteProject(id);
            setProjects(projects.filter((p) => p.id !== id));
        },
    };
}
