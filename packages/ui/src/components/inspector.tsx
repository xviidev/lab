import { useState, type ReactNode } from "react";
import { SlidersHorizontal } from "lucide-react";
import { Button } from "./ui/button";
import { WorkspaceOverlay } from "./workspace-overlay";
import { useMediaQuery } from "../hooks/use-media-query";
import { Separator } from "./ui/separator";

export function Inspector({
  children,
  title = "Pengaturan",
}: {
  children: ReactNode;
  title?: string;
}) {
  const mobile = useMediaQuery("(max-width: 760px)");
  const [open, setOpen] = useState(false);
  if (!mobile)
    return (
      <aside className="inspector">
        <div className="inspector-title">
          <SlidersHorizontal size={16} />
          <h2>{title}</h2>
        </div>
        <Separator />
        {children}
      </aside>
    );
  return (
    <>
      <Button className="mobile-settings" size="lg" onClick={() => setOpen(true)}>
        <SlidersHorizontal data-icon="inline-start" />
        {title}
      </Button>
      <WorkspaceOverlay open={open} onOpenChange={setOpen} title={title} mode="drawer">{children}</WorkspaceOverlay>
    </>
  );
}
