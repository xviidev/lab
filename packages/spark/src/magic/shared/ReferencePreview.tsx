import { useState } from "react";
import { SparkActionRow, SparkSheet } from "@evetry/ui/mobile";

export function ReferencePreview({
  src,
  label,
}: {
  src: string;
  label: string;
}) {
  const [open, setOpen] = useState(false);
  const title = `Pratinjau ${label}`;
  return (
    <>
      <SparkActionRow
        label={title}
        description="Perbesar gambar"
        icon={<img src={src} alt="" />}
        expanded={open}
        onClick={() => setOpen(true)}
      />
      <SparkSheet open={open} onOpenChange={setOpen} title={title}>
        <img src={src} alt={label} className="h-auto w-full" />
      </SparkSheet>
    </>
  );
}
