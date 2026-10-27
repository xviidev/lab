import { createContext, useContext, type ComponentProps, type ReactNode, type CSSProperties } from "react";
import * as DialogUI from "./ui/dialog";
import * as DrawerUI from "./ui/drawer";
import { Button } from "./ui/button";
import { useMediaQuery } from "../hooks/use-media-query";
import { cn } from "../lib/utils";

const OverlayContext = createContext(false);

/** Compose actual shadcn primitives: a desktop dialog and a narrow-screen drawer. */
export function ResponsiveDialog({ open, onOpenChange, children, mode = "adaptive", mediaQuery = "(max-width: 767px)", disablePointerDismissal }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
  mode?: "adaptive" | "drawer";
  mediaQuery?: string;
  disablePointerDismissal?: boolean;
}) {
  const compact = useMediaQuery(mediaQuery);
  const drawer = mode === "drawer" || compact;
  return <OverlayContext.Provider value={drawer}>
    {drawer ? <DrawerUI.Drawer open={open} onOpenChange={onOpenChange} swipeDirection={compact ? "down" : "right"} showSwipeHandle={compact} disablePointerDismissal={disablePointerDismissal}>{children}</DrawerUI.Drawer>
      : <DialogUI.Dialog open={open} onOpenChange={onOpenChange} disablePointerDismissal={disablePointerDismissal}>{children}</DialogUI.Dialog>}
  </OverlayContext.Provider>;
}

export function ResponsiveDialogContent({ className, children, showCloseButton = true, ...props }: Omit<ComponentProps<typeof DialogUI.DialogContent>, "render" | "className" | "style"> & { className?: string; style?: CSSProperties }) {
  const drawer = useContext(OverlayContext);
  if (!drawer) return <DialogUI.DialogContent showCloseButton={showCloseButton} className={cn("workspace-overlay flex max-h-[90dvh] flex-col overflow-hidden", className)} {...props}>{children}</DialogUI.DialogContent>;
  return <DrawerUI.DrawerContent className={cn("workspace-overlay", className)} {...props}>
    {children}
    {showCloseButton && <DrawerUI.DrawerFooter><DrawerUI.DrawerClose render={<Button variant="outline" />}>Tutup</DrawerUI.DrawerClose></DrawerUI.DrawerFooter>}
  </DrawerUI.DrawerContent>;
}

export function ResponsiveDialogHeader(props: ComponentProps<typeof DialogUI.DialogHeader>) {
  return useContext(OverlayContext) ? <DrawerUI.DrawerHeader {...props} /> : <DialogUI.DialogHeader {...props} />;
}
export function ResponsiveDialogTitle(props: ComponentProps<typeof DialogUI.DialogTitle>) {
  return useContext(OverlayContext) ? <DrawerUI.DrawerTitle {...props} /> : <DialogUI.DialogTitle {...props} />;
}
export function ResponsiveDialogDescription(props: ComponentProps<typeof DialogUI.DialogDescription>) {
  return useContext(OverlayContext) ? <DrawerUI.DrawerDescription {...props} /> : <DialogUI.DialogDescription {...props} />;
}
export function ResponsiveDialogFooter(props: ComponentProps<typeof DialogUI.DialogFooter>) {
  return useContext(OverlayContext) ? <DrawerUI.DrawerFooter {...props} /> : <DialogUI.DialogFooter {...props} />;
}
