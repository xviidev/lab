import { useEffect, useState } from "react";
import { liveQuery } from "dexie";
import { Plus, File } from "lucide-react";
import { listLocalProjects, type Project } from "@evetry/core/projects";
import { Button } from "@evetry/ui/components/ui/button";
import { SearchField } from "@evetry/ui/components/search-field";
import { Skeleton } from "@evetry/ui/components/ui/skeleton";
import {
  Empty,
  EmptyHeader,
  EmptyDescription,
} from "@evetry/ui/components/ui/empty";
import { Alert, AlertDescription } from "@evetry/ui/components/ui/alert";

/** One local project browser shared by the Forma and Spark workspaces. */
export function WorkspaceProjects({
  app,
  currentId,
  onOpen,
  onCreate,
}: {
  app: "forma" | "spark";
  currentId?: string;
  onOpen: (id: string) => void;
  onCreate: () => void;
}) {
  const [projects, setProjects] = useState<Project[]>();
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    const subscription = liveQuery(() => listLocalProjects(app)).subscribe({
      next: (value) => {
        setProjects(value);
        setError("");
      },
      error: () => setError("Daftar proyek tidak dapat dimuat."),
    });
    return () => subscription.unsubscribe();
  }, [app]);
  const filtered = projects?.filter((project) =>
    project.name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()),
  );
  return (
    <div
      className="flex min-w-0 flex-col gap-3"
      aria-label={"Proyek lokal " + app}
    >
      <Button variant="outline" onClick={onCreate}>
        <Plus data-icon="inline-start" />
        Proyek baru
      </Button>
      <SearchField
        label="Cari proyek"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {!projects && !error && <Skeleton className="h-16 w-full" />}
      <div className="flex min-w-0 flex-col gap-1">
        {filtered?.map((project) => (
          <Button
            key={project.id}
            variant={project.id === currentId ? "secondary" : "ghost"}
            className="h-auto min-w-0 justify-start gap-2 py-3 text-left whitespace-normal"
            aria-current={project.id === currentId ? "page" : undefined}
            onClick={() => onOpen(project.id)}
          >
            <File data-icon="inline-start" />
            <span className="min-w-0 flex-1 break-words">{project.name}</span>
          </Button>
        ))}
      </div>
      {filtered?.length === 0 && (
        <Empty>
          <EmptyHeader>
            <EmptyDescription>
              {query
                ? "Proyek tidak ditemukan."
                : "Belum ada proyek tersimpan."}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
    </div>
  );
}
