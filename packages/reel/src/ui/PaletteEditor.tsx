import { useId, type ReactNode } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@evetry/ui/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@evetry/ui/components/ui/field";
import { Checkbox } from "@evetry/ui/components/ui/checkbox";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@evetry/ui/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@evetry/ui/components/ui/toggle-group";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@evetry/ui/components/ui/collapsible";
import { ColorPicker } from "@evetry/ui/components/color-picker";
import { NumberField } from "@evetry/ui/components/number-field";
import type { ReelComposition, ReelElementNode } from "@evetry/core/reel-document";
import { arrangePalette, createElementNode } from "../engine/element-templates";

export function PaletteEditor({ element, onChange, advanced }: {
  element: ReelComposition; onChange: (element: ReelComposition) => void; advanced: ReactNode;
}) {
  const id = useId();
  const swatches = element.nodes.filter(node => node.kind === "shape");
  const first = swatches[0];
  const vertical = !!swatches[1] && Math.abs(swatches[1].y - first!.y) > Math.abs(swatches[1].x - first!.x);
  const size = first?.width ?? 100;
  const gap = swatches[1] ? Math.max(0, (vertical ? swatches[1].y - first!.y : swatches[1].x - first!.x) - size) : 20;
  const animation = first?.animation ?? createElementNode("shape").animation;
  const staggered = swatches.some(node => node.animation.delay > 0);
  const patchShapes = (patch: Partial<ReelElementNode>) => onChange({ ...element,
    nodes: element.nodes.map(node => node.kind === "shape" ? { ...node, ...patch } : node) });
  function animate(patch: Partial<ReelElementNode["animation"]>, stagger = staggered) {
    let index = 0;
    onChange({ ...element, nodes: element.nodes.map(node => {
      if (node.kind !== "shape") return node;
      const next = { ...node.animation, ...patch };
      return { ...node, animation: { ...next, delay: next.enter === "none" ? 0 : stagger ? index++ * 0.06 : 0 } };
    }) });
  }
  return <FieldGroup>
    <Tabs defaultValue="colors">
      <TabsList className="w-full">
        <TabsTrigger value="colors">Warna</TabsTrigger>
        <TabsTrigger value="layout">Susunan</TabsTrigger>
        <TabsTrigger value="motion">Animasi</TabsTrigger>
      </TabsList>
      <TabsContent value="colors"><FieldGroup>
        {swatches.map((swatch, index) => <Field key={swatch.id}>
          <FieldLabel htmlFor={`${id}-${swatch.id}`}>Warna {index + 1}</FieldLabel>
          <div className="flex items-center gap-2">
            <div className="min-w-0 flex-1"><ColorPicker id={`${id}-${swatch.id}`} label={`Warna ${index + 1}`} value={swatch.fill}
              onChange={fill => onChange({ ...element, nodes: element.nodes.map(node => node.id === swatch.id ? { ...node, fill } : node) })} /></div>
            <Button size="icon" variant="ghost" aria-label={`Hapus warna ${index + 1}`} disabled={swatches.length <= 1}
              onClick={() => onChange(arrangePalette({ ...element, nodes: element.nodes.filter(node => node.id !== swatch.id) }, size, gap, vertical))}><Trash2 /></Button>
          </div>
        </Field>)}
        <Button variant="outline" disabled={element.nodes.length >= 100} onClick={() => {
          const node = createElementNode("shape", { name: `Warna ${swatches.length + 1}`, shape: "ellipse", width: size, height: size,
            fill: "#bda58c", stroke: first?.stroke ?? "#ffffff", strokeWidth: first?.strokeWidth ?? 0,
            animation: { ...animation, delay: animation.enter !== "none" && staggered ? swatches.length * 0.06 : 0 } });
          onChange(arrangePalette({ ...element, nodes: [...element.nodes, node] }, size, gap, vertical));
        }}><Plus data-icon="inline-start" />Tambah warna</Button>
      </FieldGroup></TabsContent>
      <TabsContent value="layout"><FieldGroup>
        <Field><FieldLabel id={`${id}-layout`}>Susunan lingkaran</FieldLabel>
          <ToggleGroup variant="outline" aria-labelledby={`${id}-layout`} value={[vertical ? "vertical" : "horizontal"]}
            onValueChange={values => { if (values[0]) onChange(arrangePalette(element, size, gap, values[0] === "vertical")); }}>
            <ToggleGroupItem value="horizontal">Mendatar</ToggleGroupItem><ToggleGroupItem value="vertical">Menurun</ToggleGroupItem>
          </ToggleGroup>
        </Field>
        <FieldGroup className="grid grid-cols-2 gap-3">
          <NumberField label="Ukuran lingkaran" value={size} min={8} max={500} onChange={size => onChange(arrangePalette(element, size, gap, vertical))} />
          <NumberField label="Jarak lingkaran" value={gap} min={0} max={200} onChange={gap => onChange(arrangePalette(element, size, gap, vertical))} />
        </FieldGroup>
        <Field orientation="horizontal"><Checkbox id={`${id}-border`} checked={(first?.strokeWidth ?? 0) > 0}
          onCheckedChange={checked => patchShapes({ strokeWidth: checked ? 3 : 0 })} /><FieldLabel htmlFor={`${id}-border`}>Garis lingkaran</FieldLabel></Field>
        {(first?.strokeWidth ?? 0) > 0 && <>
          <Field><FieldLabel htmlFor={`${id}-border-color`}>Warna garis</FieldLabel><ColorPicker id={`${id}-border-color`} label="Warna garis" value={first!.stroke} onChange={stroke => patchShapes({ stroke })} /></Field>
          <NumberField label="Ketebalan garis (px)" value={first!.strokeWidth} min={0} max={100} onChange={strokeWidth => patchShapes({ strokeWidth })} />
        </>}
      </FieldGroup></TabsContent>
      <TabsContent value="motion"><FieldGroup>
        <Field><FieldLabel id={`${id}-animation`}>Animasi masuk</FieldLabel>
          <ToggleGroup variant="outline" className="flex flex-wrap" aria-labelledby={`${id}-animation`} value={[animation.enter]}
            onValueChange={values => { if (values[0]) animate({ enter: values[0] as ReelElementNode["animation"]["enter"] }); }}>
            <ToggleGroupItem value="none">Tanpa</ToggleGroupItem><ToggleGroupItem value="fade">Muncul</ToggleGroupItem>
            <ToggleGroupItem value="slide">Naik</ToggleGroupItem><ToggleGroupItem value="soft-pop">Halus</ToggleGroupItem>
          </ToggleGroup>
        </Field>
        {animation.enter !== "none" && <>
          <NumberField label="Durasi animasi (detik)" value={animation.duration} min={0.05} max={5} step={0.05} onChange={duration => animate({ duration })} />
          <Field orientation="horizontal"><Checkbox id={`${id}-stagger`} checked={staggered} onCheckedChange={checked => animate({}, checked)} /><FieldLabel htmlFor={`${id}-stagger`}>Muncul bergantian</FieldLabel></Field>
        </>}
        <Field><FieldLabel id={`${id}-exit`}>Animasi keluar</FieldLabel>
          <ToggleGroup variant="outline" className="flex flex-wrap" aria-labelledby={`${id}-exit`} value={[animation.exit ?? "none"]}
            onValueChange={values => { if (values[0]) animate({ exit: values[0] as ReelElementNode["animation"]["exit"] }); }}>
            <ToggleGroupItem value="none">Tanpa</ToggleGroupItem><ToggleGroupItem value="fade">Memudar</ToggleGroupItem>
            <ToggleGroupItem value="slide">Turun</ToggleGroupItem><ToggleGroupItem value="soft-pop">Mengecil halus</ToggleGroupItem>
          </ToggleGroup>
        </Field>
        {animation.exit && animation.exit !== "none" && <NumberField label="Durasi keluar (detik)" value={animation.exitDuration ?? 0.2} min={0.05} max={5} step={0.05} onChange={exitDuration => animate({ exitDuration })} />}
      </FieldGroup></TabsContent>
    </Tabs>
    <Collapsible><CollapsibleTrigger>Edit bagian lanjutan</CollapsibleTrigger><CollapsibleContent className="pt-3">{advanced}</CollapsibleContent></Collapsible>
  </FieldGroup>;
}
