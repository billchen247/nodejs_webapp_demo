/* =============================================================================
 * src/hooks/useProjects.ts — Project CRUD hook (depends only on ProjectRepository)
 * =============================================================================
 *
 * @author Bill Chen
 * ===========================================================================
 */

import { useCallback, useEffect, useState } from "react";
import type {
    CreateProjectInput,
    Project,
    UpdateProjectInput,
} from "../domain/types/index.ts";
import { useAuth } from "./useAuth.ts";

export function useProjects() {
    const { services } = useAuth();
    const [projects, setProjects] = useState<Project[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const loadProjects = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        try {
            setProjects(await services.projects.getProjects());
        } catch (err) {
            setError((err as Error).message);
        } finally {
            setIsLoading(false);
        }
    }, [services]);

    useEffect(() => {
        void loadProjects();
    }, [loadProjects]);

    const createProject = useCallback(async (input: CreateProjectInput) => {
        const project = await services.projects.createProject(input);
        setProjects((prev) => [project, ...prev.filter((p) => p.id !== project.id)]);
        return project;
    }, [services]);

    const updateProject = useCallback(async (id: string, input: UpdateProjectInput) => {
        const updated = await services.projects.updateProject(id, input);
        setProjects((prev) => prev.map((p) => (p.id === id ? updated : p)));
        return updated;
    }, [services]);

    const deleteProject = useCallback(async (id: string) => {
        await services.projects.deleteProject(id);
        setProjects((prev) => prev.filter((p) => p.id !== id));
    }, [services]);

    return {
        projects,
        isLoading,
        error,
        clearError: () => setError(null),
        loadProjects,
        createProject,
        updateProject,
        deleteProject,
    };
}
