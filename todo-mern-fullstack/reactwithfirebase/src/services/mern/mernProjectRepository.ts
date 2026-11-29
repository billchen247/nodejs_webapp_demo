/* =============================================================================
 * src/services/mern/mernProjectRepository.ts — Project CRUD for the Express API
 * =============================================================================
 *
 * The backend returns bare objects/arrays (no wrapper) and 204 for DELETE.
 *
 * @author Bill Chen
 * ===========================================================================
 */

import type { ProjectRepository } from "../../domain/interfaces/index.ts";
import type { Project, CreateProjectInput, UpdateProjectInput } from "../../domain/types/index.ts";
import apiClient from "./apiClient.ts";
import { mapList, mapProject } from "./mappers.ts";

export function createMernProjectRepository(): ProjectRepository {
    return {
        async getProjects(): Promise<Project[]> {
            const response = await apiClient.get<unknown>("/api/projects");
            return mapList(response.data, mapProject);
        },

        async getProject(id: string): Promise<Project> {
            const response = await apiClient.get<unknown>(`/api/projects/${encodeURIComponent(id)}`);
            return mapProject(response.data);
        },

        async createProject(input: CreateProjectInput): Promise<Project> {
            const response = await apiClient.post<unknown>("/api/projects", input);
            return mapProject(response.data);
        },

        async updateProject(id: string, input: UpdateProjectInput): Promise<Project> {
            const response = await apiClient.patch<unknown>(
                `/api/projects/${encodeURIComponent(id)}`,
                input,
            );
            return mapProject(response.data);
        },

        async deleteProject(id: string): Promise<void> {
            await apiClient.delete(`/api/projects/${encodeURIComponent(id)}`);
        },
    };
}
