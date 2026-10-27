import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { ArrowLeft } from "lucide-react";
import { Button } from "./ui/button";

type BackAction = { label: string; onBack: () => void };
const Navigation = createContext<{
  back?: BackAction;
  register: (id: string, action: BackAction) => () => void;
} | null>(null);

/** The app header owns back navigation; embedded tools register their current destination. */
export function WorkspaceNavigationProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [actions, setActions] = useState<Array<BackAction & { id: string }>>(
    [],
  );
  const register = useCallback((id: string, action: BackAction) => {
    setActions((current) => [
      ...current.filter((item) => item.id !== id),
      { id, ...action },
    ]);
    return () =>
      setActions((current) => current.filter((item) => item.id !== id));
  }, []);
  const value = useMemo(
    () => ({ register, back: actions.at(-1) }),
    [register, actions],
  );
  return <Navigation.Provider value={value}>{children}</Navigation.Provider>;
}

export function useWorkspaceNavigation() {
  return useContext(Navigation)?.back;
}

/** Retain a local control for standalone consumers that do not supply an app header. */
export function WorkspaceBack({
  onBack,
  label = "Kembali",
}: {
  onBack?: () => void;
  label?: string;
}) {
  const navigation = useContext(Navigation);
  const register = navigation?.register;
  const id = useId();
  const current = useRef(onBack);
  current.current = onBack;
  const enabled = Boolean(onBack);
  useEffect(() => {
    if (!register || !enabled) return;
    return register(id, { label, onBack: () => current.current?.() });
  }, [register, id, label, enabled]);
  if (navigation || !onBack) return null;
  return (
    <Button variant="ghost" size="icon-sm" onClick={onBack} aria-label={label}>
      <ArrowLeft />
    </Button>
  );
}
