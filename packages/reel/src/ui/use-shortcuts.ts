import { useEffect, type RefObject } from "react";
import { useReel } from "../store/use-reel";
import { reelShortcut } from "../engine/shortcuts";

export function useReelShortcuts(workspace: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      const target = event.target;
      if (
        !(target instanceof HTMLElement) ||
        !workspace.current ||
        (target !== document.body && !workspace.current.contains(target)) ||
        event.defaultPrevented ||
        event.isComposing
      )
        return;
      if (
        target.closest(
          'input,textarea,select,[contenteditable]:not([contenteditable="false"]),[role="slider"],[role="combobox"],[role="checkbox"],[role="radio"],[role="dialog"],[role="alertdialog"]',
        )
      )
        return;
      if (target.closest("button") && !target.closest("[data-reel-clip]"))
        return;
      if (
        document.querySelector(
          '[role="dialog"][aria-modal="true"], [role="alertdialog"][aria-modal="true"]',
        )
      )
        return;
      const action = reelShortcut(event);
      if (
        !action ||
        (event.repeat &&
          ["play", "split", "delete", "undo", "redo"].includes(action))
      )
        return;
      if (action === "play" && target.closest("button")) return;
      const state = useReel.getState();
      if (!state.project) return;
      event.preventDefault();
      const track = state.project.tracks.find((t) =>
        t.clips.some((c) => c.id === state.selectedClipId),
      );
      if (action === "play") state.setPlaying(!state.playing);
      if (action === "undo") state.undo();
      if (action === "redo") state.redo();
      if (action === "previous" || action === "next") {
        state.setPlaying(false);
        state.setPlayhead(
          state.playhead +
            ((action === "previous" ? -1 : 1) * (event.shiftKey ? 10 : 1)) /
              state.project.fps,
        );
      }
      if (action === "split" && track && state.selectedClipId)
        state.splitClip(track.id, state.selectedClipId, state.playhead);
      if (action === "delete" && track && state.selectedClipId)
        state.removeClip(track.id, state.selectedClipId);
    };
    document.addEventListener("keydown", keydown);
    return () => document.removeEventListener("keydown", keydown);
  }, [workspace]);
}
