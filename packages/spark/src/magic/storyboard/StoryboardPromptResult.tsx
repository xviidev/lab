import { Download, Image, Video } from "lucide-react";
import { Button } from "@evetry/ui/components/ui/button";
import { SparkPanel } from "@evetry/ui/mobile";
import { PromptActions } from "../shared/PromptActions";
import { download } from "@evetry/core/projects";

export function PromptResult({
  title,
  prompt,
  onCopy,
  onChange,
  copied,
  compact = false,
  downloadable = true,
  kind,
}: {
  title: string;
  prompt: string;
  onCopy: () => void;
  onChange: (text: string) => void;
  copied: boolean;
  compact?: boolean;
  downloadable?: boolean;
  kind?: "image" | "video";
}) {
  const Icon = kind === "video" ? Video : Image;
  const actions = (
    <PromptActions
      title={title}
      prompt={prompt}
      onChange={onChange}
      onCopy={onCopy}
      copied={copied}
      iconOnlyEdit={compact}
      enhance
      enhanceKind={kind === "video" ? "storyboard-video" : "prompt"}
    >
      {downloadable && <Button
        variant="ghost"
        size={compact ? "icon" : "default"}
        title={compact ? "Unduh TXT" : undefined}
        aria-label={`Unduh ${title.toLowerCase()} sebagai TXT`}
        onClick={() =>
          download(
            new Blob([prompt], { type: "text/plain" }),
            `${title.toLowerCase().replaceAll(" ", "-")}.txt`,
          )
        }
      >
        <Download data-icon="inline-start" />
        {!compact && "Unduh TXT"}
      </Button>}
    </PromptActions>
  );
  if (compact) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0">
        <h4 className="flex items-center gap-2 text-sm font-medium">
          {kind && (
            <Icon aria-hidden="true" className="size-4 text-muted-foreground" />
          )}
          {title}
        </h4>
        {actions}
      </div>
    );
  }
  return <SparkPanel title={title}>{actions}</SparkPanel>;
}
