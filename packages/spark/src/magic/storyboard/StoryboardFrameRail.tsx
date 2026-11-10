import { useEffect, useRef } from "react";
import { storyboardFrameSeconds, type StoryboardFrame } from "@evetry/core/storyboard";
import { Badge } from "@evetry/ui/components/ui/badge";
import { Button } from "@evetry/ui/components/ui/button";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@evetry/ui/components/ui/toggle-group";
import { ArrowRightLeft, Check, Clock, Film, Image, Plus, Video } from "lucide-react";
import { getMotionPreset } from "./motion-presets";

export function StoryboardFrameRail({
  frames,
  value,
  onChange,
  onAdd,
  previewImages,
  copiedFrameIds,
}: {
  frames: StoryboardFrame[];
  value: string;
  onChange: (id: string) => void;
  onAdd?: () => void;
  previewImages?: readonly (string | undefined)[];
  copiedFrameIds?: ReadonlySet<string>;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const order = frames.map((frame) => frame.id).join(":");
  const previousOrder = useRef(order);
  const reveal = (selected: HTMLButtonElement | null | undefined) => {
    const container = viewport.current;
    if (!container || !selected) return;
    const bounds = container.getBoundingClientRect();
    const item = selected.getBoundingClientRect();
    if (item.left < bounds.left)
      container.scrollBy({ left: item.left - bounds.left - 4 });
    else if (item.right > bounds.right)
      container.scrollBy({ left: item.right - bounds.right + 4 });
  };
  useEffect(() => {
    const selected = viewport.current?.querySelector<HTMLButtonElement>(
      '[aria-pressed="true"]',
    );
    if (
      previousOrder.current !== order &&
      document.activeElement === addButton.current
    )
      selected?.focus({ preventScroll: true });
    previousOrder.current = order;
    reveal(selected);
  }, [value, order]);
  return (
    <div className="flex min-w-0 flex-col gap-3">
      {!previewImages && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">Urutan frame</span>
            <Badge variant="secondary">{frames.length} frame</Badge>
          </div>
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <Clock aria-hidden="true" className="size-3.5" />
            {frames.reduce((total, frame) => total + storyboardFrameSeconds(frame), 0)} detik
          </span>
        </div>
      )}
      <div
        ref={viewport}
        className="spark-frame-track"
        role="region"
        aria-label={previewImages ? "Rel frame hasil" : "Rel frame storyboard"}
      >
        <div className="flex w-max items-stretch gap-3">
          <ToggleGroup
            variant="selection"
            multiple={false}
            value={[value]}
            onValueChange={(next) => {
              if (next[0]) onChange(next[0]);
            }}
            aria-label="Pilih frame"
            className="items-stretch"
          >
            {frames.map((frame, index) => {
              const allCopied = copiedFrameIds?.has(frame.id) ?? false;
              const seconds = storyboardFrameSeconds(frame);
              if (previewImages)
                return (
                  <ToggleGroupItem
                    key={frame.id}
                    value={frame.id}
                    aria-label={`Frame ${index + 1}: ${frame.title || "Tanpa judul"}, ${seconds} detik${allCopied ? ", semua prompt tersalin" : ""}`}
                    onFocus={(event) => reveal(event.currentTarget)}
                    className="h-auto w-32 flex-col items-stretch justify-start gap-1 p-1.5 text-left"
                  >
                    <span className="grid h-14 place-items-center overflow-hidden rounded-md bg-muted">
                      {previewImages[index] ? (
                        <img
                          src={previewImages[index]}
                          alt=""
                          className="size-full object-contain"
                        />
                      ) : (
                        <Film
                          aria-hidden="true"
                          className="size-5 text-muted-foreground"
                        />
                      )}
                    </span>
                    <span className="truncate font-medium leading-tight">
                      {frame.title || "Tanpa judul"}
                    </span>
                    <span className="flex items-center justify-between text-xs tabular-nums text-muted-foreground">
                      <Badge
                        variant={frame.id === value ? "default" : "outline"}
                      >
                        {String(index + 1).padStart(2, "0")}
                      </Badge>
                      <span className="flex items-center gap-1">
                        {seconds} dtk
                        {allCopied && (
                          <Check
                            aria-hidden="true"
                            className="size-4 text-primary"
                          />
                        )}
                      </span>
                    </span>
                  </ToggleGroupItem>
                );
              const image =
                frame.startSource !== "primary"
                  ? frame.startImageUrl
                  : undefined;
              const motion = getMotionPreset(frame.motionPreset);
              const selected = frame.id === value;
              return (
                <ToggleGroupItem
                  key={frame.id}
                  value={frame.id}
                  aria-label={`Frame ${index + 1}: ${frame.title || "Tanpa judul"}, ${seconds} detik`}
                  onFocus={(event) => reveal(event.currentTarget)}
                  className="spark-frame-tile h-auto min-h-36 w-48 flex-col items-stretch justify-between gap-3 p-3 whitespace-normal"
                >
                  <span className="flex items-center justify-between gap-2">
                    <Badge variant={selected ? "default" : "outline"}>
                      {String(index + 1).padStart(2, "0")}
                    </Badge>
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock aria-hidden="true" />
                      {seconds} dtk
                    </span>
                  </span>
                  <span className="flex items-start gap-2 text-left">
                    <span className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="truncate font-semibold">
                        {frame.title || `Frame ${index + 1}`}
                      </span>
                      <span className="spark-frame-brief line-clamp-2 min-h-8 text-xs font-normal text-muted-foreground">
                        {frame.visual.trim() ||
                          frame.motion.trim() ||
                          "Arahan belum diisi."}
                      </span>
                    </span>
                    {image && (
                      <img
                        src={image}
                        alt=""
                        className="size-12 shrink-0 object-contain"
                      />
                    )}
                  </span>
                  <span className="flex flex-wrap gap-1">
                    <Badge variant={selected ? "secondary" : "outline"}>
                      {frame.keyframeMode === "image_only" ? (
                        <Image data-icon="inline-start" />
                      ) : motion ? (
                        <Video data-icon="inline-start" />
                      ) : (
                        <Film data-icon="inline-start" />
                      )}
                      {frame.keyframeMode === "image_only" ? "Gambar diam" : motion?.label ?? "Manual"}
                    </Badge>
                    {frame.keyframeMode === "start_end" && (
                      <Badge variant="outline">
                        <ArrowRightLeft data-icon="inline-start" />
                        Awal/akhir
                      </Badge>
                    )}
                  </span>
                </ToggleGroupItem>
              );
            })}
          </ToggleGroup>
          {onAdd && (
            <Button
              ref={addButton}
              variant="outline"
              disabled={frames.length >= 12}
              onClick={onAdd}
              className="h-auto w-28 shrink-0 flex-col gap-2 border-dashed"
            >
              <Plus data-icon="inline-start" />
              Tambah frame
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
