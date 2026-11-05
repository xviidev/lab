export type ReelShortcut =
  "play" | "previous" | "next" | "split" | "undo" | "redo" | "delete";
export function reelShortcut(event: {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
}): ReelShortcut | null {
  if (event.altKey) return null;
  const key = event.key.toLowerCase();
  if (event.ctrlKey || event.metaKey) {
    if (key === "z") return event.shiftKey ? "redo" : "undo";
    if (key === "y") return "redo";
    return null;
  }
  const actions: Record<string, ReelShortcut> = {
    " ": "play",
    arrowleft: "previous",
    arrowright: "next",
    s: "split",
    delete: "delete",
    backspace: "delete",
  };
  return actions[key] ?? null;
}
