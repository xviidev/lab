import { useState } from "react";
import type { GeneratedPromptResult } from "../engine/prompt-engine";
import { Alert } from "@evetry/ui/components/ui/alert";
import {
  CheckIcon,
  CopyIcon,
  SparklesIcon,
  ShieldAlertIcon,
} from "lucide-react";
import { Button } from "@evetry/ui/components/ui/button";
import { Badge } from "@evetry/ui/components/ui/badge";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@evetry/ui/components/ui/card";

interface PromptOutputCardProps {
  result: GeneratedPromptResult;
}

export function PromptOutputCard({ result }: PromptOutputCardProps) {
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [copiedNegative, setCopiedNegative] = useState(false);

  const [copyError, setCopyError] = useState("");

  const copyText = async (text: string, negative = false) => {
    try {
      setCopyError("");
      await navigator.clipboard.writeText(text);
      if (negative) {
        setCopiedNegative(true);
        setTimeout(() => setCopiedNegative(false), 2000);
      } else {
        setCopiedPrompt(true);
        setTimeout(() => setCopiedPrompt(false), 2000);
      }
    } catch {
      setCopyError(
        "Teks tidak dapat disalin otomatis. Pilih teks prompt, lalu salin secara manual.",
      );
    }
  };

  const renderHighlightedPrompt = (promptText: string) => {
    const paramMatch = promptText.match(/(--\w+[\s\w.:]*)+$/);
    if (paramMatch && paramMatch.index !== undefined) {
      const mainText = promptText.slice(0, paramMatch.index);
      const params = promptText.slice(paramMatch.index);
      return (
        <>
          <span>{mainText}</span>
          <Badge variant="secondary" className="mt-1 whitespace-pre-wrap">
            {params}
          </Badge>
        </>
      );
    }
    return promptText;
  };

  return (
    <Card size="sm">
      <CardHeader className="flex flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted text-foreground">
            <SparklesIcon className="h-4 w-4 text-primary" />
          </div>
          <div>
            <CardTitle>Teks Prompt AI</CardTitle>
            <CardDescription className="text-xs">
              Untuk {result.engine}. Sertakan lembar referensi bersama teks ini.
            </CardDescription>
          </div>
        </div>
        <Badge variant="secondary">{result.engine}</Badge>
      </CardHeader>

      <CardContent className="flex flex-col gap-3">
        {copyError && <Alert>{copyError}</Alert>}
        {/* Outfit Summary Pills */}
        {result.outfitSummary.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-semibold uppercase text-muted-foreground">
              Paduan:
            </span>
            {result.outfitSummary.map((item) => (
              <Badge key={item} variant="secondary">
                {item}
              </Badge>
            ))}
          </div>
        )}

        {/* Prompt Container */}
        <div className="rounded-xl border border-border bg-muted/30 p-3.5">
          <div className="max-h-52 overflow-y-auto whitespace-pre-wrap text-xs leading-relaxed text-foreground select-all font-sans">
            {renderHighlightedPrompt(result.prompt)}
          </div>

          <div className="mt-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 border-t border-border pt-2.5">
            <span className="text-[10px] text-muted-foreground font-mono text-center sm:text-left">
              {result.prompt.length} karakter • {result.aspectRatio}
            </span>
            <Button
              type="button"
              size="sm"
              onClick={() => void copyText(result.prompt)}
              className="h-9 gap-1.5 text-xs px-3 w-full sm:w-auto"
            >
              {copiedPrompt ? (
                <>
                  <CheckIcon data-icon="inline-start" />
                  <span>Tersalin!</span>
                </>
              ) : (
                <>
                  <CopyIcon className="h-3.5 w-3.5" />
                  <span>Salin Teks Prompt</span>
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Negative Prompt for Stable Diffusion */}
        {result.negativePrompt && (
          <div className="rounded-xl border border-border bg-muted/20 p-3">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <ShieldAlertIcon className="h-3.5 w-3.5 text-destructive" />
                Negative Prompt
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void copyText(result.negativePrompt!, true)}
                className="h-7 text-xs px-2.5"
              >
                {copiedNegative ? (
                  <>
                    <CheckIcon data-icon="inline-start" />
                    <span>Tersalin</span>
                  </>
                ) : (
                  <>
                    <CopyIcon className="h-3 w-3 mr-1" />
                    <span>Salin</span>
                  </>
                )}
              </Button>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
              {result.negativePrompt}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
