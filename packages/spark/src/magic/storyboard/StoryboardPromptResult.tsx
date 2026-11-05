import { Download } from "lucide-react";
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
}: {
  title: string;
  prompt: string;
  onCopy: () => void;
  onChange: (text: string) => void;
  copied: boolean;
}) {
  return (
    <SparkPanel title={title}>
      <PromptActions
        title={title}
        prompt={prompt}
        onChange={onChange}
        onCopy={onCopy}
        copied={copied}
      >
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
      </PromptActions>
    </SparkPanel>
  );
}
