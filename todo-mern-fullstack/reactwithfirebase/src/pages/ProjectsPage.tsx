/* =============================================================================
 * src/pages/ProjectsPage.tsx — Projects page
 * =============================================================================
 *
 * @author Bill Chen
 * ===========================================================================
 */

import { useProjects } from "../hooks/useProjects.ts";
import Loading from "../components/common/Loading.tsx";
import ErrorMessage from "../components/common/ErrorMessage.tsx";
import ProjectForm from "../components/projects/ProjectForm.tsx";
import ProjectList from "../components/projects/ProjectList.tsx";

export default function ProjectsPage() {
    const { projects, isLoading, error, clearError, createProject, deleteProject } = useProjects();

    return (
        <div style={{ padding: "2rem", maxWidth: "800px", margin: "0 auto" }}>
            <h1>My Projects</h1>

            {error && <ErrorMessage message={error} onDismiss={clearError} />}

            <ProjectForm
                submitLabel="Create Project"
                submittingLabel="Creating..."
                resetOnSuccess
                onSubmit={async (values) => void (await createProject(values))}
            />

            {isLoading ? (
                <Loading message="Loading projects..." />
            ) : (
                <ProjectList projects={projects} onDelete={deleteProject} />
            )}
        </div>
    );
}
