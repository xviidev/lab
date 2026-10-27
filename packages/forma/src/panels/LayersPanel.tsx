import { Empty, EmptyHeader, EmptyDescription } from "@evetry/ui/components/ui/empty";
import { PanelHeading } from "@evetry/ui/components/workspace-panel";
import {
  CircleIcon,
  EyeIcon,
  EyeOffIcon,
  GripVerticalIcon,
  ImageIcon,
  LockIcon,
  SquareIcon,
  Trash2Icon,
  TypeIcon,
  UnlockIcon,
} from "lucide-react";
import { Button } from "@evetry/ui/components/ui/button";
import { cn } from "@evetry/ui/lib/utils";
import { BANNER_TEMPLATES } from "../templates/banner-templates";
import { useStudio } from "../studio-context";

const templateLayerNames: Record<string, string> = {
  background: "Latar",
  photo: "Foto utama",
  logo: "Logo Evetry",
  title: "Judul",
};

export function LayersPanel() {
  const {
    activePage,
    designLayers,
    selectedObjectId,
    draggedLayerId,
    setDraggedLayerId,
    setDesignLayers,
    selectCanvasObject,
    moveDesignLayerTo,
    deleteDesignLayer,
    setPageDraft,
  } = useStudio();

  return (
    <aside
      aria-label="Lapisan konten"
      className="flex h-72 min-w-0 flex-col overflow-hidden border-r border-border bg-card lg:h-full"
    >
      <div className="shrink-0 border-b border-border p-4 sm:p-5">
        <PanelHeading>Lapisan</PanelHeading>
        <p className="mt-1 text-xs text-muted-foreground">
          Susun elemen dari depan ke belakang.
        </p>
      </div>
      <div className="min-h-0 flex-1 flex flex-col overflow-y-auto p-3 [scrollbar-gutter:stable]">
        <section
          aria-label="Lapisan template"
          className="order-2 mt-4 flex flex-col gap-1"
        >
          {(
            BANNER_TEMPLATES.find(
              (template) => template.id === activePage.templateId,
            )?.layers ?? []
          ).map((layerId) => {
            const visible = !activePage.hiddenLayers?.includes(layerId);
            return (
              <div
                key={layerId}
                className="flex min-h-11 items-center gap-1 rounded-lg border border-transparent px-1.5 hover:bg-muted/50"
              >
                <span className="min-w-0 flex-1 truncate px-1.5 text-xs">
                  {templateLayerNames[layerId] ?? layerId}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`${visible ? "Sembunyikan" : "Tampilkan"} ${templateLayerNames[layerId] ?? layerId}`}
                  onClick={() => {
                    const hidden = new Set(activePage.hiddenLayers ?? []);
                    if (visible) hidden.add(layerId);
                    else hidden.delete(layerId);
                    setPageDraft({ hiddenLayers: [...hidden] });
                  }}
                >
                  {visible ? <EyeIcon /> : <EyeOffIcon />}
                </Button>
              </div>
            );
          })}
        </section>
        <section
          aria-label="Daftar lapisan"
          className="order-1 flex flex-col flex flex-col gap-1"
        >
          {designLayers.length ? (
            [...designLayers].reverse().map((layer) => {
              const object = layer.objects[0];
              const ObjectIcon =
                object.type === "text"
                  ? TypeIcon
                  : object.type === "image"
                    ? ImageIcon
                    : object.type === "ellipse"
                      ? CircleIcon
                      : SquareIcon;
              return (
                <div
                  key={layer.id}
                  draggable
                  onDragStart={(event) => {
                    setDraggedLayerId(layer.id);
                    event.dataTransfer.effectAllowed = "move";
                    event.dataTransfer.setData("text/plain", layer.id);
                  }}
                  onDragOver={(event) => {
                    if (draggedLayerId) event.preventDefault();
                  }}
                  onDrop={(event) => {
                    event.preventDefault();
                    const sourceId =
                      event.dataTransfer.getData("text/plain") ||
                      draggedLayerId;
                    if (sourceId) moveDesignLayerTo(sourceId, layer.id);
                    setDraggedLayerId(null);
                  }}
                  onDragEnd={() => setDraggedLayerId(null)}
                  className={cn(
                    "flex min-h-11 cursor-grab items-center gap-1 rounded-lg border px-1.5 active:cursor-grabbing",
                    draggedLayerId === layer.id && "opacity-50",
                    selectedObjectId === object.id
                      ? "border-primary bg-muted/60"
                      : "border-transparent hover:bg-muted/50",
                  )}
                >
                  <GripVerticalIcon className="size-3.5 shrink-0 text-muted-foreground/70" />
                  <Button
                    variant="ghost"
                    type="button"
                    aria-pressed={selectedObjectId === object.id}
                    onClick={() => selectCanvasObject(object.id)}
                    className="h-auto min-w-0 flex-1 justify-start gap-2 px-1.5 py-2 text-left"
                  >
                    <ObjectIcon className="size-4 shrink-0 text-muted-foreground" />
                    <span className="truncate text-xs">{object.name}</span>
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`${layer.visible ? "Sembunyikan" : "Tampilkan"} ${object.name}`}
                    onClick={() =>
                      setDesignLayers(
                        designLayers.map((item) =>
                          item.id === layer.id
                            ? { ...item, visible: !item.visible }
                            : item,
                        ),
                      )
                    }
                  >
                    {layer.visible ? <EyeIcon /> : <EyeOffIcon />}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`${layer.locked ? "Buka kunci" : "Kunci"} ${object.name}`}
                    onClick={() =>
                      setDesignLayers(
                        designLayers.map((item) =>
                          item.id === layer.id
                            ? { ...item, locked: !item.locked }
                            : item,
                        ),
                      )
                    }
                  >
                    {layer.locked ? <LockIcon /> : <UnlockIcon />}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Hapus ${object.name}`}
                    title={`Hapus ${object.name}`}
                    onClick={() => deleteDesignLayer(layer.id)}
                  >
                    <Trash2Icon />
                  </Button>
                </div>
              );
            })
          ) : (
            <Empty><EmptyHeader><EmptyDescription>
              Belum ada elemen tambahan di halaman ini.
            </EmptyDescription></EmptyHeader></Empty>
          )}
        </section>
      </div>
    </aside>
  );
}
