import { useId, useRef, useState } from "react";
import { Square, Circle, Triangle, Star, ArrowRight, ImagePlus, ArrowUp, ArrowDown, ArrowLeft, RotateCcw } from "lucide-react";
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from "@evetry/ui/components/ui/collapsible";
import { Button } from "@evetry/ui/components/ui/button";
import { Input } from "@evetry/ui/components/ui/input";
import { Field, FieldGroup, FieldLabel, FieldSet, FieldLegend } from "@evetry/ui/components/ui/field";
import { SelectionCard } from "@evetry/ui/components/workspace-panel";
import { IconPicker } from "@evetry/ui/components/icon-picker";
import { ColorPicker } from "@evetry/ui/components/color-picker";
import { isEmbeddedReelSvg, type ReelClip, type ReelElement } from "@evetry/core/reel-document";
import { saveReelAsset } from "@evetry/core/reel-storage";
import { useReel } from "../store/use-reel";
import { NumberField } from "@evetry/ui/components/number-field";
import { elementTemplates } from "../engine/element-templates";
import { placeElement, defaultImageElement, defaultShapeElement, elementClipDuration, resetOverlayPosition } from "../engine/element-placement";
import { CompositionEditor, CompositionPreview } from "./CompositionEditor";

const templatePreviews = elementTemplates.map(template => ({ ...template, preview: template.create() }));

const shapes = [
  ["rectangle", "Persegi panjang", Square], ["ellipse", "Lingkaran", Circle],
  ["triangle", "Segitiga", Triangle], ["star", "Bintang", Star], ["arrow", "Panah", ArrowRight],
] as const;

export function ElementsPanel({ selected, trackId }: { selected?: ReelClip; trackId?: string }) {
  const project = useReel(state => state.project), id = useId(), input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const [icon, setIcon] = useState<{ name?: string; color?: string; svgData?: string }>({});
  if (!project) return null;
  const element = selected?.element;
  const layerTrack = project.tracks.find(track => track.kind === "element");
  const layerIndex = layerTrack?.clips.findIndex(clip => clip.id === selected?.id) ?? -1;
  const add = (element: ReelElement, name: string, assetId: string | null = null) => ({
    id: crypto.randomUUID(), assetId, name, element, start: useReel.getState().playhead,
    duration: elementClipDuration(project, element, useReel.getState().playhead),
    in: 0, volume: 1, transform: placeElement(project, element),
  });
  const update = (next: ReelElement) => {
    if (!selected || !trackId) return;
    const previous = selected.element;
    const recenter = previous?.kind === "composition" && next.kind === "composition" &&
      next.templateId === "fashion-palette" && previous.nodes.filter(node => node.kind === "shape").length !== next.nodes.filter(node => node.kind === "shape").length;
    useReel.getState().updateClip(trackId, selected.id, { element: next,
      ...(recenter ? { transform: { ...selected.transform, x: 0 } } : {}) });
  };
  async function addImage(blob: Blob, name: string) {
    if (!project || busy) return;
    const projectId = project.id;
    setBusy(true); setError("");
    let url = "";
    try {
      if (blob.size > 20 * 1024 * 1024) throw new Error("Gambar maksimal 20 MB.");
      if (blob.type === "image/svg+xml" && !isEmbeddedReelSvg(await blob.text()))
        throw new Error("SVG harus mandiri tanpa referensi luar.");
      url = URL.createObjectURL(blob); const image = new Image(); image.src = url; await image.decode();
      const width = image.naturalWidth, height = image.naturalHeight;
      if (!width || !height || width * height > 40000000) throw new Error("Dimensi gambar terlalu besar.");
      const asset = { id: crypto.randomUUID(), kind: "image" as const, duration: 0, name: name.slice(0, 300), width, height };
      await saveReelAsset(projectId, asset.id, blob);
      if (useReel.getState().project?.id !== projectId) return;
      const isIcon = blob.type === "image/svg+xml", element = defaultImageElement(project, width, height, isIcon);
      useReel.getState().addElement({ ...add(element, name, asset.id), transform: placeElement(project, element, isIcon ? "icon" : "image") }, asset);
      useReel.getState().setSelectedClip(null);
    } catch (error) { setError(error instanceof DOMException && error.name === "EncodingError" ? "Gambar tidak dapat dibaca. Gunakan PNG, JPEG, atau WebP." : error instanceof Error ? error.message : "Gambar tidak dapat dibaca."); }
    finally { if (url) URL.revokeObjectURL(url); setBusy(false); }
  }
  const sizingAndLayers = element && selected && trackId ? <><div className="flex gap-2"><Button size="sm" variant="outline" disabled={layerIndex < 0 || layerIndex === (layerTrack?.clips.length ?? 0) - 1} onClick={() => useReel.getState().moveLayer(trackId, selected.id, 1)}><ArrowUp data-icon="inline-start" />Ke depan</Button>
        <Button size="sm" variant="outline" disabled={layerIndex <= 0} onClick={() => useReel.getState().moveLayer(trackId, selected.id, -1)}><ArrowDown data-icon="inline-start" />Ke belakang</Button></div>
      <FieldGroup className="grid grid-cols-2 gap-3">
        <NumberField label="Lebar elemen (px)" value={element.width} min={1} max={10000} onChange={width => update({ ...element, width })} />
        <NumberField label="Tinggi elemen (px)" value={element.height} min={1} max={10000} onChange={height => update({ ...element, height })} />
      </FieldGroup></> : null;
  return <FieldGroup>
    {!element && <>
    <div className="grid grid-cols-2 gap-2" aria-label="Template elemen">
      {templatePreviews.map(template => <SelectionCard key={template.id} selected={false} layout="tile"
        onClick={() => {
          const scene = template.create();
          const clip = add(scene, template.name);
          useReel.getState().addElement(clip);
          useReel.getState().setSelectedClip(null);
        }}>
        <div className="w-full overflow-hidden rounded-sm p-2" style={{ backgroundColor: "#303030" }}><CompositionPreview element={template.preview} /></div>
        <span>{template.name}</span>
      </SelectionCard>)}
    </div>
    <FieldSet><FieldLegend variant="label">Bentuk dasar</FieldLegend>
    <div className="grid grid-cols-2 gap-2">
      {shapes.map(([shape, label, Icon]) => <SelectionCard key={shape} selected={false}
        layout="tile" onClick={() => { useReel.getState().addElement(add(defaultShapeElement(project, shape), label)); useReel.getState().setSelectedClip(null); }}>
        <Icon aria-hidden="true" /><span>{label}</span></SelectionCard>)}
    </div>
    </FieldSet>
    <input type="file" hidden ref={input} accept="image/png,image/jpeg,image/webp"
      onChange={event => { const file = event.target.files?.[0]; event.target.value = "";
        if (file && ["image/png", "image/jpeg", "image/webp"].includes(file.type)) void addImage(file, file.name);
        else if (file) setError("Gunakan gambar PNG, JPEG, atau WebP."); }} />
    <Button variant="outline" disabled={busy} onClick={() => input.current?.click()}><ImagePlus data-icon="inline-start" />{busy ? "Mengimpor gambar…" : "Impor gambar"}</Button>
    <IconPicker label="Tambah ikon" value={icon} onChange={value => {
      setIcon(value);
      try {
        const raw = value.svgData.includes(";base64,") ? atob(value.svgData.split(",")[1]!) : decodeURIComponent(value.svgData.slice(value.svgData.indexOf(",") + 1));
        void addImage(new Blob([raw], { type: "image/svg+xml" }), `Ikon ${value.name.split(":").at(-1)!.replace(/-/g, " ")}`);
      } catch { setError("Ikon tidak dapat dibaca."); }
    }} />
    </>}
    {element && selected && trackId && <>
      <Button variant="ghost" className="justify-start" onClick={() => useReel.getState().setSelectedClip(null)}><ArrowLeft data-icon="inline-start" />Daftar elemen</Button>
      <Button variant="outline" onClick={() => {
        const asset = project.assets.find(asset => asset.id === selected.assetId);
        useReel.getState().updateClip(trackId, selected.id, { transform: resetOverlayPosition(project, selected, asset?.name.startsWith("Ikon ") ? "icon" : "image") });
      }}><RotateCcw data-icon="inline-start" />Reset posisi</Button>
      <Field><FieldLabel htmlFor={`${id}-name`}>Nama elemen</FieldLabel><Input id={`${id}-name`} value={selected.name ?? ""} maxLength={200}
        onChange={event => useReel.getState().updateClip(trackId, selected.id, { name: event.target.value })} /></Field>
      {element.kind === "composition" && element.templateId === "fashion-palette" ? <Collapsible><CollapsibleTrigger>Ukuran dan lapisan</CollapsibleTrigger><CollapsibleContent className="flex flex-col gap-3 pt-3">{sizingAndLayers}</CollapsibleContent></Collapsible> : sizingAndLayers}
      {element.kind === "composition" && <CompositionEditor key={selected.id} element={element} onChange={update} />}
      {element.kind === "shape" && <>
        <Field><FieldLabel htmlFor={`${id}-fill`}>Warna bentuk</FieldLabel><ColorPicker id={`${id}-fill`} label="Warna bentuk" value={element.fill} onChange={fill => update({ ...element, fill })} /></Field>
        <Field><FieldLabel htmlFor={`${id}-stroke`}>Warna garis</FieldLabel><ColorPicker id={`${id}-stroke`} label="Warna garis" value={element.stroke} onChange={stroke => update({ ...element, stroke })} /></Field>
        <NumberField label="Tebal garis (px)" value={element.strokeWidth} min={0} max={100} onChange={strokeWidth => update({ ...element, strokeWidth })} />
        {element.shape === "rectangle" && <NumberField label="Lengkung sudut (px)" value={element.radius} min={0} max={500} onChange={radius => update({ ...element, radius })} />}
      </>}
    </>}
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
  </FieldGroup>;
}
