import { useEffect, useMemo, useState } from "react";
import { Alert } from "@evetry/ui/components/ui/alert";
import { Button } from "@evetry/ui/components/ui/button";
import { Skeleton } from "@evetry/ui/components/ui/skeleton";
import { useMagicState } from "../../magic-state";
import { sourceSignature } from "../../source-signature";
import { WorkflowFooter } from "../../workflow";
import { PRESENTATION_DATA_VERSION } from "@evetry/core/product-presentation";
import { MODEL_PHOTO_LAYOUT_VERSION } from "@evetry/core/images/model-photo";
import { modelIdentityPrompt } from "../model-presets";
import { ENGLISH_IMAGE_TEXT_RULES } from "../engine/image-text";
import { BACKGROUND_FRAMING_RULE } from "../engine/background-framing";
import {
  generateFashionPrompt,
  validateFashionOutfit,
} from "../engine/fashion-prompt";
import {
  renderLookbookCanvas,
  LOOKBOOK_LAYOUT_VERSION,
} from "../engine/lookbook-sheet";
import type { GeneratedPromptResult } from "../engine/prompt-engine";
import type { ModelPersona, PromptMagicSettings, SlotState } from "../types";
import { CompositePreviewCard } from "./CompositePreviewCard";
import { PromptOutputCard } from "./PromptOutputCard";
import { slotReferencePhotos } from "../shared/product-reference-photos";

type SavedOutput = {
  imageUrl: string;
  prompt: GeneratedPromptResult;
  source: string;
};
type Result = SavedOutput & { canvas: HTMLCanvasElement };

export function MixMatchResult({
  slots,
  model,
  settings,
  onBackToEdit,
  onUse,
}: {
  slots: SlotState[];
  model: ModelPersona;
  settings: PromptMagicSettings;
  onBackToEdit: (step: number) => void;
  onUse?: (result: {
    prompt: string;
    sheet: string;
    model: ModelPersona;
  }) => void;
}) {
  // Keep the existing durable output key so older project results remain reusable.
  const [savedOutput, setSavedOutput] = useMagicState<SavedOutput | null>(
    "SummaryReviewStep.output",
    null,
  );
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const source = useMemo(
    () =>
      sourceSignature([
        slots.map((slot) => ({
          ...slot,
          product: slot.product ? { ...slot.product, photos: undefined } : null,
          selectedPhotos: slotReferencePhotos(slot),
        })),
        model,
        modelIdentityPrompt(model),
        MODEL_PHOTO_LAYOUT_VERSION,
        LOOKBOOK_LAYOUT_VERSION,
        PRESENTATION_DATA_VERSION,
        ENGLISH_IMAGE_TEXT_RULES,
        BACKGROUND_FRAMING_RULE,
        settings,
      ]),
    [slots, model, settings],
  );
  const validation = validateFashionOutfit(slots, model);
  const current = result?.source === source ? result : null;

  useEffect(() => {
    let cancelled = false;
    setError("");
    if (validateFashionOutfit(slots, model).length) return;
    const generate = async () => {
      try {
        const prompt = generateFashionPrompt(slots, settings);
        const canvas = await renderLookbookCanvas({ model, slots });
        const output = {
          prompt,
          imageUrl: canvas.toDataURL("image/png"),
          source,
        };
        if (!cancelled) {
          setResult({ ...output, canvas });
          setSavedOutput(output);
        }
      } catch (failure) {
        if (!cancelled)
          setError(
            failure instanceof Error
              ? failure.message
              : "Prompt dan referensi tidak dapat dibuat. Coba lagi.",
          );
      }
    };
    if (savedOutput?.source === source) {
      const image = new Image();
      image.onload = () => {
        if (cancelled) return;
        const canvas = document.createElement("canvas");
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        const context = canvas.getContext("2d");
        if (!context) {
          void generate();
          return;
        }
        context.drawImage(image, 0, 0);
        setResult({ ...savedOutput, canvas });
      };
      image.onerror = () => {
        if (!cancelled) void generate();
      };
      image.src = savedOutput.imageUrl;
    } else {
      void generate();
    }
    return () => {
      cancelled = true;
    };
  }, [source, retry]);

  return (
    <div className="flex min-w-0 flex-col gap-4">
      {validation.length > 0 ? (
        <Alert>{validation.join(" ")}</Alert>
      ) : error ? (
        <>
          <Alert>{error}</Alert>
          <Button
            variant="outline"
            onClick={() => setRetry((value) => value + 1)}
          >
            Coba lagi
          </Button>
        </>
      ) : current ? (
        <>
          {onUse && (
            <Button
              onClick={() =>
                onUse({
                  prompt: current.prompt.prompt,
                  sheet: current.imageUrl,
                  model,
                })
              }
            >
              Gunakan di Proyek
            </Button>
          )}
          <div className="grid items-start gap-4 lg:grid-cols-2">
            <CompositePreviewCard
              canvas={current.canvas}
              imageUrl={current.imageUrl}
            />
            <PromptOutputCard
              result={current.prompt}
              onChange={(prompt) => {
                const updated = { ...current, prompt };
                setResult(updated);
                setSavedOutput({
                  imageUrl: updated.imageUrl,
                  source: updated.source,
                  prompt,
                });
              }}
            />
          </div>
        </>
      ) : (
        <>
          <p role="status" className="text-sm text-muted-foreground">
            Menyiapkan prompt dan lembar referensi…
          </p>
          <Skeleton className="h-72 w-full" />
        </>
      )}
      {validation.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => onBackToEdit(0)}>
            Ubah produk
          </Button>
          <Button variant="outline" onClick={() => onBackToEdit(1)}>
            Ubah model
          </Button>
        </div>
      )}
      <WorkflowFooter onBack={() => onBackToEdit(2)} />
    </div>
  );
}
