/** Active Reel document, selection and undo/redo. Durable copies live in IndexedDB. */
import { create } from "zustand";
import {
  clampClip,
  sortedClips,
  timelineDuration,
  type ReelClip,
  type ReelText,
  type ReelProject,
  type ReelTrack,
  type ReelTransition,
} from "@evetry/core/reel-document";
import { applyTransition } from "../engine/transitions";
import { magneticProject, reorderVideo } from "../engine/magnetic-timeline";

const HISTORY_LIMIT = 50;

type ReelState = {
  copiedTextStyle: Omit<ReelText, "value" | "boxWidth"> | null;
  copyTextStyle: (text: ReelText) => void;
  project: ReelProject | null;
  selectedClipId: string | null;
  playhead: number;
  playing: boolean;
  looping: boolean;
  past: ReelProject[];
  future: ReelProject[];
  load: (project: ReelProject) => void;
  /** Every structural edit goes through here so history and persistence stay in sync. */
  commit: (next: ReelProject) => void;
  updateTitle: (title: string) => void;
  setSelectedClip: (clipId: string | null) => void;
  setPlayhead: (seconds: number) => void;
  setPlaying: (playing: boolean) => void;
  setLooping: (looping: boolean) => void;
  updateTrack: (
    trackId: string,
    patch: Partial<Pick<ReelTrack, "muted" | "hidden">>,
  ) => void;
  addClip: (trackId: string, clip: ReelClip) => void;
  updateClip: (
    trackId: string,
    clipId: string,
    patch: Partial<ReelClip>,
  ) => void;
  removeClip: (trackId: string, clipId: string) => void;
  splitClip: (trackId: string, clipId: string, at: number) => void;
  addElement: (clip: ReelClip, asset?: ReelProject["assets"][number]) => void;
  setTransition: (trackId: string, clipId: string, transition: ReelTransition | null) => void;
  setAllTransitions: (trackId: string, transition: ReelTransition | null) => void;
  duplicateClip: (trackId: string, clipId: string) => void;
  moveLayer: (trackId: string, clipId: string, direction: -1 | 1) => void;
  reorderVideo: (trackId: string, clipId: string, index: number) => void;
  undo: () => void;
  redo: () => void;
};

function mapTrack(
  project: ReelProject,
  trackId: string,
  change: (track: ReelTrack) => ReelTrack,
): ReelProject {
  return {
    ...project,
    tracks: project.tracks.map((track) =>
      track.id === trackId ? change(track) : track,
    ),
  };
}

export const useReel = create<ReelState>((set, get) => ({
  copiedTextStyle: null,
  copyTextStyle: ({ value: _value, boxWidth: _width, ...style }) => set({ copiedTextStyle: style }),
  project: null,
  selectedClipId: null,
  playhead: 0,
  playing: false,
  looping: false,
  past: [],
  future: [],

  load: (project) =>
    set({
      project: magneticProject(project),
      selectedClipId: null,
      playhead: 0,
      playing: false,
      past: [],
      future: [],
    }),

  commit: (next) => {
    next = magneticProject(next);
    set((state) => ({
      project: { ...next, updatedAt: Date.now() },
      playhead: Math.min(state.playhead, timelineDuration(next)),
      past: state.project
        ? [...state.past, state.project].slice(-HISTORY_LIMIT)
        : [],
      future: [],
    }));
  },

  updateTitle: (title) => {
    const project = get().project;
    if (!project) return;
    get().commit({
      ...project,
      title: title.slice(0, 200) || "Video tanpa judul",
    });
  },

  setSelectedClip: (selectedClipId) => set({ selectedClipId }),
  setPlayhead: (playhead) =>
    set(() => {
      const project = get().project;
      const limit = project ? timelineDuration(project) : 0;
      return { playhead: Math.min(Math.max(0, playhead), limit) };
    }),
  setPlaying: (playing) => set({ playing }),
  setLooping: (looping) => set({ looping }),
  updateTrack: (trackId, patch) => {
    const project = get().project;
    if (project)
      get().commit(
        mapTrack(project, trackId, (track) => ({ ...track, ...patch })),
      );
  },

  addClip: (trackId, clip) => {
    const project = get().project;
    if (!project) return;
    get().commit(
      mapTrack(project, trackId, (track) => ({
        ...track,
        clips: [
          ...track.clips,
          clampClip(
            clip,
            project.assets.find((asset) => asset.id === clip.assetId && asset.kind !== "image")?.duration,
          ),
        ],
      })),
    );
  },

  updateClip: (trackId, clipId, patch) => {
    const project = get().project;
    if (!project) return;
    get().commit(
      mapTrack(project, trackId, (track) => ({
        ...track,
        clips: track.clips.map((clip) =>
          clip.id === clipId
            ? clampClip(
                {
                  ...clip,
                  ...patch,
                  duration: patch.duration ?? (patch.audioRate === undefined
                    ? clip.duration
                    : clip.duration * (clip.audioRate ?? 1) / patch.audioRate),
                },
                project.assets.find((asset) => asset.id === clip.assetId && asset.kind !== "image")
                  ?.duration,
              )
            : clip,
        ),
      })),
    );
  },

  removeClip: (trackId, clipId) => {
    const project = get().project;
    if (!project) return;
    get().commit(
      mapTrack(project, trackId, (track) => ({
        ...track,
        clips: track.clips.filter((clip) => clip.id !== clipId),
      })),
    );
    if (get().selectedClipId === clipId) set({ selectedClipId: null });
  },

  /** Splitting preserves the source range and playback direction of both halves. */
  splitClip: (trackId, clipId, at) => {
    const project = get().project;
    if (!project) return;
    const track = project.tracks.find((item) => item.id === trackId);
    const clip = track?.clips.find((item) => item.id === clipId);
    if (!clip) return;
    const offset = at - clip.start;
    if (offset <= 0 || offset >= clip.duration) return;
    get().commit(
      mapTrack(project, trackId, (item) => ({
        ...item,
        clips: item.clips.flatMap((current) =>
          current.id !== clipId
            ? [current]
            : [
                {
                  ...current,
                  in: current.reversed ? current.in + (current.duration - offset) * (current.audioRate ?? 1) : current.in,
                  duration: offset,
                },
                {
                  ...current,
                  id: crypto.randomUUID(),
                  transitionIn: undefined,
                  start: at,
                  in: current.reversed ? current.in : current.in + offset * (current.audioRate ?? 1),
                  duration: current.duration - offset,
                },
              ],
        ),
      })),
    );
  },

  addElement: (clip, asset) => {
    const project = get().project;
    if (!project) return;
    const track = project.tracks.find(item => item.kind === "element") ?? {
      id: crypto.randomUUID(), kind: "element" as const, name: "Elemen", muted: false, hidden: false, clips: [],
    };
    const tracks = project.tracks.some(item => item.id === track.id) ? project.tracks : [...project.tracks, track];
    get().commit({ ...project, assets: asset ? [...project.assets, asset] : project.assets,
      tracks: tracks.map(item => item.id === track.id ? { ...item, clips: [...item.clips, clip] } : item) });
    set({ selectedClipId: clip.id });
  },
  setTransition: (trackId, clipId, transition) => {
    const project = get().project;
    if (!project) return;
    const next = applyTransition(project, trackId, clipId, transition);
    if (next !== project) get().commit(next);
  },
  setAllTransitions: (trackId, transition) => {
    const project = get().project;
    const track = project?.tracks.find((item) => item.id === trackId);
    if (!project || track?.kind !== "video" || track.clips.length < 2) return;
    get().commit(mapTrack(project, trackId, (current) => ({
      ...current,
      clips: sortedClips(current).map((clip, index) => ({
        ...clip,
        transitionIn: index > 0 ? transition ?? undefined : undefined,
      })),
    })));
  },
  duplicateClip: (trackId, clipId) => {
    const project = get().project, track = project?.tracks.find(item => item.id === trackId);
    const clip = track?.clips.find(item => item.id === clipId);
    if (!project || !track || !clip) return;
    const visual = track.kind === "element" || track.kind === "text";
    const duplicate = { ...clip, id: crypto.randomUUID(), transitionIn: undefined,
      start: visual ? clip.start : Math.max(...track.clips.map(item => item.start + item.duration)),
      transform: visual ? { ...clip.transform, x: clip.transform.x + 24, y: clip.transform.y + 24 } : clip.transform };
    get().addClip(trackId, duplicate); set({ selectedClipId: duplicate.id });
  },
  moveLayer: (trackId, clipId, direction) => {
    const project = get().project, track = project?.tracks.find(item => item.id === trackId);
    if (!project || !track || !["text", "element"].includes(track.kind)) return;
    const clips = [...track.clips], index = clips.findIndex(item => item.id === clipId), target = index + direction;
    if (index < 0 || target < 0 || target >= clips.length) return;
    [clips[index], clips[target]] = [clips[target]!, clips[index]!];
    get().commit(mapTrack(project, trackId, item => ({ ...item, clips })));
  },
  reorderVideo: (trackId, clipId, index) => {
    const project = get().project;
    if (project) get().commit(mapTrack(project, trackId, track => reorderVideo(track, clipId, index)));
  },

  undo: () =>
    set((state) => {
      if (!state.project || !state.past.length) return {};
      const previous = state.past[state.past.length - 1];
      return {
        project: previous,
        playhead: Math.min(state.playhead, timelineDuration(previous)),
        past: state.past.slice(0, -1),
        future: [state.project, ...state.future].slice(0, HISTORY_LIMIT),
        selectedClipId: previous.tracks.some(track => track.clips.some(clip => clip.id === state.selectedClipId)) ? state.selectedClipId : null,
      };
    }),

  redo: () =>
    set((state) => {
      if (!state.project || !state.future.length) return {};
      return {
        project: state.future[0],
        playhead: Math.min(state.playhead, timelineDuration(state.future[0])),
        past: [...state.past, state.project].slice(-HISTORY_LIMIT),
        future: state.future.slice(1),
        selectedClipId: state.future[0].tracks.some(track => track.clips.some(clip => clip.id === state.selectedClipId)) ? state.selectedClipId : null,
      };
    }),
}));
