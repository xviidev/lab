import { useRef, type ComponentProps, type ReactNode } from "react";
import { ResponsiveDialog, ResponsiveDialogContent, ResponsiveDialogHeader, ResponsiveDialogTitle, ResponsiveDialogDescription, ResponsiveDialogFooter } from "./responsive-dialog";

/** Layout only; focus, dismissal and swipe behavior belong to shadcn. */
export function WorkspaceOverlay({ open, onOpenChange, title, description, toolbar, children, footer, className, mode, mediaQuery, showCloseButton = true }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  toolbar?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
  mode?: ComponentProps<typeof ResponsiveDialog>["mode"];
  mediaQuery?: string;
  showCloseButton?: boolean;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  return <ResponsiveDialog open={open} onOpenChange={onOpenChange} mode={mode} mediaQuery={mediaQuery}>
    <ResponsiveDialogContent className={className} initialFocus={heading} showCloseButton={showCloseButton}>
      <ResponsiveDialogHeader>
        <ResponsiveDialogTitle ref={heading} tabIndex={-1}>{title}</ResponsiveDialogTitle>
        {description && <ResponsiveDialogDescription>{description}</ResponsiveDialogDescription>}
      </ResponsiveDialogHeader>
      {toolbar && <div className="workspace-overlay-toolbar">{toolbar}</div>}
      <div className="workspace-overlay-body">{children}</div>
      {footer && <ResponsiveDialogFooter>{footer}</ResponsiveDialogFooter>}
    </ResponsiveDialogContent>
  </ResponsiveDialog>;
}
