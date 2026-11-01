import { useRef } from 'react'
import { BoldIcon, ItalicIcon, HighlighterIcon, ListIcon } from 'lucide-react'
import { InputGroup, InputGroupTextarea, InputGroupAddon, InputGroupButton } from '@evetry/ui/components/ui/input-group'
import { formatSelection, type TextFormat } from '../templates/formatted-text'

const tools = [
  { format: 'highlight', label: 'Sorot teks', icon: HighlighterIcon },
  { format: 'bold', label: 'Tebal', icon: BoldIcon },
  { format: 'italic', label: 'Miring', icon: ItalicIcon },
  { format: 'list', label: 'Daftar', icon: ListIcon },
] as const

export function FormattedTextarea({ id, value, formats, onChange, rows, maxLength, placeholder }: {
  id: string; value: string; formats: readonly TextFormat[]; onChange: (value: string) => void;
  rows?: number; maxLength?: number; placeholder?: string;
}) {
  const ref = useRef<HTMLTextAreaElement>(null)
  const apply = (format: TextFormat) => {
    const field = ref.current
    if (!field || !formats.includes(format)) return
    const result = formatSelection(value, field.selectionStart, field.selectionEnd, format)
    if (maxLength && result.text.length > maxLength) return
    onChange(result.text)
    requestAnimationFrame(() => { field.focus(); field.setSelectionRange(result.start, result.end) })
  }
  return <InputGroup>
    <InputGroupTextarea id={id} ref={ref} value={value} rows={rows ?? 3} maxLength={maxLength} placeholder={placeholder}
      onChange={event => onChange(event.target.value)}
      onKeyDown={event => {
        if (!(event.ctrlKey || event.metaKey) || event.altKey) return
        const format = event.key.toLowerCase() === 'b' ? 'bold' : event.key.toLowerCase() === 'i' ? 'italic' : undefined
        if (format && formats.includes(format)) { event.preventDefault(); apply(format) }
      }} />
    {formats.length > 0 && <InputGroupAddon align="block-end" role="group" aria-label="Format teks">
      {tools.filter(tool => formats.includes(tool.format)).map(({ format, label, icon: Icon }) =>
        <InputGroupButton key={format} type="button" variant="ghost" size="xs" aria-label={label} title={label}
          onMouseDown={event => event.preventDefault()} onClick={() => apply(format)}>
          <Icon data-icon="inline-start" />{label}
        </InputGroupButton>)}
    </InputGroupAddon>}
  </InputGroup>
}
