import { useState } from "react";
import type { GeneratedPromptResult } from "../engine/prompt-engine";
import { Alert } from "@evetry/ui/components/ui/alert";
import { Badge } from "@evetry/ui/components/ui/badge";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@evetry/ui/components/ui/card";
import { PromptActions } from "../shared/PromptActions";

export function PromptOutputCard({
  result,
  onChange,
}: {
  result: GeneratedPromptResult;
  onChange: (result: GeneratedPromptResult) => void;
}) {
  const [copied, setCopied] = useState("");
  const [error, setError] = useState("");
  const copy = async (text: string, key: string) => {
    try {
      setError("");
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(""), 2000);
    } catch {
      setError(
        "Tidak dapat menyalin. Buka Edit untuk menyalin teks secara manual.",
      );
    }
  };
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>Prompt Mix & Match</CardTitle>
        <CardDescription>
          {result.engine} · {result.aspectRatio}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {error && <Alert>{error}</Alert>}
        <PromptActions
          title="Prompt Mix & Match"
          prompt={result.prompt}
          onChange={(prompt) => onChange({ ...result, prompt })}
          onCopy={() => void copy(result.prompt, "prompt")}
          copied={copied === "prompt"}
          enhance
        />
        {result.outfitSummary.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {result.outfitSummary.map((item) => (
              <Badge key={item} variant="secondary">
                {item}
              </Badge>
            ))}
          </div>
        )}
        {result.negativePrompt && (
          <section className="flex flex-col gap-2" aria-label="Negative prompt">
            <h3 className="text-sm font-medium">Negative prompt</h3>
            <PromptActions
              title="Negative prompt"
              prompt={result.negativePrompt}
              onChange={(negativePrompt) =>
                onChange({ ...result, negativePrompt })
              }
              onCopy={() => void copy(result.negativePrompt!, "negative")}
              copied={copied === "negative"}
            />
          </section>
        )}
      </CardContent>
    </Card>
  );
}
