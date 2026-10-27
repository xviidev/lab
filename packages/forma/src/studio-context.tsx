import * as React from "react";
import type { StudioProps } from "./studio-types";
import type { StudioState } from "./use-studio-state";
import { useStudioState } from "./use-studio-state";

const StudioContext = React.createContext<StudioState | null>(null);

export function StudioProvider({
  children,
  ...props
}: StudioProps & { children: React.ReactNode }) {
  const state = useStudioState(props);
  return (
    <StudioContext.Provider value={state}>{children}</StudioContext.Provider>
  );
}

export function useStudio(): StudioState {
  const context = React.useContext(StudioContext);
  if (!context) {
    throw new Error("useStudio must be used within a <StudioProvider>");
  }
  return context;
}
