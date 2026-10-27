import { sparkToolForPath } from "./tool-catalog";

export function sparkReturnPath(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const path = value.replace(/\/+$/, "");
  return path === "/spark" || sparkToolForPath(path) ? path : undefined;
}

/** Side-panel routes keep the active workflow mounted behind the panel. */
export function sparkWorkspacePath(
  pathname: string,
  returnTo: unknown,
  previous: string,
): string {
  if (pathname === "/spark/proyek")
    return sparkReturnPath(previous) ?? "/spark";
  if (pathname === "/spark/pustaka" || pathname.startsWith("/spark/pustaka/")) {
    return sparkReturnPath(returnTo) ?? sparkReturnPath(previous) ?? "/spark";
  }
  return sparkReturnPath(pathname) ?? "/spark";
}

export function shouldBlockProductNavigation(
  dirty: boolean,
  current: { pathname: string; project?: string },
  next: { pathname: string; project?: string },
) {
  if (!dirty) return false;
  // Adding a durable project ID after the first save leaves the editor intact.
  return (
    current.pathname !== next.pathname ||
    Boolean(current.project && current.project !== next.project)
  );
}
