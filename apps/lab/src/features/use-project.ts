import { useEffect, useState, useRef } from "react";
import { liveQuery } from "dexie";
import { useSearch, useNavigate } from "@tanstack/react-router";
import {
  db,
  defaultBanner,
  defaultReel,
  defaultSpark,
  projectSchema,
  randomProjectName,
  stageProject,
  pendingProject,
  type Project,
} from "@evetry/core/projects";
import { useEditor } from "@evetry/core/editor";

function createDraftProject(app: Project["app"]): Project {
  const common = {
    id: crypto.randomUUID(),
    name: randomProjectName(),
    updatedAt: Date.now(),
  };
  switch (app) {
    case "forma": return stageProject({ ...common, app, data: defaultBanner });
    case "spark": return stageProject({ ...common, app, data: defaultSpark });
    case "reel": return stageProject({ ...common, app, data: defaultReel });
  }
}

export function useProject(app: Project["app"]) {
  const search = useSearch({ strict: false }) as { project?: string };
  const navigate = useNavigate();
  const { project, load } = useEditor();
  const [status, setStatus] = useState("Memuat…");
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [persisted, setPersisted] = useState(false);
  const baseline = useRef("");
  const openedProject = useRef<string | null>(null);
  useEffect(() => {
    // Adding the URL after the first save must not remount/reset the active editor.
    if (search.project && openedProject.current === search.project) return;
    let cancelled = false;
    setReady(false);
    setError("");
    async function open() {
      let p: Project;
      if (search.project) {
        const stored =
          (await db.projects.get(search.project)) ??
          pendingProject(search.project);
        if (!stored || stored.app !== app)
          throw new Error(
            "Proyek tidak ditemukan. Kembali ke beranda untuk membuat proyek baru.",
          );
        p = projectSchema.parse(stored);
      } else {
        p = createDraftProject(app);
      }
      if (cancelled) return;
      baseline.current = JSON.stringify({ name: p.name, data: p.data });
      openedProject.current = p.id;
      load(p);
      setReady(true);
    }
    // Deferring also prevents StrictMode's initial effect probe from creating duplicate projects.
    const start = setTimeout(() => {
      void open().catch((e: Error) => {
        if (!cancelled)
          setError(e.message || "Penyimpanan lokal tidak tersedia.");
      });
    }, 0);
    return () => {
      cancelled = true;
      clearTimeout(start);
    };
  }, [app, search.project, load, navigate]);
  useEffect(() => {
    if (!ready || !project || project.app !== app) return;
    const id = project.id;
    const subscription = liveQuery(() => db.projects.get(id)).subscribe({
      next: (saved) => {
        setPersisted(Boolean(saved));
        setStatus(saved ? "Tersimpan di perangkat" : "Belum disimpan");
        if (saved && !search.project)
          void navigate({
            to: ".",
            search: (previous) => ({ ...previous, project: id }),
            replace: true,
          });
      },
      error: () => setError("Penyimpanan lokal tidak tersedia."),
    });
    return () => subscription.unsubscribe();
  }, [ready, project?.id, app, search.project, navigate]);
  useEffect(() => {
    if (!ready || !project || project.app !== app) return;
    const content = JSON.stringify({ name: project.name, data: project.data });
    if (baseline.current === content) return;
    baseline.current = content;
    setStatus("Menyimpan…");
    let cancelled = false;
    void db.projects
      .put(project)
      .then(() => {
        if (!cancelled) setStatus("Tersimpan di perangkat");
      })
      .catch(() => {
        if (!cancelled)
          setStatus("Gagal menyimpan. Ekspor cadangan proyek Anda.");
      });
    return () => {
      cancelled = true;
    };
  }, [project, ready, app]);
  return {
    project: ready && project?.app === app ? project : null,
    status,
    error,
    persisted,
    createNew: () => {
      const next = createDraftProject(app);
      void navigate({ to: `/${app}`, search: { project: next.id } });
    },
  };
}
