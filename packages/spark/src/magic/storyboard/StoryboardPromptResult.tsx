import { Check, Copy, Download } from "lucide-react";
import { Button } from "@evetry/ui/components/ui/button";
import { SparkPanel } from "@evetry/ui/mobile";
import { download } from "@evetry/core/projects";

export function PromptResult({
  title,
  prompt,
  onCopy,
  copied,
}: {
  title: string;
  prompt: string;
  onCopy: () => void;
  copied: boolean;
}) {
  return (
    <SparkPanel title={title}>
      <pre
        tabIndex={0}
        aria-label={title}
        className="max-h-96 overflow-y-auto whitespace-pre-wrap break-words text-sm"
      >
        {prompt}
      </pre>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={onCopy}>
          {copied ? (
            <Check data-icon="inline-start" />
          ) : (
            <Copy data-icon="inline-start" />
          )}
          {copied ? "Tersalin" : `Salin ${title.toLowerCase()}`}
        </Button>
        <Button
          variant="ghost"
          onClick={() =>
            download(
              new Blob([prompt], { type: "text/plain" }),
              `${title.toLowerCase().replaceAll(" ", "-")}.txt`,
            )
          }
        >
          <Download data-icon="inline-start" />
          Unduh TXT
        </Button>
      </div>
    </SparkPanel>
  );
}
