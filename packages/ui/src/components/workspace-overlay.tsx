import {
  createContext,
  useContext,
  useRef,
  type ComponentProps,
  type ReactNode,
} from "react";
import { ArrowLeft } from "lucide-react";
import { Button } from "./ui/button";
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
} from "./responsive-dialog";

/** Layout only; focus, dismissal and swipe behavior belong to shadcn. */
const OverlayTitle = createContext<string | null>(null);

export function WorkspaceOverlay({
  open,
  onOpenChange,
  title,
  description,
  toolbar,
  children,
  footer,
  className,
  mode,
  mediaQuery,
  showCloseButton = true,
  backToParent = false,
}: {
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
  backToParent?: boolean;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const parentTitle = useContext(OverlayTitle);
  const showBack = backToParent && Boolean(parentTitle);
  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      mode={mode}
      mediaQuery={mediaQuery}
    >
      <ResponsiveDialogContent
        className={className}
        initialFocus={heading}
        showCloseButton={showCloseButton && !showBack}
      >
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle ref={heading} tabIndex={-1}>
            {title}
          </ResponsiveDialogTitle>
          {description && (
            <ResponsiveDialogDescription>
              {description}
            </ResponsiveDialogDescription>
          )}
        </ResponsiveDialogHeader>
        {showBack && (
          <div className="workspace-overlay-toolbar">
            <Button
              variant="outline"
              className="h-auto min-h-11 whitespace-normal text-left"
              onClick={() => onOpenChange(false)}
            >
              <ArrowLeft data-icon="inline-start" />
              Kembali ke {parentTitle}
            </Button>
          </div>
        )}
        {toolbar && <div className="workspace-overlay-toolbar">{toolbar}</div>}
        <OverlayTitle.Provider value={title}>
          <div className="workspace-overlay-body">{children}</div>
        </OverlayTitle.Provider>
        {footer && <ResponsiveDialogFooter>{footer}</ResponsiveDialogFooter>}
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
