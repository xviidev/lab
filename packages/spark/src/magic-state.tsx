/** Scoped durable drafts for adapted Prompt Magic views, stored in IndexedDB. */
import { saveToolDraft, type Workspace } from "@evetry/core/workspaces";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
const Scope = createContext<{
  projectId: string;
  initial: Record<string, unknown>;
  savedDrafts: Record<string, unknown>;
  report: (message: string) => void;
  openProducts?: (productId?: string) => void;
} | null>(null);
export const ToolScope = createContext("hub");
export function MagicScope({
  workspace,
  report,
  children,
  openProducts,
}: {
  workspace: Workspace;
  report: (message: string) => void;
  children: ReactNode;
  openProducts?: (productId?: string) => void;
}) {
  const initial = useRef({ ...workspace.drafts });
  return (
    <Scope.Provider
      value={{
        projectId: workspace.projectId,
        initial: initial.current,
        savedDrafts: workspace.drafts,
        report,
        openProducts,
      }}
    >
      {children}
    </Scope.Provider>
  );
}
export function useMagicProjectId() {
  return useContext(Scope)?.projectId ?? "";
}
export function useProductsNavigation() {
  return useContext(Scope)?.openProducts;
}
export function useMagicDraftSaved(key: string) {
  const scope = useContext(Scope);
  const tool = useContext(ToolScope);
  return scope?.savedDrafts[`${tool}:${key}`] !== undefined;
}
export function useMagicState<T>(
  key: string,
  initial: T | (() => T),
  persist = true,
): [T, Dispatch<SetStateAction<T>>] {
  const scope = useContext(Scope);
  const tool = useContext(ToolScope);
  persist = persist && !tool.startsWith("video-utility:");
  const draftKey = `${tool}:${key}`;
  const [value, setValue] = useState<T>(() => {
    const stored = scope?.initial[draftKey];
    return persist && stored !== undefined
      ? (stored as T)
      : typeof initial === "function"
        ? (initial as () => T)()
        : initial;
  });
  const scopeRef = useRef(scope);
  scopeRef.current = scope;
  const previous = useRef(value);
  useEffect(() => {
    if (!persist || !scopeRef.current || Object.is(previous.current, value))
      return;
    previous.current = value;
    const current = scopeRef.current;
    current.initial[draftKey] = value;
    void saveToolDraft(current.projectId, draftKey, value).catch(() =>
      current.report(
        "Draft gagal disimpan. Unduh hasil yang tampil sebelum menutup halaman, lalu periksa ruang perangkat.",
      ),
    );
  }, [value, draftKey, persist]);
  return [value, setValue];
}
