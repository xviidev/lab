import { useId, useState, useRef } from 'react'
import type { CuratedProduct } from '@evetry/core/types'
import { PRODUCT_PHOTO_VIEWS, type ProductPhotoView } from '@evetry/core/product-presentation'
import { ArrowLeft, ArrowRight, ClipboardPaste, Expand, ImagePlus, RefreshCw, Star, Trash2 } from 'lucide-react'
import { Button } from '@evetry/ui/components/ui/button'
import { Badge } from '@evetry/ui/components/ui/badge'
import { Field, FieldGroup, FieldLabel } from '@evetry/ui/components/ui/field'
import { Input } from '@evetry/ui/components/ui/input'
import { RadioGroup, RadioGroupItem } from '@evetry/ui/components/ui/radio-group'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectGroup, SelectItem } from '@evetry/ui/components/ui/select'
import { Empty, EmptyHeader, EmptyTitle } from '@evetry/ui/components/ui/empty'
import { WorkspaceOverlay } from '@evetry/ui/components/workspace-overlay'
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from '@evetry/ui/components/ui/alert-dialog'
import { SparkUpload } from '@evetry/ui/mobile'
import { extractImageFilesFromClipboardEvent, readImageFilesFromClipboard } from '@evetry/ui/lib/clipboard'

type Photo = NonNullable<CuratedProduct['photos']>[number]

export function ProductPhotoGallery({ photos, busy, onChange, onUpload, onReplace }: {
  photos: Photo[]; busy: boolean; onChange: (photos: Photo[]) => void;
  onUpload: (files: File[]) => void; onReplace: (id: string, file: File) => void;
}) {
  const id = useId()
  const [selectedId, setSelectedId] = useState(photos[0]?.id ?? '')
  const [expanded, setExpanded] = useState(false)
  const [removeOpen, setRemoveOpen] = useState(false)
  const [dimensions, setDimensions] = useState<{ source: string; width: number; height: number } | null>(null)
  const replaceInput = useRef<HTMLInputElement>(null)
  const photo = photos.find(item => item.id === selectedId) ?? photos[0]
  const index = photos.findIndex(item => item.id === photo?.id)
  const update = (change: Partial<Photo>) => onChange(photos.map(item => item.id === photo.id ? { ...item, ...change } : item))
  const move = (offset: number) => {
    const next = [...photos], other = index + offset
    if (other < 0 || other >= next.length) return
    ;[next[index], next[other]] = [next[other], next[index]]
    onChange(next)
  }
  return <div
    className="flex min-w-0 flex-col gap-4 py-3"
    tabIndex={0}
    onPaste={async (event) => {
      if (busy) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      const files = await extractImageFilesFromClipboardEvent(event.nativeEvent);
      if (files.length) {
        event.preventDefault();
        if (photos.length >= 12) return;
        onUpload(files);
      }
    }}
  >
    {!photo ? <Empty><EmptyHeader><EmptyTitle>Belum ada foto</EmptyTitle></EmptyHeader></Empty> : <>
      <div className="flex items-center justify-between gap-2">
        <Badge variant="secondary">{index === 0 ? 'Foto utama' : `Foto ${index + 1}`}</Badge>
        <span className="text-xs text-muted-foreground">{photo.image.match(/^data:image\/([^;,]+)/)?.[1]?.toUpperCase() ?? 'Gambar'}{dimensions?.source === photo.image ? ` · ${dimensions.width} × ${dimensions.height}` : ''}</span>
      </div>
      <div className="product-photo-preview relative grid aspect-[4/3] w-full place-items-center overflow-hidden rounded-md border border-border">
        <img src={photo.image} alt={photo.label || `Foto ${index + 1}`} className="size-full min-h-0 min-w-0 object-contain"
          onLoad={event => setDimensions({ source: photo.image, width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight })} />
        <Button type="button" variant="outline" size="icon-sm" className="absolute right-2 bottom-2" aria-label="Perbesar foto" onClick={() => setExpanded(true)}><Expand /></Button>
      </div>
      <RadioGroup aria-label="Pilih foto produk" value={photo.id} onValueChange={value => { if (typeof value === 'string') setSelectedId(value) }} className="flex gap-2 overflow-x-auto pb-2">
        {photos.map((item, i) => <div key={item.id} className="w-20 shrink-0"><FieldLabel htmlFor={`${id}-photo-${i}`}>
          <Field orientation="vertical">
            <img src={item.image} alt="" className="product-photo-preview aspect-square w-full object-contain" />
            <span className="flex items-center gap-2"><RadioGroupItem id={`${id}-photo-${i}`} value={item.id} disabled={busy} aria-label={`Foto ${i + 1}${i === 0 ? ', utama' : ''}`} /><span className="text-xs">{i + 1}</span></span>
          </Field>
        </FieldLabel></div>)}
      </RadioGroup>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" disabled={busy || index === 0} onClick={() => onChange([photo, ...photos.filter(item => item.id !== photo.id)])}><Star data-icon="inline-start" />Jadikan utama</Button>
        <Button variant="outline" size="sm" disabled={busy} onClick={() => replaceInput.current?.click()}><RefreshCw data-icon="inline-start" />Ganti foto</Button>
        <Button
          variant="outline"
          size="sm"
          disabled={busy}
          title="Tempel gambar pengganti dari clipboard"
          onClick={async () => {
            try {
              const files = await readImageFilesFromClipboard();
              if (files[0]) onReplace(photo.id, files[0]);
            } catch {
              // ignore
            }
          }}
        >
          <ClipboardPaste data-icon="inline-start" />
          Tempel pengganti
        </Button>
        <div className="ml-auto flex gap-1">
        <Button variant="outline" size="icon-sm" disabled={busy || index === 0} aria-label="Geser foto ke kiri" onClick={() => move(-1)}><ArrowLeft /></Button>
        <Button variant="outline" size="icon-sm" disabled={busy || index === photos.length - 1} aria-label="Geser foto ke kanan" onClick={() => move(1)}><ArrowRight /></Button>
        <Button variant="ghost" size="icon-sm" disabled={busy} aria-label="Hapus foto terpilih" onClick={() => setRemoveOpen(true)}><Trash2 /></Button>
        </div>
      </div>
      <input ref={replaceInput} type="file" hidden disabled={busy} accept="image/png,image/jpeg,image/webp" aria-label="Ganti foto produk"
        onChange={event => { const file = event.target.files?.[0]; event.target.value = ''; if (file) onReplace(photo.id, file) }} />
      <FieldGroup>
        <Field><FieldLabel htmlFor={`${id}-label`}>Label foto</FieldLabel><Input id={`${id}-label`} value={photo.label} maxLength={300} disabled={busy} onChange={event => update({ label: event.target.value })} /></Field>
        <Field><FieldLabel htmlFor={`${id}-view`}>Tampak foto</FieldLabel>
          <Select items={PRODUCT_PHOTO_VIEWS} disabled={busy} value={photo.view ?? (index === 0 ? 'primary' : 'reference')} onValueChange={view => { if (view) update({ view: view as ProductPhotoView }) }}>
            <SelectTrigger id={`${id}-view`} className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectGroup>{PRODUCT_PHOTO_VIEWS.map(view => <SelectItem key={view.value} value={view.value}>{view.label}</SelectItem>)}</SelectGroup></SelectContent>
          </Select>
        </Field>
      </FieldGroup>
      <WorkspaceOverlay title={photo.label || 'Pratinjau foto'} open={expanded} onOpenChange={setExpanded}>
        <div className="product-photo-preview"><img src={photo.image} alt={photo.label} className="max-h-[65dvh] w-full object-contain" /></div>
      </WorkspaceOverlay>
      <AlertDialog open={removeOpen} onOpenChange={setRemoveOpen}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Hapus foto ini?</AlertDialogTitle><AlertDialogDescription>{photos.length === 1 ? 'Produk memerlukan foto sebelum bisa disimpan.' : index === 0 ? 'Foto berikutnya akan menjadi foto utama.' : 'Perubahan berlaku setelah produk disimpan.'}</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Batal</AlertDialogCancel><AlertDialogAction onClick={() => { onChange(photos.filter(item => item.id !== photo.id)); setRemoveOpen(false) }}>Hapus foto</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
    </>}
    <SparkUpload label="Tambah foto produk" description={`${photos.length}/12 foto · JPG, PNG, WEBP · Maks. 10 MB per foto`}
      accept="image/png,image/jpeg,image/webp" busy={busy || photos.length >= 12} onFiles={onUpload} icon={<ImagePlus />} />
  </div>
}
