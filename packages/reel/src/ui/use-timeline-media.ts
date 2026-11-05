import { useEffect, useRef, useState } from "react";
import { loadReelTimeline, watchReelTimelines } from "@evetry/core/reel-storage";
import type { StoredReelTimeline } from "@evetry/core/projects";
import { MediaJobQueue, type MediaJobStatus } from "../engine/media-job-queue";
import { prepareTimelineMedia } from "../engine/timeline-media-job";

export type TimelineResource = { data: StoredReelTimeline; urls: string[] };

export function useTimelineMedia(projectId: string | undefined, ids: string[], paused: boolean) {
  const [cache, setCache] = useState(new Map<string, StoredReelTimeline>());
  const [resources, setResources] = useState(new Map<string, TimelineResource>());
  const [states, setStates] = useState<Record<string, MediaJobStatus>>({});
  const [error, setError] = useState("");
  const [watchRevision, setWatchRevision] = useState(0);
  const queue = useRef<MediaJobQueue | null>(null);
  const key = ids.join(",");
  useEffect(() => {
    setCache(new Map()); setStates({}); setError("");
    if (!projectId) return;
    const manager = new MediaJobQueue(projectId, setStates, () => {}, () => {},
      { read: loadReelTimeline, run: prepareTimelineMedia });
    queue.current = manager;
    return () => { manager.dispose(); queue.current = null; };
  }, [projectId]);
  useEffect(() => {
    queue.current?.setPaused(paused);
    queue.current?.retain(new Set(key ? key.split(",") : []));
    if (key) void queue.current?.add(key.split(","));
  }, [projectId, key, paused]);
  useEffect(() => {
    setCache(new Map());
    if (!projectId || !key) return;
    return watchReelTimelines(projectId, key.split(","), values => {
      setCache(values); setError("");
    }, () => setError("Cache timeline tidak dapat dibaca."));
  }, [projectId, key, watchRevision]);
  useEffect(() => {
    // Allocate only after commit: React may discard or repeat render calculations.
    const next = new Map([...cache].map(([id, data]) => [id,
      { data, urls: data.thumbnails.map(frame => URL.createObjectURL(frame.blob)) },
    ]));
    setResources(next);
    return () => {
      for (const resource of next.values()) resource.urls.forEach(url => URL.revokeObjectURL(url));
    };
  }, [cache]);
  const failed = ids.filter(id => states[id]?.phase === "error");
  return {
    resources, error: error || (failed.length ? "Sebagian tampilan media gagal dibuat." : ""),
    busy: ids.some(id => ["checking", "queued", "working"].includes(states[id]?.phase ?? "")),
    retry: () => {
      if (error) setWatchRevision(value => value + 1);
      failed.forEach(id => queue.current?.retry(id));
    },
  };
}
