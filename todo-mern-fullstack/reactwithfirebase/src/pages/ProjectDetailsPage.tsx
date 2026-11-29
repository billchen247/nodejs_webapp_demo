/* =============================================================================
 * src/pages/ProjectDetailsPage.tsx — Project details page
 * =============================================================================
 *
 * @author Bill Chen
 * ===========================================================================
 */

import { useNavigate, useParams } from "react-router";
import { useProject } from "../hooks/useProject.ts";
import Loading from "../components/common/Loading.tsx";
import ErrorMessage from "../components/common/ErrorMessage.tsx";
import ProjectDetails from "../components/projects/ProjectDetails.tsx";

export default function ProjectDetailsPage() {
    const { projectId } = useParams<{ projectId: string }>();
    const navigate = useNavigate();
    const { project, isLoading, error, updateProject, deleteProject } = useProject(projectId);

    return (
        <div style={{ padding: "2rem", maxWidth: "600px", margin: "0 auto" }}>
            {isLoading && <Loading message="Loading project..." />}
            {!isLoading && error && (
                <>
                    <ErrorMessage message={error} />
                    <button type="button" className="secondary" onClick={() => navigate("/projects")}>
                        Back to projects
                    </button>
                </>
            )}
            {!isLoading && !error && project && (
                <ProjectDetails
                    project={project}
                    onUpdate={async (values) => void (await updateProject(values))}
                    onDelete={async () => {
                        await deleteProject();
                        navigate("/projects");
                    }}
                    onBack={() => navigate("/projects")}
                />
            )}
        </div>
    );
}
