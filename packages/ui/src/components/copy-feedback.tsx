import { Check, Copy } from "lucide-react";

export function CopyFeedback({
  copied,
  label,
}: {
  copied: boolean;
  label: string;
}) {
  return (
    <>
      {copied ? (
        <Check
          data-icon="inline-start"
          className="motion-safe:animate-in motion-safe:zoom-in-75 motion-safe:duration-150"
        />
      ) : (
        <Copy data-icon="inline-start" />
      )}
      <span role="status">{copied ? "Tersalin" : label}</span>
    </>
  );
}
