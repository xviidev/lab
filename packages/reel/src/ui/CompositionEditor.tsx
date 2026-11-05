import { useId, useState } from "react";
import { Plus, Copy, Trash2, ArrowUp, ArrowDown } from "lucide-react";
import { Button } from "@evetry/ui/components/ui/button";
import { Field, FieldGroup, FieldLabel, FieldSet, FieldLegend } from "@evetry/ui/components/ui/field";
import { Input } from "@evetry/ui/components/ui/input";
import { Textarea } from "@evetry/ui/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@evetry/ui/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@evetry/ui/components/ui/toggle-group";
import { SelectionCard } from "@evetry/ui/components/workspace-panel";
import { ColorPicker } from "@evetry/ui/components/color-picker";
import type { ReelComposition, ReelElementNode } from "@evetry/core/reel-document";
import { EVETRY_LOGO_PATH } from "@evetry/ui/lib/evetry-logo";
import { createElementNode, arrangePalette } from "../engine/element-templates";
import { NumberField } from "@evetry/ui/components/number-field";

export function CompositionPreview({ element }: { element: ReelComposition }) {
  return <svg aria-hidden="true" viewBox={`0 0 ${element.width} ${element.height}`} className="h-14 w-full overflow-visible">
    {element.nodes.map(node => <g key={node.id} transform={`translate(${node.x + node.width / 2} ${node.y + node.height / 2}) rotate(${node.rotation})`} opacity={node.opacity}>
      {node.kind === "logo" ? <path d={EVETRY_LOGO_PATH} fill={node.fill} transform={`translate(${-node.width / 2} ${-node.height / 2}) scale(${node.width / 110} ${node.height / 24})`} /> :
        node.kind === "text" ? <text fill={node.fill} stroke={node.stroke} strokeWidth={node.strokeWidth} strokeLinejoin="round" paintOrder="stroke fill" fontFamily={`${node.fontFamily} Variable, sans-serif`} fontSize={node.fontSize} fontWeight={node.fontWeight} textAnchor={node.align === "center" ? "middle" : node.align === "left" ? "start" : "end"} dominantBaseline="central" x={node.align === "left" ? -node.width / 2 : node.align === "right" ? node.width / 2 : 0}>{node.text}</text> :
          node.shape === "ellipse" ? <ellipse rx={node.width / 2} ry={node.height / 2} fill={node.fill} stroke={node.stroke} strokeWidth={node.strokeWidth} /> :
            <rect x={-node.width / 2} y={-node.height / 2} width={node.width} height={node.height} rx={node.radius} fill={node.fill} stroke={node.stroke} strokeWidth={node.strokeWidth} />}
    </g>)}
  </svg>;
}

function Choice({ label, value, options, onChange }: { label: string; value: string; options: readonly (readonly [string, string])[]; onChange: (value: string) => void }) {
  const id = useId();
  return <Field><FieldLabel id={id}>{label}</FieldLabel><ToggleGroup variant="outline" aria-labelledby={id} value={[value]} onValueChange={values => { if (values[0]) onChange(values[0]); }} className="flex flex-wrap">
    {options.map(([key, text]) => <ToggleGroupItem key={key} value={key}>{text}</ToggleGroupItem>)}
  </ToggleGroup></Field>;
}

export function CompositionEditor({ element, onChange }: { element: ReelComposition; onChange: (next: ReelComposition) => void }) {
  const id = useId(), [selected, setSelected] = useState(element.nodes[0]!.id);
  const [view, setView] = useState("content");
  const palette = element.templateId === "fashion-palette";
  const node = element.nodes.find(item => item.id === selected) ?? element.nodes[0]!;
  const index = element.nodes.findIndex(item => item.id === node.id);
  const swatches = element.nodes.filter(item => item.kind === "shape");
  const vertical = !!swatches[1] && Math.abs(swatches[1].y - swatches[0]!.y) > Math.abs(swatches[1].x - swatches[0]!.x);
  const swatchSize = swatches[0]?.width ?? 100;
  const gap = swatches[1] ? Math.max(0, (vertical ? swatches[1].y - swatches[0]!.y : swatches[1].x - swatches[0]!.x) - swatchSize) : 20;
  const patch = (value: Partial<ReelElementNode>) => onChange({ ...element, nodes: element.nodes.map(item => item.id === node.id ? { ...item, ...value } : item) });
  function add(kind: ReelElementNode["kind"], palette = false) {
    const size = Math.min(element.height, 100);
    const width = element.width * (kind === "text" ? 0.8 : 0.5);
    const height = Math.min(element.height * 0.5, kind === "logo" ? width * 24 / 110 : element.height * 0.5);
    const fittedWidth = kind === "logo" ? Math.min(width, height * 110 / 24) : width;
    const next = createElementNode(kind, palette ? { name: `Warna ${element.nodes.length + 1}`, shape: "ellipse",
      x: element.width + 20, y: (element.height - size) / 2, width: size, height: size, fill: "#bda58c",
      stroke: swatches[0]?.stroke ?? "#ffffff", strokeWidth: swatches[0]?.strokeWidth ?? 0 } :
      { x: (element.width - fittedWidth) / 2, y: (element.height - height) / 2, width: fittedWidth, height,
        fontSize: Math.max(1, Math.min(56, height * 0.6)) });
    const composition = { ...element, nodes: [...element.nodes, next] };
    onChange(palette ? arrangePalette(composition, swatchSize, gap, vertical) : composition);
    setSelected(next.id);
  }
  function move(direction: -1 | 1) {
    const nodes = [...element.nodes], target = index + direction;
    if (target < 0 || target >= nodes.length) return;
    [nodes[index], nodes[target]] = [nodes[target]!, nodes[index]!]; onChange({ ...element, nodes });
  }
  return <FieldGroup>
    <FieldSet><FieldLegend variant="label">{palette && view === "content" ? "Warna palet" : "Bagian elemen"}</FieldLegend>
      {(!palette || view !== "content") && <>
      <div role="group" aria-label="Bagian elemen" className="flex max-h-40 flex-col gap-1 overflow-y-auto">
        {element.nodes.map(item => <SelectionCard key={item.id} selected={item.id === node.id} onClick={() => setSelected(item.id)}>
          <span className="size-5 shrink-0 rounded-sm border border-border" style={{ backgroundColor: item.fill }} />
          <span className="truncate">{item.name}</span>
        </SelectionCard>)}
      </div>
      </>}
      <div className="flex flex-wrap gap-1">
        <Button size="sm" variant="outline" disabled={element.nodes.length >= 100} onClick={() => add("shape", element.templateId === "fashion-palette")}><Plus data-icon="inline-start" />{element.templateId === "fashion-palette" ? "Warna" : "Bentuk"}</Button>
        <Button size="sm" variant="outline" disabled={element.nodes.length >= 100} onClick={() => add("text")}><Plus data-icon="inline-start" />Teks</Button>
        <Button size="sm" variant="outline" disabled={element.nodes.length >= 100} onClick={() => add("logo")}><Plus data-icon="inline-start" />Logo</Button>
        <Button size="icon-sm" variant="ghost" aria-label="Gandakan bagian" disabled={element.nodes.length >= 100} onClick={() => {
          const copy = { ...node, id: crypto.randomUUID(), name: `${node.name} salinan`.slice(0, 120), x: node.x + 16, y: node.y + 16 };
          const next = { ...element, nodes: [...element.nodes, copy] };
          onChange(element.templateId === "fashion-palette" ? arrangePalette(next, swatchSize, gap, vertical) : next); setSelected(copy.id);
        }}><Copy /></Button>
        <Button size="icon-sm" variant="ghost" aria-label="Hapus bagian" disabled={element.nodes.length <= 1} onClick={() => {
          const next = { ...element, nodes: element.nodes.filter(item => item.id !== node.id) };
          onChange(element.templateId === "fashion-palette" ? arrangePalette(next, swatchSize, gap, vertical) : next);
        }}><Trash2 /></Button>
      </div>
    </FieldSet>
    <Tabs value={view} onValueChange={value => setView(String(value))}>
      <TabsList className="w-full"><TabsTrigger value="content">Konten</TabsTrigger><TabsTrigger value="appearance">Tampilan</TabsTrigger><TabsTrigger value="animation">Animasi</TabsTrigger></TabsList>
      <TabsContent value="content"><FieldGroup>
        {element.templateId === "fashion-palette" && <>
          <FieldGroup className="grid grid-cols-2 gap-3">
            {swatches.map((swatch, index) => <Field key={swatch.id}>
              <FieldLabel htmlFor={`${id}-color-${swatch.id}`}>Warna {index + 1}</FieldLabel>
              <ColorPicker id={`${id}-color-${swatch.id}`} label={`Warna ${index + 1}`} value={swatch.fill} onChange={fill => {
                setSelected(swatch.id); onChange({ ...element, nodes: element.nodes.map(item => item.id === swatch.id ? { ...item, fill } : item) });
              }} />
            </Field>)}
          </FieldGroup>
          {swatches.length > 0 && <>
            <Field><FieldLabel htmlFor={`${id}-palette-border`}>Warna border palet</FieldLabel>
              <ColorPicker id={`${id}-palette-border`} label="Warna border palet" value={swatches[0]!.stroke}
                onChange={stroke => onChange({ ...element, nodes: element.nodes.map(item => item.kind === "shape" ? { ...item, stroke } : item) })} />
            </Field>
            <NumberField label="Ketebalan border palet (px)" value={swatches[0]!.strokeWidth} min={0} max={100}
              onChange={strokeWidth => onChange({ ...element, nodes: element.nodes.map(item => item.kind === "shape" ? { ...item, strokeWidth } : item) })} />
          </>}
          <Choice label="Susunan palet" value={vertical ? "vertical" : "horizontal"} options={[["horizontal", "Mendatar"], ["vertical", "Menurun"]]} onChange={value => onChange(arrangePalette(element, swatchSize, gap, value === "vertical"))} />
          <NumberField label="Ukuran lingkaran" value={swatchSize} min={8} max={500} onChange={size => onChange(arrangePalette(element, size, gap, vertical))} />
          <NumberField label="Jarak lingkaran" value={gap} min={0} max={200} onChange={gap => onChange(arrangePalette(element, swatchSize, gap, vertical))} />
        </>}
        {(!palette || node.kind !== "shape") && <Field><FieldLabel htmlFor={`${id}-name`}>Nama bagian</FieldLabel><Input id={`${id}-name`} value={node.name} maxLength={120} onChange={event => patch({ name: event.target.value })} /></Field>}
        {node.kind === "text" && <Field><FieldLabel htmlFor={`${id}-text`}>Isi teks</FieldLabel><Textarea id={`${id}-text`} value={node.text} maxLength={2000} onChange={event => patch({ text: event.target.value })} /></Field>}
        {(!palette || node.kind !== "shape") && <Field><FieldLabel htmlFor={`${id}-fill`}>Warna bagian</FieldLabel><ColorPicker id={`${id}-fill`} label="Warna bagian" value={node.fill} onChange={fill => patch({ fill })} /></Field>}
      </FieldGroup></TabsContent>
      <TabsContent value="appearance"><FieldGroup>
        <FieldGroup className="grid grid-cols-2 gap-3">
          <NumberField label="Posisi bagian X" value={node.x} onChange={x => patch({ x })} />
          <NumberField label="Posisi bagian Y" value={node.y} onChange={y => patch({ y })} />
          <NumberField label="Lebar bagian" value={node.width} min={1} max={10000} onChange={width => patch({ width })} />
          <NumberField label="Tinggi bagian" value={node.height} min={1} max={10000} onChange={height => patch({ height })} />
          <NumberField label="Rotasi bagian" value={node.rotation} onChange={rotation => patch({ rotation })} />
          <NumberField label="Opasitas bagian (%)" value={node.opacity * 100} min={0} max={100} onChange={value => patch({ opacity: value / 100 })} />
        </FieldGroup>
        {node.kind === "shape" && <>
          <Choice label="Bentuk bagian" value={node.shape} options={[["rectangle", "Persegi"], ["ellipse", "Lingkaran"], ["triangle", "Segitiga"], ["star", "Bintang"], ["arrow", "Panah"]]} onChange={shape => patch({ shape: shape as ReelElementNode["shape"] })} />
          <Field><FieldLabel htmlFor={`${id}-stroke`}>Warna garis bagian</FieldLabel><ColorPicker id={`${id}-stroke`} label="Warna garis bagian" value={node.stroke} onChange={stroke => patch({ stroke })} /></Field>
          <NumberField label="Tebal garis bagian" value={node.strokeWidth} min={0} max={100} onChange={strokeWidth => patch({ strokeWidth })} />
          {node.shape === "rectangle" && <NumberField label="Sudut bagian" value={node.radius} min={0} max={500} onChange={radius => patch({ radius })} />}
        </>}
        {node.kind === "text" && <>
          <Field><FieldLabel htmlFor={`${id}-text-stroke`}>Warna garis angka/teks</FieldLabel><ColorPicker id={`${id}-text-stroke`} label="Warna garis angka/teks" value={node.stroke} onChange={stroke => patch({ stroke })} /></Field>
          <NumberField label="Tebal garis angka/teks" value={node.strokeWidth} min={0} max={100} onChange={strokeWidth => patch({ strokeWidth })} />
          <NumberField label="Ukuran huruf bagian" value={node.fontSize} min={1} max={2000} onChange={fontSize => patch({ fontSize })} />
          <Choice label="Font bagian" value={node.fontFamily} options={[["Figtree", "Figtree"], ["Outfit", "Outfit"]]} onChange={fontFamily => patch({ fontFamily: fontFamily as ReelElementNode["fontFamily"] })} />
          <Choice label="Ketebalan huruf bagian" value={String(node.fontWeight)} options={[["400", "Normal"], ["600", "Sedang"], ["700", "Tebal"]]} onChange={value => patch({ fontWeight: Number(value) as 400 | 600 | 700 })} />
          <Choice label="Rata teks bagian" value={node.align} options={[["left", "Kiri"], ["center", "Tengah"], ["right", "Kanan"]]} onChange={align => patch({ align: align as ReelElementNode["align"] })} />
        </>}
        <div className="flex gap-2"><Button size="sm" variant="outline" disabled={index === element.nodes.length - 1} onClick={() => move(1)}><ArrowUp data-icon="inline-start" />Ke depan</Button><Button size="sm" variant="outline" disabled={index === 0} onClick={() => move(-1)}><ArrowDown data-icon="inline-start" />Ke belakang</Button></div>
      </FieldGroup></TabsContent>
      <TabsContent value="animation"><FieldGroup>
        <Choice label="Animasi masuk" value={node.animation.enter} options={[["none", "Tanpa"], ["fade", "Muncul"], ["slide", "Naik"], ["pop", "Membesar"], ["soft-pop", "Halus"]]} onChange={enter => patch({ animation: { ...node.animation, enter: enter as ReelElementNode["animation"]["enter"] } })} />
        <NumberField label="Durasi animasi (detik)" value={node.animation.duration} min={0.05} max={5} step={0.05} onChange={duration => patch({ animation: { ...node.animation, duration } })} />
        <NumberField label="Jeda animasi (detik)" value={node.animation.delay} min={0} max={30} step={0.05} onChange={delay => patch({ animation: { ...node.animation, delay } })} />
        <Choice label="Animasi berulang" value={node.animation.loop} options={[["none", "Tanpa"], ["pulse", "Denyut"], ["float", "Mengambang"]]} onChange={loop => patch({ animation: { ...node.animation, loop: loop as ReelElementNode["animation"]["loop"] } })} />
        {node.animation.loop !== "none" && <NumberField label="Periode animasi (detik)" value={node.animation.period} min={0.2} max={30} step={0.1} onChange={period => patch({ animation: { ...node.animation, period } })} />}
      </FieldGroup></TabsContent>
    </Tabs>
  </FieldGroup>;
}
