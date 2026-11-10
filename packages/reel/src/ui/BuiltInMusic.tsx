import { useEffect } from "react";
import { Plus } from "lucide-react";
import { builtInMusic } from "@evetry/core/storyboard-music";
import { AudioPreviewButton, useAudioPreview } from "@evetry/ui/components/audio-preview";
import { Button } from "@evetry/ui/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader } from "@evetry/ui/components/ui/empty";
import { useReel } from "../store/use-reel";

type Track = (typeof builtInMusic)[number];

export function BuiltInMusic({ query, busy, onAdd }: {
  query: string;
  busy: boolean;
  onAdd: (track: Track) => void;
}) {
  const preview = useAudioPreview();
  const { stop } = preview;
  const playing = useReel((state) => state.playing);
  useEffect(() => { if (playing) stop(); }, [playing, stop]);
  const term = query.trim().toLocaleLowerCase("id-ID");
  const tracks = builtInMusic.filter((track) =>
    `${track.templateTitle} ${track.musicTitle}`.toLocaleLowerCase("id-ID").includes(term),
  );

  return (
    <>
      {tracks.length ? (
        <ul aria-label="Musik Storyboard" className="divide-y divide-border">
          {tracks.map((track) => (
            <li key={track.id} className="flex items-center gap-2 py-2">
              <AudioPreviewButton
                title={track.musicTitle}
                active={preview.activeId === track.id}
                onClick={() => {
                  useReel.getState().setPlaying(false);
                  preview.toggle(track.id, track.url);
                }}
              />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{track.musicTitle}</p>
                <p className="text-xs text-muted-foreground">
                  {track.templateTitle} · {track.duration.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} dtk
                </p>
              </div>
              <Button variant="ghost" size="icon" disabled={busy} aria-label={`Impor ${track.musicTitle} ke pustaka`} onClick={() => {
                stop();
                onAdd(track);
              }}>
                <Plus aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      ) : <Empty><EmptyHeader><EmptyDescription>Musik tidak ditemukan.</EmptyDescription></EmptyHeader></Empty>}
      {preview.error && <p role="alert" className="text-sm text-destructive">{preview.error}</p>}
    </>
  );
}
