import { Upload, Plus, AlignLeft, AlignCenter, AlignRight } from "lucide-react";
import { NumberField } from "./NumberField";
import { defaultImageElement, placeElement, defaultText } from "../engine/element-placement";
import { TransitionsPanel } from "./TransitionsPanel";
import { useShallow } from "zustand/react/shallow";
import { lazy, Suspense, useId, useRef, useState, type ReactNode } from "react";
import { Button } from "@evetry/ui/components/ui/button";
import { Input } from "@evetry/ui/components/ui/input";
import { Textarea } from "@evetry/ui/components/ui/textarea";
import { Field, FieldGroup, FieldLabel } from "@evetry/ui/components/ui/field";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@evetry/ui/components/ui/toggle-group";
import { Checkbox } from "@evetry/ui/components/ui/checkbox";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@evetry/ui/components/ui/collapsible";
import { ColorPicker } from "@evetry/ui/components/color-picker";
import { SearchField } from "@evetry/ui/components/search-field";
import { MediaLibrary } from "./MediaLibrary";
import {
  defaultReelTransform,
  REEL_ASPECT_PRESETS,
  trackEnd,
  type ReelClip,
  type ReelTrack,
} from "@evetry/core/reel-document";
import { saveReelAsset } from "@evetry/core/reel-storage";
import { inspectMedia } from "../engine/media-pool";
import { useReel } from "../store/use-reel";
import type { usePreviewProxies } from "./use-preview-proxies";
const ElementsPanel = lazy(() => import("./ElementsPanel").then(module => ({ default: module.ElementsPanel })));

function TrackFields({ track }: { track: ReelTrack }) {
  const id = useId();
  const update = useReel((state) => state.updateTrack);
  return (
    <FieldGroup className="gap-3">
      {track.kind !== "audio" && (
        <Field orientation="horizontal">
          <Checkbox
            id={`${id}-hidden`}
            checked={track.hidden}
            onCheckedChange={(checked) => update(track.id, { hidden: checked })}
          />
          <FieldLabel htmlFor={`${id}-hidden`}>
            Sembunyikan track {track.name}
          </FieldLabel>
        </Field>
      )}
      {(track.kind === "video" || track.kind === "audio") && (
        <Field orientation="horizontal">
          <Checkbox
            id={`${id}-muted`}
            checked={track.muted}
            onCheckedChange={(checked) => update(track.id, { muted: checked })}
          />
          <FieldLabel htmlFor={`${id}-muted`}>
            Bisukan track {track.name}
          </FieldLabel>
        </Field>
      )}
    </FieldGroup>
  );
}

export function Tools({ section, proxies, documentActions }: { section: string; proxies: ReturnType<typeof usePreviewProxies>; documentActions?: ReactNode }) {
  const state = useReel(
    useShallow((s) => ({
      project: s.project,
      selectedClipId: s.selectedClipId,
      updateClip: s.updateClip,
      commit: s.commit,
      addClip: s.addClip,
      setSelectedClip: s.setSelectedClip,
    })),
  );
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const { project } = state;
  if (!project) return null;
  const track = project.tracks.find((t) =>
    t.clips.some((c) => c.id === state.selectedClipId),
  );
  const selected = track?.clips.find((c) => c.id === state.selectedClipId);
  const selectedAsset = project.assets.find(asset => asset.id === selected?.assetId);
  const timedSource = selectedAsset && selectedAsset.kind !== "image";
  const library = project.assets.filter(
    (a) =>
      (section !== "audio" || a.kind === "audio") &&
      a.name
        .toLocaleLowerCase("id-ID")
        .includes(query.toLocaleLowerCase("id-ID")),
  );
  function update(patch: Partial<ReelClip>) {
    if (track && selected) state.updateClip(track.id, selected.id, patch);
  }
  async function importFile(file: File) {
    if (!project) return;
    const projectId = project.id;
    setBusy(true);
    setError("");
    try {
      const info = await inspectMedia(file);
      const asset = {
        id: crypto.randomUUID(),
        name: file.name.slice(0, 300),
        ...info,
      };
      await saveReelAsset(projectId, asset.id, file);
      const current = useReel.getState().project;
      if (!current || current.id !== projectId) return;
      const target = current.tracks.find((t) => t.kind === info.kind);
      if (!target) throw new Error("Track media tidak tersedia.");
      const clip: ReelClip = {
        id: crypto.randomUUID(),
        assetId: asset.id,
        start: trackEnd(target),
        duration: info.duration,
        in: 0,
        volume: 1,
        transform: { ...defaultReelTransform },
      };
      state.commit({
        ...current,
        assets: [...current.assets, asset],
        tracks: current.tracks.map((t) =>
          t.id === target.id ? { ...t, clips: [...t.clips, clip] } : t,
        ),
      });
      state.setSelectedClip(clip.id);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Impor gagal. Periksa ruang penyimpanan perangkat.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="min-w-0">
      <FieldGroup>
        {section === "element" && <Suspense fallback={<p role="status" className="text-sm text-muted-foreground">Membuka elemen…</p>}><ElementsPanel selected={selected} trackId={track?.id} /></Suspense>}
        {section === "transition" && <TransitionsPanel clip={selected} track={track} />}
        {section === "document" && (
          <>
            <Field>
              <FieldLabel id={`${id}-ratio`}>Rasio dokumen</FieldLabel>
              <ToggleGroup
                variant="outline"
                aria-labelledby={`${id}-ratio`}
                value={REEL_ASPECT_PRESETS.filter(
                  (p) =>
                    p.width === project.width && p.height === project.height,
                ).map((p) => p.id)}
                onValueChange={(values) => {
                  const preset = REEL_ASPECT_PRESETS.find(
                    (p) => p.id === values[0],
                  );
                  if (preset)
                    state.commit({
                      ...project,
                      width: preset.width,
                      height: preset.height,
                    });
                }}
              >
                {REEL_ASPECT_PRESETS.map((p) => (
                  <ToggleGroupItem key={p.id} value={p.id} aria-label={p.label}>
                    <span className="flex items-center gap-1">
                      <span
                        aria-hidden="true"
                        className="inline-block border border-current"
                        style={{ width: (12 * p.width) / p.height, height: 12 }}
                      />
                      {p.label}
                    </span>
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </Field>
            <Field>
              <FieldLabel id={`${id}-fps`}>Frame per detik</FieldLabel>
              <ToggleGroup
                variant="outline"
                aria-labelledby={`${id}-fps`}
                value={[String(project.fps)]}
                onValueChange={(values) => {
                  const fps = Number(values[0]);
                  if (fps === 24 || fps === 30 || fps === 60)
                    state.commit({ ...project, fps });
                }}
              >
                {[24, 30, 60].map((fps) => (
                  <ToggleGroupItem key={fps} value={String(fps)}>
                    {fps} fps
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </Field>
            {documentActions}
            <Collapsible>
              <CollapsibleTrigger>Shortcut keyboard</CollapsibleTrigger>
              <CollapsibleContent>
                <p className="py-2 text-sm text-muted-foreground">
                  Spasi: putar/jeda. Panah: satu frame; Shift: sepuluh frame. S:
                  pisah klip. Delete: hapus klip. Ctrl/⌘ Z: urungkan; Shift Z:
                  ulangi.
                </p>
              </CollapsibleContent>
            </Collapsible>
          </>
        )}
        {(section === "media" || section === "audio") && (
          <>
            <input
              ref={input}
              type="file"
              accept={section === "audio" ? "audio/*" : "video/*,audio/*"}
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) void importFile(file);
              }}
            />
            <Button disabled={busy} onClick={() => input.current?.click()}>
              <Upload data-icon="inline-start" />
              {busy
                ? "Mengimpor…"
                : section === "audio"
                  ? "Impor audio"
                  : "Impor media"}
            </Button>
            <SearchField
              label="Cari media"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <MediaLibrary projectId={project.id} assets={library} disabled={busy} query={query} onAdd={asset => {
                    if (asset.kind === "image") {
                      const icon = asset.name.startsWith("Ikon ");
                      const element = defaultImageElement(project, asset.width ?? 300, asset.height ?? 300, icon);
                      useReel.getState().addElement({ id: crypto.randomUUID(), assetId: asset.id, name: asset.name,
                        start: useReel.getState().playhead, duration: 5, in: 0, volume: 1,
                        transform: placeElement(project, element, icon ? "icon" : "image"), element });
                      return;
                    }
                    const target = project.tracks.find(
                      (t) => t.kind === asset.kind,
                    );
                    if (target)
                      state.addClip(target.id, {
                        id: crypto.randomUUID(),
                        assetId: asset.id,
                        start: trackEnd(target),
                        duration: asset.duration,
                        in: 0,
                        volume: 1,
                        transform: { ...defaultReelTransform },
                      });
            }} />
            {section === "media" && proxies.assets.length > 0 && (
              <Collapsible>
                <CollapsibleTrigger>Cache preview ringan</CollapsibleTrigger>
                <CollapsibleContent className="flex flex-col gap-3 py-2">
                  {proxies.assets.map((asset, index) => (
                    <div key={asset.id} className="flex min-w-0 flex-col gap-1">
                      <p id={`${id}-proxy-${index}`} className="truncate text-xs" title={asset.name}>{asset.name}</p>
                      <div className="flex flex-wrap gap-2">
                        <Button size="sm" variant="outline" disabled={proxies.busy} aria-describedby={`${id}-proxy-${index}`}
                          onClick={() => void proxies.clear(asset.id, true)}>Buat ulang</Button>
                        <Button size="sm" variant="ghost" disabled={proxies.busy || proxies.states[asset.id]?.phase !== "ready"} aria-describedby={`${id}-proxy-${index}`}
                          onClick={() => void proxies.clear(asset.id)}>Hapus cache</Button>
                      </div>
                    </div>
                  ))}
                  {proxies.cacheError && <p role="alert" className="text-sm text-destructive">{proxies.cacheError}</p>}
                </CollapsibleContent>
              </Collapsible>
            )}
          </>
        )}
        {section === "text" && (
          <Button
            onClick={() => {
              const target = project.tracks.find((t) => t.kind === "text");
              if (!target) return;
              const clip: ReelClip = {
                id: crypto.randomUUID(),
                assetId: null,
                start: useReel.getState().playhead,
                duration: 3,
                in: 0,
                volume: 1,
                ...defaultText(project),
              };
              state.addClip(target.id, clip);
              state.setSelectedClip(clip.id);
            }}
          >
            Tambah teks
            <Plus data-icon="inline-end" />
          </Button>
        )}
        {selected && (section !== "element" || !!selected.element) && section !== "media" && section !== "document" && section !== "transition" && (
          <FieldGroup key={selected.id}>
            <FieldGroup className="grid grid-cols-2 gap-3" key={selected.id}>
              {track?.kind !== "video" && <NumberField
                label="Mulai (detik)"
                value={selected.start}
                min={0}
                step={1 / project.fps}
                onChange={(start) => update({ start })}
              />}
              <NumberField
                label="Durasi (detik)"
                value={selected.duration}
                max={
                  timedSource && project.assets.find((a) => a.id === selected.assetId)
                    ?.duration !== undefined
                    ? Math.max(
                        1 / project.fps,
                        project.assets.find((a) => a.id === selected.assetId)!
                          .duration - selected.in,
                      )
                    : undefined
                }
                min={1 / project.fps}
                step={1 / project.fps}
                onChange={(duration) => update({ duration })}
              />
              {timedSource && (
                <NumberField
                  label="Awal sumber (detik)"
                  value={selected.in}
                  max={Math.max(
                    0,
                    (project.assets.find((a) => a.id === selected.assetId)
                      ?.duration ?? Infinity) -
                      1 / project.fps,
                  )}
                  min={0}
                  step={1 / project.fps}
                  onChange={(value) => update({ in: value })}
                />
              )}
              {timedSource && (
                <NumberField
                  label="Volume (%)"
                  value={selected.volume * 100}
                  min={0}
                  max={100}
                  onChange={(value) => update({ volume: value / 100 })}
                />
              )}
            </FieldGroup>
            {selected.text && section === "text" && (
              <>
                <Field>
                  <FieldLabel htmlFor={`${id}-text`}>Isi teks</FieldLabel>
                  <Textarea
                    id={`${id}-text`}
                    value={selected.text.value}
                    maxLength={2000}
                    onChange={(e) =>
                      update({
                        text: { ...selected.text!, value: e.target.value },
                      })
                    }
                  />
                </Field>
                <NumberField
                  label="Ukuran teks (px)"
                  value={selected.text.fontSize}
                  min={1}
                  max={2000}
                  onChange={(fontSize) =>
                    update({ text: { ...selected.text!, fontSize } })
                  }
                />
                <Field>
                  <FieldLabel htmlFor={`${id}-color`}>Warna teks</FieldLabel>
                  <ColorPicker
                    id={`${id}-color`}
                    label="Warna teks"
                    value={selected.text.color}
                    onChange={(color) =>
                      update({ text: { ...selected.text!, color } })
                    }
                  />
                </Field>
                <Field><FieldLabel id={`${id}-font`}>Font teks</FieldLabel>
                  <ToggleGroup variant="outline" aria-labelledby={`${id}-font`} value={[selected.text.fontFamily ?? "Figtree"]}
                    onValueChange={values => { const fontFamily = values[0]; if (fontFamily === "Figtree" || fontFamily === "Outfit") update({ text: { ...selected.text!, fontFamily } }); }}>
                    <ToggleGroupItem value="Figtree">Figtree</ToggleGroupItem><ToggleGroupItem value="Outfit">Outfit</ToggleGroupItem>
                  </ToggleGroup></Field>
                <Field><FieldLabel id={`${id}-weight`}>Ketebalan teks</FieldLabel>
                  <ToggleGroup variant="outline" aria-labelledby={`${id}-weight`} value={[String(selected.text.fontWeight ?? 400)]}
                    onValueChange={values => { const fontWeight = Number(values[0]); if (fontWeight === 400 || fontWeight === 600 || fontWeight === 700) update({ text: { ...selected.text!, fontWeight } }); }}>
                    <ToggleGroupItem value="400">Biasa</ToggleGroupItem><ToggleGroupItem value="600">Sedang</ToggleGroupItem><ToggleGroupItem value="700">Tebal</ToggleGroupItem>
                  </ToggleGroup></Field>
                <Field>
                  <FieldLabel id={`${id}-align`}>Perataan teks</FieldLabel>
                  <ToggleGroup
                    variant="outline"
                    aria-labelledby={`${id}-align`}
                    value={[selected.text.align]}
                    onValueChange={(values) => {
                      const align = values[0];
                      if (
                        align === "left" ||
                        align === "center" ||
                        align === "right"
                      )
                        update({ text: { ...selected.text!, align } });
                    }}
                  >
                    {(
                      [
                        ["left", "Rata kiri"],
                        ["center", "Rata tengah"],
                        ["right", "Rata kanan"],
                      ] as const
                    ).map(([value, label]) => (
                      <ToggleGroupItem key={value} value={value}>
                        {value === "left" ? <AlignLeft data-icon="inline-start" /> : value === "right" ? <AlignRight data-icon="inline-start" /> : <AlignCenter data-icon="inline-start" />}
                        {label}
                      </ToggleGroupItem>
                    ))}
                  </ToggleGroup>
                </Field>
              </>
            )}
            {(section === "clip" || section === "text" || section === "element") && (
              <Collapsible defaultOpen>
                <CollapsibleTrigger>Transformasi</CollapsibleTrigger>
                <CollapsibleContent>
                  <FieldGroup className="grid grid-cols-2 gap-3 pt-3">
                    <NumberField
                      label="Posisi X (px)"
                      value={selected.transform.x}
                      onChange={(x) =>
                        update({ transform: { ...selected.transform, x } })
                      }
                    />
                    <NumberField
                      label="Posisi Y (px)"
                      value={selected.transform.y}
                      onChange={(y) =>
                        update({ transform: { ...selected.transform, y } })
                      }
                    />
                    <NumberField
                      label="Skala (%)"
                      value={selected.transform.scale * 100}
                      min={1}
                      max={10000}
                      onChange={(scale) =>
                        update({
                          transform: {
                            ...selected.transform,
                            scale: scale / 100,
                          },
                        })
                      }
                    />
                    <NumberField
                      label="Rotasi (°)"
                      value={selected.transform.rotation}
                      min={-360}
                      max={360}
                      onChange={(rotation) =>
                        update({
                          transform: { ...selected.transform, rotation },
                        })
                      }
                    />
                    <NumberField
                      label="Opasitas (%)"
                      value={selected.transform.opacity * 100}
                      min={0}
                      max={100}
                      onChange={(opacity) =>
                        update({
                          transform: {
                            ...selected.transform,
                            opacity: opacity / 100,
                          },
                        })
                      }
                    />
                  </FieldGroup>
                </CollapsibleContent>
              </Collapsible>
            )}
            {track && section !== "audio" && <TrackFields track={track} />}
          </FieldGroup>
        )}
        {!selected && (section === "clip" || section === "text") && (
          <p className="text-sm text-muted-foreground">
            Pilih klip di timeline.
          </p>
        )}
        {section === "audio" &&
          project.tracks
            .filter((t) => t.kind === "video" || t.kind === "audio")
            .map((t) => <TrackFields key={t.id} track={t} />)}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </FieldGroup>
    </div>
  );
}
