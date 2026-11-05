import { useEffect, useId, useState } from "react";
import { Field, FieldLabel } from "@evetry/ui/components/ui/field";
import { Input } from "@evetry/ui/components/ui/input";

export function NumberField({ label, value, onChange, min, max, step = 1 }: {
  label: string; value: number; onChange: (value: number) => void; min?: number; max?: number; step?: number;
}) {
  const id = useId(), [draft, setDraft] = useState(String(Number(value.toFixed(4))));
  useEffect(() => setDraft(String(Number(value.toFixed(4)))), [value]);
  const commit = () => {
    const next = draft.trim() ? Number(draft) : NaN;
    if (!Number.isFinite(next)) { setDraft(String(Number(value.toFixed(4)))); return; }
    const valid = Math.min(max ?? Infinity, Math.max(min ?? -Infinity, next));
    if (valid !== value) onChange(valid);
    setDraft(String(Number(valid.toFixed(4))));
  };
  return <Field><FieldLabel htmlFor={id}>{label}</FieldLabel>
    <Input id={id} type="number" min={min} max={max} step={step} value={draft}
      onChange={event => setDraft(event.target.value)} onBlur={commit}
      onKeyDown={event => { if (event.key === "Enter") event.currentTarget.blur(); }} />
  </Field>;
}
