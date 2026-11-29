/* =============================================================================
 * src/hooks/useProject.ts — Single-project hook for the details page
 * =============================================================================
 *
 * @author Bill Chen
 * ===========================================================================
 */

import { useCallback, useEffect, useState } from "react";
import type { Project, UpdateProjectInput } from "../domain/types/index.ts";
import { useAuth } from "./useAuth.ts";

export function useProject(projectId: string | undefined) {
    const { services } = useAuth();
    const [project, setProject] = useState<Project | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!projectId) {
            setIsLoading(false);
            setError("Project not found.");
            return;
        }
        let cancelled = false;
        setIsLoading(true);
        setError(null);
        services.projects
            .getProject(projectId)
            .then((p) => {
                if (!cancelled) setProject(p);
            })
            .catch((err: Error) => {
                if (!cancelled) setError(err.message);
            })
            .finally(() => {
                if (!cancelled) setIsLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [projectId, services]);

    const updateProject = useCallback(async (input: UpdateProjectInput) => {
        if (!projectId) throw new Error("Project not found.");
        const updated = await services.projects.updateProject(projectId, input);
        setProject(updated);
        return updated;
    }, [projectId, services]);

    const deleteProject = useCallback(async () => {
        if (!projectId) throw new Error("Project not found.");
        await services.projects.deleteProject(projectId);
    }, [projectId, services]);

    return { project, isLoading, error, updateProject, deleteProject };
}
