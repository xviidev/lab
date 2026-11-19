import { useId } from "react";
import { AlignCenter, AlignLeft, AlignRight } from "lucide-react";
import type { ReelText } from "@evetry/core/reel-document";
import { Field, FieldLabel } from "@evetry/ui/components/ui/field";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@evetry/ui/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@evetry/ui/components/ui/toggle-group";

type TextStyle = Required<Pick<ReelText, "fontFamily" | "fontWeight" | "align">>;
const fonts = [{ value: "Figtree", label: "Figtree" }, { value: "Outfit", label: "Outfit" }] as const;
const weights = [{ value: 400, label: "Biasa" }, { value: 600, label: "Sedang" }, { value: 700, label: "Tebal" }] as const;
const alignments = [
  { value: "left", label: "Rata kiri", Icon: AlignLeft },
  { value: "center", label: "Rata tengah", Icon: AlignCenter },
  { value: "right", label: "Rata kanan", Icon: AlignRight },
] as const;

export function TextStyleFields({ text, onChange }: {
  text: Pick<ReelText, keyof TextStyle>;
  onChange: (change: Partial<TextStyle>) => void;
}) {
  const id = useId();
  return <>
    <Field>
      <FieldLabel htmlFor={id + "-font"}>Jenis font</FieldLabel>
      <Select items={fonts} value={text.fontFamily ?? "Figtree"} onValueChange={fontFamily => { if (fontFamily) onChange({ fontFamily }); }}>
        <SelectTrigger id={id + "-font"} className="w-full"><SelectValue /></SelectTrigger>
        <SelectContent><SelectGroup>
          {fonts.map(item => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}
        </SelectGroup></SelectContent>
      </Select>
    </Field>
    <Field>
      <FieldLabel htmlFor={id + "-weight"}>Ketebalan teks</FieldLabel>
      <Select items={weights} value={text.fontWeight ?? 400} onValueChange={fontWeight => { if (fontWeight) onChange({ fontWeight }); }}>
        <SelectTrigger id={id + "-weight"} className="w-full"><SelectValue /></SelectTrigger>
        <SelectContent><SelectGroup>
          {weights.map(item => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}
        </SelectGroup></SelectContent>
      </Select>
    </Field>
    <Field>
      <FieldLabel id={id + "-align"}>Perataan teks</FieldLabel>
      <ToggleGroup variant="outline" aria-labelledby={id + "-align"} value={[text.align]}
        onValueChange={values => {
          const align = alignments.find(item => item.value === values[0]);
          if (align) onChange({ align: align.value });
        }}>
        {alignments.map(({ value, label, Icon }) => (
          <ToggleGroupItem key={value} value={value} aria-label={label} title={label}><Icon aria-hidden="true" /></ToggleGroupItem>
        ))}
      </ToggleGroup>
    </Field>
  </>;
}
