import { useEffect, useState } from "react";
import { liveQuery } from "dexie";
import { readWorkspace, type Workspace } from "@evetry/core/workspaces";
export function useWorkspace(id?: string) {
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!id) return;
    setError("");
    const subscription = liveQuery(() => readWorkspace(id)).subscribe({
      next: (data) => setWorkspace(data),
      error: () => setError("Data produk proyek tidak dapat dimuat."),
    });
    return () => subscription.unsubscribe();
  }, [id]);
  return {
    workspace: workspace?.projectId === id ? workspace : null,
    setWorkspace,
    error,
  };
}
