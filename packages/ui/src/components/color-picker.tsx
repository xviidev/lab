import { lazy, Suspense, useId, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { Button } from './ui/button'
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldSet, FieldLegend } from './ui/field'
import { InputGroup, InputGroupInput, InputGroupAddon } from './ui/input-group'
import { ToggleGroup, ToggleGroupItem } from './ui/toggle-group'
import { Skeleton } from './ui/skeleton'
import { WorkspaceOverlay } from './workspace-overlay'
import { normalizeHex } from '../lib/color'

const ColorSurface = lazy(async () => ({ default: (await import('react-colorful')).HexColorPicker }))
const swatches = ['#ffffff', '#161616', '#f5b33d', '#a5b4fc', '#b8d9a0', '#f4a6c8']

/** Draft locally while dragging; Apply commits one document/history change. */
export function ColorPicker({ id, label, value, onChange }: {
  id?: string; label: string; value: string; onChange: (color: string) => void;
}) {
  const fieldId = useId()
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(normalizeHex(value) ?? '#161616')
  const [hex, setHex] = useState(draft)
  const valid = normalizeHex(hex)
  const choose = (color: string) => { setDraft(color); setHex(color) }
  return <>
    <Button id={id} type="button" variant="outline" className="min-h-11 w-full justify-start" aria-label={`Pilih ${label.toLowerCase()}, ${value}`}
      onClick={() => { choose(normalizeHex(value) ?? '#161616'); setOpen(true) }}>
      <span aria-hidden="true" className="size-6 shrink-0 rounded-sm border border-border" style={{ backgroundColor: value }} />
      <span className="flex-1 text-left font-mono text-xs uppercase">{value}</span>
      <ChevronDown data-icon="inline-end" />
    </Button>
    <WorkspaceOverlay open={open} onOpenChange={setOpen} title={label} showCloseButton={false}
      footer={<div className="flex w-full justify-end gap-2"><Button variant="outline" className="min-h-11 flex-1 sm:flex-none" onClick={() => setOpen(false)}>Batal</Button><Button className="min-h-11 flex-1 sm:flex-none" disabled={!valid} onClick={() => { if (valid) { onChange(valid); setOpen(false) } }}>Terapkan warna</Button></div>}>
      <FieldGroup className="gap-4">
        <div className="workspace-color-picker" aria-label="Pemilih warna">
          <Suspense fallback={<Skeleton className="h-44 w-full" />}>
            {open && <ColorSurface color={draft} onChange={choose} />}
          </Suspense>
        </div>
        <Field data-invalid={!valid || undefined}>
          <FieldLabel htmlFor={fieldId}>Kode HEX</FieldLabel>
          <InputGroup>
            <InputGroupAddon><span aria-hidden="true" className="size-6 rounded-sm border border-border" style={{ backgroundColor: draft }} /></InputGroupAddon>
            <InputGroupInput id={fieldId} value={hex} spellCheck={false} autoComplete="off" maxLength={7} aria-invalid={!valid}
              aria-describedby={!valid ? fieldId + '-error' : undefined}
              onChange={event => { setHex(event.target.value); const next = normalizeHex(event.target.value); if (next) setDraft(next) }} />
          </InputGroup>
          {!valid && <FieldDescription id={fieldId + '-error'}>Gunakan 3 atau 6 digit HEX, misalnya #F5B33D.</FieldDescription>}
        </Field>
        <FieldSet>
          <FieldLegend variant="label">Warna cepat</FieldLegend>
          <ToggleGroup variant="outline" aria-label="Warna cepat" value={[draft]} onValueChange={values => { if (values[0]) choose(values[0]) }} className="grid w-full grid-cols-6 gap-2">
            {swatches.map(color => <ToggleGroupItem key={color} value={color} aria-label={`Warna ${color.toUpperCase()}`} className="min-h-11 min-w-11 p-1">
              <span aria-hidden="true" className="size-6 rounded-sm border border-border" style={{ backgroundColor: color }} />
            </ToggleGroupItem>)}
          </ToggleGroup>
        </FieldSet>
      </FieldGroup>
    </WorkspaceOverlay>
  </>
}
