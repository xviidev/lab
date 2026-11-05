import { useEffect, useRef, useState } from "react";
import type { ReelProject } from "@evetry/core/reel-document";
import { MediaJobQueue, type MediaJobStatus } from "../engine/media-job-queue";
import { loadReelPreview, clearReelPreview } from "@evetry/core/reel-storage";
import { preparePreviewProxy } from "../engine/proxy-job";
import { useReel } from "../store/use-reel";

export function usePreviewProxies(project: ReelProject | null) {
  const [states, setStates] = useState<Record<string, MediaJobStatus>>({});
  const [revision, setRevision] = useState(0);
  const [cacheError, setCacheError] = useState("");
  const queue = useRef<MediaJobQueue | null>(null);
  const assets = project?.assets.filter(asset => asset.kind === "video" &&
    Math.max(asset.width ?? 0, asset.height ?? 0) > 1920) ?? [];
  const ids = assets.map(asset => asset.id).join(",");
  useEffect(() => {
    setStates({});
    setCacheError("");
    if (!project) return;
    const manager = new MediaJobQueue(project.id, setStates,
      () => setRevision(value => value + 1),
      () => useReel.getState().setPlaying(false),
      { read: loadReelPreview, run: preparePreviewProxy });
    queue.current = manager;
    return () => { manager.dispose(); queue.current = null; };
  }, [project?.id]);
  useEffect(() => {
    if (ids) void queue.current?.add(ids.split(","));
  }, [project?.id, ids]);
  return {
    assets, states, revision, cacheError,
    busy: Object.values(states).some(state => ["checking", "queued", "working"].includes(state.phase)),
    cancel: (id: string) => queue.current?.cancel(id),
    retry: (id: string) => queue.current?.retry(id),
    clear: async (id: string, rebuild = false) => {
      const manager = queue.current;
      if (!project || !manager) return;
      useReel.getState().setPlaying(false);
      try {
        if (!(await clearReelPreview(project.id, id))) throw new Error("Media lokal tidak tersedia.");
        if (queue.current !== manager) return;
        setCacheError("");
        manager.reset(id);
        setRevision(value => value + 1);
        if (rebuild) manager.retry(id);
      } catch {
        if (queue.current === manager) setCacheError("Cache preview gagal dihapus. Coba lagi.");
      }
    },
  };
}
