import { create } from "zustand";

export const useFileOperations = create(() => 0);

export function beginFileOperation() {
  useFileOperations.setState((count) => count + 1);
  return () => useFileOperations.setState((count) => count - 1);
}
