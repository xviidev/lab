import { useNavigate, useSearch } from "@tanstack/react-router";
import { Reel } from "@evetry/reel";
import { WorkspaceProjects } from "../components/workspace-projects";
import { DocumentControls } from "../components/document-controls";

export function ReelRoute() {
  const search = useSearch({ strict: false }) as { project?: string };
  const navigate = useNavigate();

  return (
    <Reel
      projectId={search.project ?? null}
      onProjectChange={projectId => { void navigate({ to: "/reel", search: projectId ? { project: projectId } : {} }); }}
      projectsPanel={actions => <WorkspaceProjects app="reel" {...actions} />}
      documentControls={({ name, onRename, beforeImport, onImported }) => <DocumentControls name={name} onRename={onRename} beforeImport={beforeImport} onImported={onImported} />}
      onProjectReady={(projectId) => {
        // Replace, not push: the created project becomes the current URL.
        void navigate({
          to: "/reel",
          search: { project: projectId },
          replace: true,
        });
      }}
    />
  );
}
