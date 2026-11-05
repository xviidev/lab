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
    <p className="text-xs text-muted-foreground">{hasPrevious ? "Klip selalu tersambung. Transisi menumpangkan kedua video." : "Pilih sambungan antarklip di timeline."}</p>
    <Button disabled={!hasPrevious} onClick={() => {
      if (!clip || !track) return;
      useReel.getState().setPlaying(false);
      useReel.getState().setTransition(track.id, clip.id, kind === "none" ? null : { kind, duration });
      const next = useReel.getState().project?.tracks.find(item => item.id === track.id)?.clips.find(item => item.id === clip.id);
      if (next) useReel.getState().setPlayhead(next.start);
    }}>Terapkan transisi</Button>
    {current && <p className="text-xs text-muted-foreground">Tumpang tindih {current.duration.toFixed(2)} dtk</p>}
  </>;
}
