import {
  FolderOpenIcon,
  ImageIcon,
  Layers3Icon,
  LayoutTemplateIcon,
  PackageIcon,
  SlidersHorizontalIcon,
  SquareIcon,
  TypeIcon,
} from "lucide-react";
import { WorkspaceDock } from "@evetry/ui/components/workspace-dock";
import { useStudio } from "../studio-context";
import type { StudioSidebarMode } from "../studio-types";

const NAV_ITEMS: Array<{
  id: StudioSidebarMode;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "templates", label: "Desain", icon: LayoutTemplateIcon },
  { id: "design", label: "Konten", icon: SlidersHorizontalIcon },
  { id: "assets", label: "Aset", icon: ImageIcon },
  { id: "text", label: "Teks", icon: TypeIcon },
  { id: "shapes", label: "Bentuk", icon: SquareIcon },
  { id: "layers", label: "Lapisan", icon: Layers3Icon },
  { id: "content", label: "Produk", icon: PackageIcon },
  { id: "projects", label: "Proyek", icon: FolderOpenIcon },
];

export function StudioSidebarNav() {
  const { sidebarMode, setSidebarMode } = useStudio();

  return (
    <WorkspaceDock
      label="Alat studio"
      className="forma-dock"
      items={NAV_ITEMS}
      value={sidebarMode}
      onValueChange={(value) => setSidebarMode(value as StudioSidebarMode)}
    />
  );
}
