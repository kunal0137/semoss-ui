import { Navigate } from "react-router";
import { AppLogs } from "@/features/app-logs/app-logs";
import { useProject } from "@/hooks/use-project";

/** An app's Logs tab, for its owners and editors. */
export const AppLogsPage = () => {
	const { project, permission } = useProject();
	if (permission !== "OWNER" && permission !== "EDIT") {
		return <Navigate to=".." replace />;
	}
	return <AppLogs key={project.project_id} projectId={project.project_id} />;
};
