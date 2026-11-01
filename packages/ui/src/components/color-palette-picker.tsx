import { useId } from 'react'
import { Field, FieldLabel, FieldLegend, FieldSet } from './ui/field'
import { RadioGroup, RadioGroupItem } from './ui/radio-group'

export interface ColorPaletteOption { value: string; label: string; colors: string[] }

export function ColorPalettePicker({ options, value, onValueChange }: {
  options: readonly ColorPaletteOption[]; value: string | null; onValueChange: (id: string) => void;
}) {
  const id = useId()
  return <FieldSet>
    <FieldLegend variant="label">Palet warna</FieldLegend>
    <RadioGroup aria-label="Palet warna" value={value} onValueChange={next => { if (typeof next === 'string') onValueChange(next) }} className="grid grid-cols-2 gap-2">
      {options.map((option, index) => <FieldLabel key={option.value} htmlFor={`${id}-${index}`}>
        <Field orientation="horizontal">
          <RadioGroupItem id={`${id}-${index}`} value={option.value} aria-label={option.label} />
          <span className="flex min-w-0 flex-col gap-1.5">
            <span aria-hidden="true" className="flex overflow-hidden rounded-sm border border-border">
              {option.colors.map((color, i) => <span key={i} className="h-5 min-w-5 flex-1" style={{ backgroundColor: color }} />)}
            </span>
            <span className="text-xs">{option.label}</span>
          </span>
        </Field>
      </FieldLabel>)}
    </RadioGroup>
  </FieldSet>
}
