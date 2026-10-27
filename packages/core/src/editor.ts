/** Browser-only active document state; history excludes binary image assets. */
import { create } from "zustand";
import type { Project } from "./projects";

type EditorState = {
  project: Project | null;
  past: Project[];
  future: Project[];
  load: (project: Project) => void;
  update: (project: Project) => void;
  undo: () => void;
  redo: () => void;
};
export const useEditor = create<EditorState>((set) => ({
  project: null,
  past: [],
  future: [],
  load: (project) => set({ project, past: [], future: [] }),
  update: (project) =>
    set((s) => ({
      project: { ...project, updatedAt: Date.now() },
      past: s.project ? [...s.past, s.project].slice(-50) : [],
      future: [],
    })),
  undo: () =>
    set((s) =>
      !s.project || !s.past.length
        ? {}
        : {
            project: { ...s.past[s.past.length - 1], updatedAt: Date.now() },
            past: s.past.slice(0, -1),
            future: [s.project, ...s.future],
          },
    ),
  redo: () =>
    set((s) =>
      !s.project || !s.future.length
        ? {}
        : {
            project: { ...s.future[0], updatedAt: Date.now() },
            past: [...s.past, s.project],
            future: s.future.slice(1),
          },
    ),
}));
