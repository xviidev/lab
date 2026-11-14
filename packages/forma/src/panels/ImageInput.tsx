import { useId, useRef, useState } from 'react';
import { ClipboardPaste, ImageIcon, UploadIcon } from 'lucide-react';
import { Button } from '@evetry/ui/components/ui/button';
import { Field, FieldLabel } from '@evetry/ui/components/ui/field';
import { Alert, AlertDescription } from '@evetry/ui/components/ui/alert';
import { Empty, EmptyHeader, EmptyTitle } from '@evetry/ui/components/ui/empty';
import { SelectionCard } from '@evetry/ui/components/workspace-panel';
import { SearchField } from '@evetry/ui/components/search-field';
import { WorkspaceOverlay } from '@evetry/ui/components/workspace-overlay';
import { readLocalImage } from '@evetry/ui/lib/local-image';
import {
  extractImageFilesFromClipboardEvent,
  readImageFilesFromClipboard,
} from '@evetry/ui/lib/clipboard';
import { useStudio } from '../studio-context';

/** Choose for the invoking field; never navigate away or write page.image implicitly. */
export function ImageInput({ label, value, onChange }: {
  label: string; value: string; onChange: (image: string) => void;
}) {
  const id = useId();
  const { localAssets, onlineAssets, setLocalAssets } = useStudio();
  const upload = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const assets = [...new Map([
    ...(value ? [{ image: value, name: 'Foto saat ini' }] : []),
    ...localAssets.map(asset => ({ image: asset.image, name: asset.name })),
    ...onlineAssets.map(asset => ({ image: asset.url, name: asset.name })),
  ].map(asset => [asset.image, asset])).values()];
  const candidates = assets.filter(asset => asset.name.toLocaleLowerCase('id').includes(query.toLocaleLowerCase('id')));
  const choose = (image: string) => { onChange(image); setOpen(false); };
  const uploadFile = async (file: File) => {
    setBusy(true); setError('');
    try {
      const image = await readLocalImage(file);
      setLocalAssets(previous => [{ id: crypto.randomUUID(), name: file.name, image }, ...previous].slice(0, 16));
      choose(image);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Foto tidak dapat dibuka.'); }
    finally { setBusy(false); }
  };
  return <Field>
    <FieldLabel htmlFor={id}>{label}</FieldLabel>
    <SelectionCard id={id} selected={false} aria-label={`${value ? 'Ganti' : 'Pilih'} ${label}`} onClick={() => { setQuery(''); setError(''); setOpen(true); }}>
      {value ? <img src={value} alt="" className="product-photo-preview size-14 shrink-0 object-contain" /> : <ImageIcon />}
      <span>{value ? 'Ganti foto' : 'Pilih foto'}</span>
    </SelectionCard>
    <WorkspaceOverlay open={open} onOpenChange={next => { if (!busy) setOpen(next); }} title={`Pilih ${label.toLocaleLowerCase('id')}`}
      toolbar={<div className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-2">
          <Button disabled={busy} onClick={() => upload.current?.click()}><UploadIcon data-icon="inline-start" />{busy ? 'Memproses foto…' : 'Unggah dari perangkat'}</Button>
          <Button variant="outline" disabled={busy} onClick={async () => {
            try {
              const files = await readImageFilesFromClipboard();
              if (files[0]) void uploadFile(files[0]);
            } catch (err) {
              setError(err instanceof Error ? err.message : 'Gagal membaca clipboard.');
            }
          }}><ClipboardPaste data-icon="inline-start" />Tempel foto</Button>
        </div>
        <SearchField label="Cari foto" value={query} onChange={event => setQuery(event.target.value)} />
      </div>}>
      <div
        onPaste={async (event) => {
          if (busy) return;
          const target = event.target as HTMLElement | null;
          if (target && target.tagName === 'INPUT' && event.clipboardData?.getData('text/plain')) return;
          const files = await extractImageFilesFromClipboardEvent(event.nativeEvent);
          if (files[0]) {
            event.preventDefault();
            void uploadFile(files[0]);
          }
        }}
      >
        <input ref={upload} type="file" hidden accept="image/png,image/jpeg,image/webp" aria-label={`Unggah ${label}`} disabled={busy}
          onChange={event => { const file = event.target.files?.[0]; event.target.value = ''; if (file) void uploadFile(file); }} />
        {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {candidates.map(asset => <SelectionCard key={asset.image} layout="tile" selected={asset.image === value} disabled={busy} aria-label={`Gunakan ${asset.name}`} onClick={() => choose(asset.image)}>
            <img src={asset.image} alt="" className="product-photo-preview aspect-square w-full object-contain" />
            <span className="w-full truncate text-xs">{asset.name}</span>
          </SelectionCard>)}
        </div>
        {!candidates.length && <Empty><EmptyHeader><EmptyTitle>{query ? 'Foto tidak ditemukan' : 'Belum ada foto'}</EmptyTitle></EmptyHeader></Empty>}
      </div>
    </WorkspaceOverlay>
  </Field>;
}
