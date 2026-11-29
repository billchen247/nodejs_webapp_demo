/* =============================================================================
 * src/components/projects/ProjectList.tsx — List of projects with empty state
 * =============================================================================
 *
 * @author Bill Chen
 * ===========================================================================
 */

import type { Project } from "../../domain/types/index.ts";
import EmptyState from "../common/EmptyState.tsx";
import ProjectCard from "./ProjectCard.tsx";

interface ProjectListProps {
    projects: Project[];
    onDelete: (id: string) => Promise<void>;
}

export default function ProjectList({ projects, onDelete }: ProjectListProps) {
    if (projects.length === 0) {
        return (
            <EmptyState
                icon="📂"
                title="No projects yet"
                description="Create your first project above to get started!"
            />
        );
    }

    return (
        <ul data-testid="project-list" style={{ listStyle: "none", padding: 0 }}>
            {projects.map((project) => (
                <ProjectCard key={project.id} project={project} onDelete={onDelete} />
            ))}
        </ul>
    );
}
