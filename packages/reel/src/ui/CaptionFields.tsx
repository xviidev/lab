import { useId } from "react";
import type { ReelClip, ReelProject, ReelText } from "@evetry/core/reel-document";
import { Button } from "@evetry/ui/components/ui/button";
import { Checkbox } from "@evetry/ui/components/ui/checkbox";
import { Field, FieldLabel } from "@evetry/ui/components/ui/field";
import { NumberField } from "@evetry/ui/components/number-field";
import { ColorPicker } from "@evetry/ui/components/color-picker";
import { positionCaption, textLayout } from "../engine/text-layout";
import { useReel } from "../store/use-reel";

export function CaptionFields({ text, clip, project, update }: {
  text: ReelText; clip: ReelClip; project: ReelProject; update: (patch: Partial<ReelClip>) => void;
}) {
  const id = useId();
  const copied = useReel(state => state.copiedTextStyle);
  const background = text.background ?? { color: "#000000", opacity: 0.55, padding: 12 };
  const change = (patch: Partial<ReelText>) => update({ text: { ...text, ...patch } });
  return <>
    <Field orientation="horizontal">
      <Checkbox id={id + "-bg"} checked={!!text.background}
        onCheckedChange={enabled => change({ background: enabled ? background : undefined })} />
      <FieldLabel htmlFor={id + "-bg"}>Latar teks</FieldLabel>
    </Field>
    {text.background && <>
      <Field>
        <FieldLabel htmlFor={id + "-color"}>Warna latar</FieldLabel>
        <ColorPicker id={id + "-color"} label="Warna latar" value={background.color}
          onChange={color => change({ background: { ...background, color } })} />
      </Field>
      <NumberField label="Opasitas latar (%)" min={0} max={100} value={background.opacity * 100}
        onChange={value => change({ background: { ...background, opacity: value / 100 } })} />
      <NumberField label="Jarak dalam latar (px)" min={0} max={200} value={background.padding}
        onChange={padding => change({ background: { ...background, padding } })} />
    </>}
    <NumberField label="Lebar teks (px, 0 = otomatis)" min={0} max={10000} value={text.boxWidth ?? 0}
      onChange={value => change({ boxWidth: value > 0 ? Math.max(1, value) : undefined })} />
    <Field>
      <FieldLabel id={id + "-position"}>Posisi cepat</FieldLabel>
      <div role="group" aria-labelledby={id + "-position"} className="flex flex-wrap gap-2">
        {(["Atas", "Tengah", "Bawah"] as const).map(position => <Button key={position} size="sm" variant="outline"
          onClick={() => update({ transform: positionCaption(project, clip.transform, textLayout(text), position) })}>{position}</Button>)}
      </div>
    </Field>
    <div className="flex flex-wrap gap-2">
      <Button size="sm" variant="outline" onClick={() => useReel.getState().copyTextStyle(text)}>Salin gaya</Button>
      <Button size="sm" variant="outline" disabled={!copied}
        onClick={() => copied && update({ text: { ...copied, value: text.value, boxWidth: text.boxWidth } })}>Tempel gaya</Button>
    </div>
  </>;
}
