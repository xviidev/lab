import { lazy, Suspense, useEffect, useId, useRef, useState } from 'react'
import { ChevronDown, Pipette } from 'lucide-react'
import { Button } from './ui/button'
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldSet, FieldLegend } from './ui/field'
import { InputGroup, InputGroupInput, InputGroupAddon, InputGroupButton } from './ui/input-group'
import { ToggleGroup, ToggleGroupItem } from './ui/toggle-group'
import { Skeleton } from './ui/skeleton'
import { WorkspaceOverlay } from './workspace-overlay'
import { normalizeHex } from '../lib/color'

const ColorSurface = lazy(async () => ({ default: (await import('react-colorful')).HexColorPicker }))
const swatches = ['#ffffff', '#161616', '#f5b33d', '#a5b4fc', '#b8d9a0', '#f4a6c8']
type ScreenPicker = { open: (options: { signal: AbortSignal }) => Promise<{ sRGBHex: string }> }

/** Draft locally while dragging; Apply commits one document/history change. */
export function ColorPicker({ id, label, value, onChange }: {
  id?: string; label: string; value: string; onChange: (color: string) => void;
}) {
  const fieldId = useId()
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(normalizeHex(value) ?? '#161616')
  const [hex, setHex] = useState(draft)
  const [sampleError, setSampleError] = useState('')
  const [sampling, setSampling] = useState(false)
  const controller = useRef<AbortController | null>(null)
  const Picker = (window as Window & { EyeDropper?: new () => ScreenPicker }).EyeDropper
  const canSample = window.isSecureContext && typeof Picker === 'function'
  useEffect(() => {
    if (!open) setSampling(false)
    return () => {
      controller.current?.abort()
      if (document.documentElement.dataset.colorSampling === fieldId) delete document.documentElement.dataset.colorSampling
    }
  }, [fieldId, open])
  const valid = normalizeHex(hex)
  const choose = (color: string) => { setDraft(color); setHex(color) }
  async function pickScreen() {
    if (!Picker || !canSample) return
    const abort = new AbortController(); controller.current = abort
    setSampling(true); setSampleError('')
    document.documentElement.dataset.colorSampling = fieldId
    try {
      window.dispatchEvent(new Event('color-sampling-start'))
      // Paint the unobscured workspace before the browser starts sampling pixels.
      await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
      if (abort.signal.aborted) return
      const result = await new Picker().open({ signal: abort.signal })
      const color = normalizeHex(result.sRGBHex)
      if (color && !abort.signal.aborted) choose(color)
    } catch (error) {
      if (!abort.signal.aborted && !(error instanceof DOMException && error.name === 'AbortError')) setSampleError('Warna layar tidak dapat diambil. Coba lagi.')
    } finally {
      if (document.documentElement.dataset.colorSampling === fieldId) delete document.documentElement.dataset.colorSampling
      if (!abort.signal.aborted) setSampling(false)
      controller.current = null
    }
  }
  return <>
    <Button id={id} type="button" variant="outline" className="min-h-11 w-full justify-start" aria-label={`Pilih ${label.toLowerCase()}, ${value}`}
      onClick={() => { choose(normalizeHex(value) ?? '#161616'); setSampleError(''); setOpen(true) }}>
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
            <InputGroupAddon align="inline-end">
              <InputGroupButton size="icon-sm" aria-label="Ambil warna dari layar" title={canSample ? 'Ambil warna dari layar (Esc untuk batal)' : undefined}
                disabled={!canSample || sampling} onClick={() => void pickScreen()}><Pipette /></InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
          {!valid && <FieldDescription id={fieldId + '-error'}>Gunakan 3 atau 6 digit HEX, misalnya #F5B33D.</FieldDescription>}
        </Field>
        {sampleError && <p role="status" className="text-xs text-muted-foreground">{sampleError}</p>}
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
