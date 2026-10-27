import type { ReactNode } from "react";
import { PanelHeading } from "@evetry/ui/components/workspace-panel";
import { useStudio } from "../studio-context";
import { TextPanel } from "./TextPanel";
import { ShapesPanel } from "./ShapesPanel";
import { LayersPanel } from "./LayersPanel";
import { AssetsPanel } from "./AssetsPanel";
import { ExportPanel } from "./ExportPanel";
import { TemplatesPanel } from "./TemplatesPanel";
import { SourcePanel } from "./SourcePanel";
import { ContentPanel } from "./ContentPanel";

export function StudioSidebarPanel({
  projectsPanel,
}: {
  projectsPanel?: ReactNode;
}) {
  const { sidebarMode } = useStudio();

  return (
    <div className="forma-sidebar w-full shrink-0 lg:w-[22rem]">
      {sidebarMode === "projects" && (
        <section className="flex min-h-0 flex-col gap-4 overflow-y-auto border-r border-border bg-card p-4">
          <PanelHeading>Proyek Forma</PanelHeading>
          {projectsPanel}
        </section>
      )}
      {sidebarMode === "text" && <TextPanel />}
      {sidebarMode === "shapes" && <ShapesPanel />}
      {sidebarMode === "layers" && <LayersPanel />}
      {sidebarMode === "assets" && <AssetsPanel />}
      {sidebarMode === "export" && <ExportPanel />}
      {sidebarMode === "templates" && <TemplatesPanel />}
      {sidebarMode === "content" && <SourcePanel />}
      {sidebarMode === "design" && <ContentPanel />}
    </div>
  );
}
