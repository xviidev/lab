import { Upload, Plus, AlignLeft, AlignCenter, AlignRight, RotateCcw, ArrowUp, ArrowDown } from "lucide-react";
import { NumberField } from "@evetry/ui/components/number-field";
import { AiTextSuggestion } from "@evetry/ui/components/ai-text-suggestion";
import { defaultImageElement, placeElement, defaultText, resetOverlayPosition } from "../engine/element-placement";
import { TransitionsPanel } from "./TransitionsPanel";
import { useShallow } from "zustand/react/shallow";
import { lazy, Suspense, useId, useRef, useState, type ReactNode } from "react";
import { Button } from "@evetry/ui/components/ui/button";
import { Input } from "@evetry/ui/components/ui/input";
import { Textarea } from "@evetry/ui/components/ui/textarea";
import { Field, FieldContent, FieldDescription, FieldGroup, FieldLabel } from "@evetry/ui/components/ui/field";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@evetry/ui/components/ui/tabs";
import { BuiltInMusic } from "./BuiltInMusic";
import { SoundEffects } from "./SoundEffects";
import { addSoundEffect, isBuiltInSoundEffect, isSoundEffectTrack, type ProjectSoundEffect, type SoundEffect } from "../built-in-sound-effects";
import {
  defaultReelTransform,
  clipLabel,
  MAX_REEL_AUDIO_RATE,
  REEL_ASPECT_PRESETS,
  trackEnd,
  type ReelClip,
  type ReelTrack,
} from "@evetry/core/reel-document";
import { importMediaFiles } from "../import-media";
import { useReel } from "../store/use-reel";
import type { usePreviewProxies } from "./use-preview-proxies";
const ElementsPanel = lazy(() => import("./ElementsPanel").then(module => ({ default: module.ElementsPanel })));

function TrackFields({ track, showMute }: { track: ReelTrack; showMute: boolean }) {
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
      {showMute && (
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

export function Tools({ section, proxies, documentActions, onOpenContent }: {
  section: string;
  proxies: ReturnType<typeof usePreviewProxies>;
  documentActions?: ReactNode;
  onOpenContent: (section: "element" | "text") => void;
}) {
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
  const importing = useRef(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [audioTab, setAudioTab] = useState("project");
  const { project } = state;
  if (!project) return null;
  const track = project.tracks.find((t) =>
    t.clips.some((c) => c.id === state.selectedClipId),
  );
  const selected = track?.clips.find((c) => c.id === state.selectedClipId);
  const selectedAsset = project.assets.find(asset => asset.id === selected?.assetId);
  const timedSource = selectedAsset?.kind === "audio" || selectedAsset?.kind === "video" ? selectedAsset : undefined;
  const canAdjustVolume = timedSource && timedSource.hasAudio !== false && !selected?.reversed;
  const audioRate = selected?.audioRate ?? 1;
  const minimumDuration = Math.min(1 / project.fps, selected?.duration ?? Infinity);
  const clipKind = track?.kind === "audio" ? (isSoundEffectTrack(track) ? "SFX" : "Audio")
    : track?.kind === "text" ? "Teks" : track?.kind === "element" ? "Elemen"
    : selectedAsset?.kind === "image" ? "Gambar" : "Video";
  const sfxTab = section === "audio" && audioTab === "effects";
  const sfxTrackAssets = new Set(project.tracks.filter(isSoundEffectTrack).flatMap(track => track.clips.map(clip => clip.assetId)));
  const isProjectSfx = (asset: ProjectSoundEffect) => asset.kind === "audio" &&
    (asset.audioRole === "sfx" || isBuiltInSoundEffect(project.id, asset.id) || sfxTrackAssets.has(asset.id));
  const projectSfx = section === "audio" ? project.assets.filter(isProjectSfx) : [];
  const library = project.assets.filter(
    (a) =>
      (section === "audio" ? a.kind === "audio" && !isProjectSfx(a) : a.kind !== "audio") &&
      a.name
        .toLocaleLowerCase("id-ID")
        .includes(query.toLocaleLowerCase("id-ID")),
  );
  function update(patch: Partial<ReelClip>) {
    if (!track || !selected) return;
    state.updateClip(track.id, selected.id, patch);
    if ((track.kind !== "element" && track.kind !== "text") ||
      (patch.start === undefined && patch.duration === undefined)) return;

    const reel = useReel.getState();
    const edited = reel.project?.tracks.find(item => item.id === track.id)?.clips.find(clip => clip.id === selected.id);
    if (edited && (reel.playhead < edited.start || reel.playhead >= edited.start + edited.duration)) {
      reel.setPlaying(false);
      reel.setPlayhead(edited.start);
    }
  }
  async function importFiles(
    source: File[] | (() => Promise<File[]>),
    kind: "visual" | "audio" | "sfx" = section === "audio" ? "audio" : "visual",
  ) {
    if (!project || importing.current || (Array.isArray(source) && !source.length)) return;
    importing.current = true;
    setBusy(true);
    setError("");
    try {
      const files = typeof source === "function" ? await source() : source;
      const failures = await importMediaFiles(project.id, files, (current, total) => {
        setProgress(`Mengimpor ${current}/${total}…`);
      }, kind);
      setError(failures.join("; "));
    } catch {
      setError(typeof source === "function" ? "Musik bawaan tidak dapat dimuat. Coba lagi." : "Impor media gagal. Coba lagi.");
    } finally {
      importing.current = false;
      setBusy(false);
      setProgress("");
    }
  }

  async function insertSoundEffect(effect: SoundEffect | ProjectSoundEffect) {
    if (!project || importing.current) return;
    importing.current = true;
    setBusy(true);
    setError("");
    try {
      await addSoundEffect(project.id, effect);
    } catch {
      setError("Efek suara gagal ditambahkan. Coba lagi.");
    } finally {
      importing.current = false;
      setBusy(false);
    }
  }

  const projectMedia = (
    <MediaLibrary projectId={project.id} assets={library} disabled={busy} query={query} onAdd={asset => {
      // Element images have no default media clip duration.
      if (asset.kind === "image" && asset.duration === 0) {
        const icon = asset.name.startsWith("Ikon ");
        const element = defaultImageElement(project, asset.width ?? 300, asset.height ?? 300, icon);
        useReel.getState().addElement({ id: crypto.randomUUID(), assetId: asset.id, name: asset.name,
          start: useReel.getState().playhead, duration: 5, in: 0, volume: 1,
          transform: placeElement(project, element, icon ? "icon" : "image"), element });
        return;
      }
      const kind = asset.kind === "audio" ? "audio" : "video";
      const target = project.tracks.find((item) => item.kind === kind && !isSoundEffectTrack(item));
      if (target) state.addClip(target.id, {
        id: crypto.randomUUID(), assetId: asset.id, start: trackEnd(target),
        duration: asset.duration, in: 0, volume: asset.kind === "image" ? 0 : 1, transform: { ...defaultReelTransform },
      });
    }} />
  );
  return (
    <div className="min-w-0">
      <FieldGroup>
        {section === "element" && <Suspense fallback={<p role="status" className="text-sm text-muted-foreground">Membuka elemen…</p>}><ElementsPanel selected={selected} trackId={track?.id} /></Suspense>}
        {section === "transition" && (
          <TransitionsPanel
            clip={track?.kind === "video" ? selected : undefined}
            track={track?.kind === "video" ? track : project.tracks.find((item) => item.kind === "video")}
          />
        )}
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
              multiple
              disabled={busy}
              aria-label={sfxTab ? "Pilih berkas SFX" : section === "audio" ? "Pilih berkas audio" : "Pilih berkas media"}
              accept={section === "audio" ? "audio/*" : "video/*,image/*"}
              hidden
              onChange={(e) => {
                const files = Array.from(e.target.files ?? []);
                e.target.value = "";
                void importFiles(files, sfxTab ? "sfx" : undefined);
              }}
            />
            <Button disabled={busy} onClick={() => input.current?.click()}>
              <Upload data-icon="inline-start" />
              {busy
                ? progress || "Mengimpor…"
                : sfxTab ? "Impor SFX" : section === "audio"
                  ? "Impor audio"
                  : "Impor media"}
            </Button>
            <SearchField
              label="Cari media"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {section === "audio" ? (
              <Tabs value={audioTab} onValueChange={setAudioTab}>
                <TabsList aria-label="Sumber audio">
                  <TabsTrigger value="project">Proyek</TabsTrigger>
                  <TabsTrigger value="builtin">Musik bawaan</TabsTrigger>
                  <TabsTrigger value="effects">SFX</TabsTrigger>
                </TabsList>
                <TabsContent value="project" className="flex flex-col gap-4">
                  <section aria-labelledby={`${id}-project-audio`}>
                    <h3 id={`${id}-project-audio`} className="text-sm font-medium">Audio</h3>
                    {projectMedia}
                  </section>
                  <section aria-labelledby={`${id}-project-sfx`} className="border-t border-border pt-3">
                    <h3 id={`${id}-project-sfx`} className="text-sm font-medium">SFX</h3>
                    <SoundEffects busy={busy} query={query} uploaded={projectSfx} includeBuiltIn={false}
                      onAdd={(effect) => void insertSoundEffect(effect)} />
                  </section>
                </TabsContent>
                <TabsContent value="builtin">
                  <BuiltInMusic
                    busy={busy}
                    query={query}
                    onAdd={(track) => void importFiles(async () => {
                      const response = await fetch(track.url);
                      if (!response.ok) throw new Error("Built-in track unavailable");
                      return [new File([await response.blob()], track.musicTitle, { type: "audio/flac" })];
                    })}
                  />
                </TabsContent>
                <TabsContent value="effects">
                  <SoundEffects
                    busy={busy}
                    query={query}
                    uploaded={projectSfx.filter(asset => !isBuiltInSoundEffect(project.id, asset.id))}
                    onAdd={(effect) => void insertSoundEffect(effect)}
                  />
                </TabsContent>
              </Tabs>
            ) : projectMedia}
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
        {section === "clip" && selected && track && (
          <FieldGroup key={selected.id}>
            <div className="flex min-w-0 items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">{clipKind}</p>
                <h3 className="truncate text-sm font-medium" title={clipLabel(selected, project)}>{clipLabel(selected, project)}</h3>
              </div>
              {(track.kind === "text" || track.kind === "element") && (
                <Button variant="outline" size="sm" onClick={() => onOpenContent(track.kind === "text" ? "text" : "element")}>Edit konten</Button>
              )}
            </div>
            <FieldGroup className="grid grid-cols-2 gap-3">
              {track.kind !== "video" && <NumberField
                label="Mulai (detik)"
                value={selected.start}
                min={0}
                step={1 / project.fps}
                onChange={(start) => update({ start })}
              />}
              <NumberField
                label="Durasi (detik)"
                value={selected.duration}
                max={timedSource ? Math.max(minimumDuration, (timedSource.duration - selected.in) / audioRate) : undefined}
                min={minimumDuration}
                step={1 / project.fps}
                onChange={(duration) => update({ duration })}
              />
              {timedSource && (
                <NumberField
                  label="Awal sumber (detik)"
                  value={selected.in}
                  max={Math.max(0, timedSource.duration - minimumDuration * audioRate)}
                  min={0}
                  step={1 / project.fps}
                  onChange={(value) => update({ in: value })}
                />
              )}
              {canAdjustVolume && (
                <NumberField
                  label="Volume (%)"
                  value={selected.volume * 100}
                  min={0}
                  max={100}
                  onChange={(value) => update({ volume: value / 100 })}
                />
              )}
              {selectedAsset?.kind === "audio" && (
                <NumberField
                  key={selected.id}
                  label="Kecepatan audio (×)"
                  value={audioRate}
                  min={1}
                  max={MAX_REEL_AUDIO_RATE}
                  step={0.25}
                  onChange={(audioRate) => update({ audioRate })}
                />
              )}
            </FieldGroup>
            {selectedAsset?.kind === "video" && (
              <Field orientation="horizontal">
                <Checkbox id={`${id}-reverse`} checked={!!selected.reversed}
                  aria-describedby={selectedAsset.hasAudio !== false ? `${id}-reverse-audio` : undefined}
                  onCheckedChange={(reversed) => update({ reversed })} />
                <FieldContent>
                  <FieldLabel htmlFor={`${id}-reverse`}>Balik arah video</FieldLabel>
                  {selectedAsset.hasAudio !== false && (
                    <FieldDescription id={`${id}-reverse-audio`}>Audio bawaan dibisukan saat video diputar mundur.</FieldDescription>
                  )}
                </FieldContent>
              </Field>
            )}
            {selected.element && (
              <Field>
                <FieldLabel htmlFor={`${id}-element-name`}>Nama elemen</FieldLabel>
                <Input id={`${id}-element-name`} value={selected.name ?? ""} maxLength={200}
                  onChange={event => update({ name: event.target.value })} />
              </Field>
            )}
            {track.kind !== "audio" && (
              <Collapsible defaultOpen>
                <CollapsibleTrigger>Transformasi</CollapsibleTrigger>
                <CollapsibleContent>
                  {(selected.text || selected.element) && <Button variant="outline" className="mt-3" onClick={() => update({
                    transform: resetOverlayPosition(project, selected, selectedAsset?.name.startsWith("Ikon ") ? "icon" : undefined),
                  })}><RotateCcw data-icon="inline-start" />Reset posisi</Button>}
                  <FieldGroup className="grid grid-cols-2 gap-3 pt-3">
                    <NumberField label="Posisi X (px)" value={selected.transform.x} onChange={x => update({ transform: { ...selected.transform, x } })} />
                    <NumberField label="Posisi Y (px)" value={selected.transform.y} onChange={y => update({ transform: { ...selected.transform, y } })} />
                    <NumberField label="Skala (%)" value={selected.transform.scale * 100} min={1} max={10000}
                      onChange={scale => update({ transform: { ...selected.transform, scale: scale / 100 } })} />
                    <NumberField label="Rotasi (°)" value={selected.transform.rotation} min={-360} max={360}
                      onChange={rotation => update({ transform: { ...selected.transform, rotation } })} />
                    <NumberField label="Opasitas (%)" value={selected.transform.opacity * 100} min={0} max={100}
                      onChange={opacity => update({ transform: { ...selected.transform, opacity: opacity / 100 } })} />
                    {selected.element && <>
                      <NumberField label="Lebar elemen (px)" value={selected.element.width} min={1} max={10000}
                        onChange={width => update({ element: { ...selected.element!, width } })} />
                      <NumberField label="Tinggi elemen (px)" value={selected.element.height} min={1} max={10000}
                        onChange={height => update({ element: { ...selected.element!, height } })} />
                    </>}
                  </FieldGroup>
                  {track.kind === "element" && (
                    <div className="flex gap-2 pt-3">
                      <Button size="sm" variant="outline" disabled={track.clips.at(-1)?.id === selected.id}
                        onClick={() => useReel.getState().moveLayer(track.id, selected.id, 1)}><ArrowUp data-icon="inline-start" />Ke depan</Button>
                      <Button size="sm" variant="outline" disabled={track.clips[0]?.id === selected.id}
                        onClick={() => useReel.getState().moveLayer(track.id, selected.id, -1)}><ArrowDown data-icon="inline-start" />Ke belakang</Button>
                    </div>
                  )}
                </CollapsibleContent>
              </Collapsible>
            )}
            <TrackFields track={track} showMute={track.kind === "audio" || !!canAdjustVolume} />
          </FieldGroup>
        )}
        {section === "text" && selected?.text && (
          <FieldGroup key={selected.id}>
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
              <AiTextSuggestion
                key={selected.id}
                kind="caption"
                text={selected.text.value}
                maxLength={2000}
                onApply={(value) => update({ text: { ...selected.text!, value } })}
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
          </FieldGroup>
        )}
        {((section === "clip" && !selected) || (section === "text" && !selected?.text)) && (
          <p className="text-sm text-muted-foreground">
            {section === "text" ? "Pilih klip teks di timeline." : "Pilih klip di timeline."}
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </FieldGroup>
    </div>
  );
}
