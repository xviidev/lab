import { useEffect } from "react";
import { Plus } from "lucide-react";
import { loadReelAsset } from "@evetry/core/reel-storage";
import { AudioPreviewButton, useAudioPreview } from "@evetry/ui/components/audio-preview";
import { Button } from "@evetry/ui/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader } from "@evetry/ui/components/ui/empty";
import { soundEffects, type ProjectSoundEffect, type SoundEffect } from "../built-in-sound-effects";
import { useReel } from "../store/use-reel";

export function SoundEffects({ busy, query, uploaded, includeBuiltIn = true, onAdd }: {
  busy: boolean;
  query: string;
  uploaded: ProjectSoundEffect[];
  includeBuiltIn?: boolean;
  onAdd: (effect: SoundEffect | ProjectSoundEffect) => void;
}) {
  const preview = useAudioPreview();
  const { stop } = preview;
  const playing = useReel(state => state.playing);
  useEffect(() => { if (playing) stop(); }, [playing, stop]);

  const term = query.trim().toLowerCase();
  const effects = [
    ...uploaded.filter(asset => asset.name.toLowerCase().includes(term)),
    ...(includeBuiltIn ? soundEffects.filter(effect => effect.id.includes(term) || String(effect.number).includes(term)) : []),
  ];
  return (
    <>
      {effects.length ? (
        <ul aria-label="SFX" className="divide-y divide-border">
          {effects.map(effect => {
            const title = "url" in effect ? effect.title : effect.name;
            return (
              <li key={effect.id} className="flex items-center gap-2 py-1">
                <AudioPreviewButton title={title} active={preview.activeId === effect.id} onClick={() => {
                  useReel.getState().setPlaying(false);
                  preview.toggle(effect.id, "url" in effect ? effect.url : () => loadReelAsset(effect.id));
                }} />
                <span className="min-w-0 flex-1 truncate text-sm font-medium" title={title}>{title}</span>
                <Button variant="ghost" size="icon" disabled={busy} aria-label={`Tambahkan ${title} di posisi playhead`} onClick={() => {
                  stop();
                  onAdd(effect);
                }}>
                  <Plus aria-hidden="true" />
                </Button>
              </li>
            );
          })}
        </ul>
      ) : <Empty className="px-0 py-6"><EmptyHeader><EmptyDescription>{term ? "SFX tidak ditemukan." : "Belum ada SFX."}</EmptyDescription></EmptyHeader></Empty>}
      {preview.error && <p role="alert" className="text-sm text-destructive">{preview.error}</p>}
    </>
  );
}
