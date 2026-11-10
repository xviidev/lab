import { builtInMusic } from "@evetry/core/storyboard-music";
import { AudioPreviewButton, useAudioPreview } from "@evetry/ui/components/audio-preview";

export function StoryboardMusicPreview({ templateId }: { templateId: string }) {
  const track = builtInMusic.find((item) => item.id === templateId);
  const preview = useAudioPreview();
  if (!track) return null;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-3">
        <AudioPreviewButton
          title={track.musicTitle}
          active={preview.activeId === track.id}
          onClick={() => preview.toggle(track.id, track.url)}
        />
        <div className="min-w-0">
          <p className="text-sm font-medium">{track.musicTitle}</p>
          <p className="text-xs text-muted-foreground">
            {track.duration.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} dtk · {"source" in track ? "Durasi asli" : "Lompat 0,28 dtk di Reel"}
          </p>
        </div>
      </div>
      {preview.error && <p role="alert" className="text-sm text-destructive">{preview.error}</p>}
    </div>
  );
}
