/* =============================================================================
 * src/services/mern/mernProjectRepository.ts — Project CRUD for the Express API
 * =============================================================================
 *
 * Maps the backend's bare object/array responses to the domain Project type.
 *
 * @author Bill Chen
 * ===========================================================================
 */

import type { ProjectRepository } from "../../domain/interfaces/index.ts";
import type { Project, CreateProjectInput, UpdateProjectInput } from "../../domain/types/index.ts";
import apiClient from "./apiClient.ts";

export function createMernProjectRepository(): ProjectRepository {
    return {
        async getProjects(): Promise<Project[]> {
            const response = await apiClient.get<Project[]>("/api/projects");
            return response.data;
        },

        async getProject(id: string): Promise<Project> {
            const response = await apiClient.get<Project>(`/api/projects/${id}`);
            return response.data;
        },

        async createProject(input: CreateProjectInput): Promise<Project> {
            const response = await apiClient.post<Project>("/api/projects", input);
            return response.data;
        },

        async updateProject(id: string, input: UpdateProjectInput): Promise<Project> {
            const response = await apiClient.patch<Project>(`/api/projects/${id}`, input);
            return response.data;
        },

        async deleteProject(id: string): Promise<void> {
            await apiClient.delete(`/api/projects/${id}`);
        },
    };
}
