import { useEffect, useId, useState } from "react";
import { Button } from "@evetry/ui/components/ui/button";
import { Field, FieldLabel, FieldSet, FieldLegend } from "@evetry/ui/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@evetry/ui/components/ui/radio-group";
import { useMediaQuery } from "@evetry/ui/hooks/use-media-query";
import { sortedClips, type ReelClip, type ReelTrack, type ReelTransition } from "@evetry/core/reel-document";
import { useReel } from "../store/use-reel";
import { NumberField } from "@evetry/ui/components/number-field";
import { incomingTransition } from "../engine/transitions";
import { transitionPresets, defaultTransitionDuration } from "../engine/transition-visual";

const gifs = import.meta.glob<string>("../assets/transitions/*.gif", { eager: true, query: "?url", import: "default" });
const posters = import.meta.glob<string>("../assets/transitions/*.webp", { eager: true, query: "?url", import: "default" });

export function TransitionsPanel({ clip, track }: { clip?: ReelClip; track?: ReelTrack }) {
  const id = useId(), [kind, setKind] = useState<ReelTransition["kind"] | "none">("none"), [duration, setDuration] = useState(0.5);
  const [hovered, setHovered] = useState<string | null>(null);
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  useEffect(() => { setKind(clip?.transitionIn?.kind ?? "none"); setDuration(clip?.transitionIn?.duration ?? 0.5); }, [clip?.id, clip?.transitionIn]);
  const hasPrevious = !!clip && track?.kind === "video" && sortedClips(track).findIndex(item => item.id === clip.id) > 0;
  const current = clip && track ? incomingTransition(track, clip) : null;
  const cutCount = track?.kind === "video" ? Math.max(0, track.clips.length - 1) : 0;

  function apply(all: boolean) {
    if (!track) return;
    const store = useReel.getState();
    const transition = kind === "none" ? null : { kind, duration };
    store.setPlaying(false);
    if (all) store.setAllTransitions(track.id, transition);
    else if (clip) store.setTransition(track.id, clip.id, transition);
    const updated = useReel.getState().project?.tracks.find((item) => item.id === track.id);
    if (!updated) return;
    const preview = all ? sortedClips(updated)[1] : updated.clips.find((item) => item.id === clip?.id);
    if (preview) store.setPlayhead(preview.start);
  }
  return <>
    <FieldSet><FieldLegend id={`${id}-kind`} variant="label">Jenis transisi</FieldLegend>
      <RadioGroup aria-labelledby={`${id}-kind`} value={kind} className="grid max-h-[42dvh] grid-cols-2 gap-2 overflow-y-auto overscroll-contain p-1"
        onValueChange={value => { if (transitionPresets.some(item => item.id === value)) { const next = value as typeof kind; setKind(next); setDuration(defaultTransitionDuration(next)); } }}>
        {transitionPresets.map(({ id: value, label }) => {
          const animated = !reducedMotion && (hovered === value || hovered === null && kind === value);
          return <FieldLabel key={value} htmlFor={`${id}-${value}`} onMouseEnter={() => setHovered(value)} onMouseLeave={() => setHovered(null)}>
            <Field>
              <img src={animated ? gifs[`../assets/transitions/${value}.gif`] : posters[`../assets/transitions/${value}.webp`]}
                alt="" aria-hidden="true" loading="lazy" decoding="async" width={192} height={108} className="aspect-video w-full rounded-sm object-cover" draggable={false} />
              <div className="flex items-center gap-2"><RadioGroupItem id={`${id}-${value}`} value={value} aria-label={label}
                onFocus={() => setHovered(value)} onBlur={() => setHovered(null)} /><span className="text-xs">{label}</span></div>
            </Field>
          </FieldLabel>;
        })}
      </RadioGroup></FieldSet>
    {kind !== "none" && <NumberField label="Durasi transisi (detik)" value={duration} min={0.05} max={3} step={0.01} onChange={setDuration} />}
    <p className="text-xs text-muted-foreground">
      {cutCount ? `${cutCount} sambungan video. Transisi bertumpuk memperpendek timeline.` : "Tambahkan minimal dua klip video."}
    </p>
    <div className="flex flex-wrap gap-2">
      <Button disabled={!hasPrevious} onClick={() => apply(false)}>Terapkan transisi</Button>
      <Button variant="outline" disabled={!cutCount} onClick={() => apply(true)}>Terapkan ke semua</Button>
    </div>
    {current && <p className="text-xs text-muted-foreground">Tumpang tindih {current.duration.toFixed(2)} dtk</p>}
  </>;
}
