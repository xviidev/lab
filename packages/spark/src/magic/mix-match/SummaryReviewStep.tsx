import { Alert } from "@evetry/ui/components/ui/alert";
import { Badge } from "@evetry/ui/components/ui/badge";
import { Button } from "@evetry/ui/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@evetry/ui/components/ui/card";
import { SparklesIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useMagicState } from "../../magic-state";
import { sourceSignature } from "../../source-signature";
import { modelIdentityPrompt } from "../model-presets";
import { WorkflowFooter } from "../../workflow";
import {
  generateFashionPrompt,
  validateFashionOutfit,
} from "../engine/fashion-prompt";
import { renderLookbookCanvas } from "../engine/lookbook-sheet";
import type { GeneratedPromptResult } from "../engine/prompt-engine";
import type { ModelPersona, PromptMagicSettings, SlotState } from "../types";
import { CompositePreviewCard } from "./CompositePreviewCard";
import { PromptOutputCard } from "./PromptOutputCard";
import {
  ENGINE_LABELS,
  LIGHTING_OPTIONS,
  POSE_OPTIONS,
  SETTINGS_OPTIONS,
  SHOT_OPTIONS,
  optionLabel,
} from "./SettingsPanel";

interface SummaryReviewStepProps {
  slots: SlotState[];
  model: ModelPersona;
  settings: PromptMagicSettings;
  onBackToEdit: (step: number) => void;
  onUse?: (result: {
    prompt: string;
    sheet: string;
    model: ModelPersona;
  }) => void;
}

export function SummaryReviewStep({
  slots,
  model,
  settings,
  onBackToEdit,
  onUse,
}: SummaryReviewStepProps) {
  const [result, setResult] = useState<{
    canvas: HTMLCanvasElement;
    imageUrl: string;
    prompt: GeneratedPromptResult;
  } | null>(null);
  const [savedOutput, setSavedOutput] = useMagicState<{
    imageUrl: string;
    prompt: GeneratedPromptResult;
    source: string;
  } | null>("SummaryReviewStep.output", null);
  const source = useMemo(
    () =>
      sourceSignature([
        slots.map((slot) => ({
          ...slot,
          product: slot.product ? { ...slot.product, photos: undefined } : null,
        })),
        model,
        modelIdentityPrompt(model),
        settings,
      ]),
    [slots, model, settings],
  );
  useEffect(() => {
    if (!savedOutput || savedOutput.source !== source) {
      setResult(null);
      return;
    }
    let cancelled = false;
    const image = new Image();
    image.onload = () => {
      if (cancelled) return;
      const canvas = document.createElement("canvas");
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const context = canvas.getContext("2d");
      if (!context) return;
      context.drawImage(image, 0, 0);
      setResult({
        canvas,
        imageUrl: savedOutput.imageUrl,
        prompt: savedOutput.prompt,
      });
    };
    image.src = savedOutput.imageUrl;
    return () => {
      cancelled = true;
    };
  }, [savedOutput, source]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState("");
  const errors = validateFashionOutfit(slots, model);
  const filled = slots.filter((slot) => slot.product);
  const generate = async () => {
    if (errors.length || isGenerating) return;
    setError("");
    setIsGenerating(true);
    try {
      const prompt = generateFashionPrompt(slots, settings);
      const canvas = await renderLookbookCanvas({ model, slots });
      setSavedOutput({
        imageUrl: canvas.toDataURL("image/png"),
        prompt,
        source,
      });
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Lembar referensi tidak dapat dibuat. Coba lagi.",
      );
    } finally {
      setIsGenerating(false);
    }
  };
  const scene = [
    ["Aplikasi AI", ENGINE_LABELS[settings.engine]],
    ["Rasio Foto", settings.aspectRatio],
    ["Komposisi", optionLabel(SHOT_OPTIONS, settings.shotType)],
    ["Latar", optionLabel(SETTINGS_OPTIONS, settings.setting)],
    ["Pose", optionLabel(POSE_OPTIONS, settings.pose)],
    ["Pencahayaan", optionLabel(LIGHTING_OPTIONS, settings.lighting)],
  ];
  return (
    <div className="flex flex-col gap-4">
      <Card size="sm" className="shadow-none">
        <CardHeader>
          <CardTitle>Langkah 4: Ringkasan & Hasil</CardTitle>
          <CardDescription>
            Periksa produk dan arahan styling sebelum menyiapkan referensi untuk
            aplikasi AI.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold">
              Pakaian Terpilih ({filled.length})
            </h3>
            <Button
              variant="ghost"
              size="sm"
              disabled={isGenerating}
              onClick={() => onBackToEdit(0)}
            >
              Ubah Pakaian
            </Button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {filled.map((slot, index) => (
              <div
                key={slot.slotId}
                className="flex items-start gap-3 rounded-lg border border-border p-3"
              >
                <img
                  src={slot.product!.imageUrl}
                  alt={slot.product!.title}
                  className="size-16 shrink-0 rounded-md object-contain"
                />
                <div className="flex min-w-0 flex-col gap-1">
                  <p className="text-xs text-muted-foreground">
                    #{index + 1} {slot.slotLabel}
                  </p>
                  <p className="text-sm font-medium">{slot.product!.title}</p>
                  {slot.visualDetails && (
                    <p className="text-xs text-muted-foreground">
                      Detail: {slot.visualDetails}
                    </p>
                  )}
                  {slot.stylingNote && (
                    <p className="text-xs text-muted-foreground">
                      Pemakaian: {slot.stylingNote}
                    </p>
                  )}
                  {slot.garmentJson && (
                    <Badge variant="outline" className="self-start">
                      Atribut JSON diisi
                    </Badge>
                  )}
                </div>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold">Model Referensi</h3>
            <Button
              variant="ghost"
              size="sm"
              disabled={isGenerating}
              onClick={() => onBackToEdit(1)}
            >
              Ubah Model
            </Button>
          </div>
          <div className="flex items-center gap-3">
            {model.sourceType !== "external" && model.imageUrl && (
              <img
                src={model.imageUrl}
                alt={model.name}
                className="size-16 rounded-md object-contain"
              />
            )}
            <div>
              <p className="text-sm font-medium">
                {model.sourceType === "external" ? "Tanpa model" : model.name}
              </p>
              <p className="text-xs text-muted-foreground">
                {model.sourceType === "external"
                  ? "Lembar hanya berisi produk, tanpa referensi identitas model."
                  : "Identitas mengikuti gambar model referensi."}
              </p>
            </div>
          </div>
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold">Pengaturan Foto</h3>
            <Button
              variant="ghost"
              size="sm"
              disabled={isGenerating}
              onClick={() => onBackToEdit(2)}
            >
              Ubah Pengaturan
            </Button>
          </div>
          <dl className="grid gap-3 sm:grid-cols-2">
            {scene.map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="text-sm">{value}</dd>
              </div>
            ))}
          </dl>
          {settings.customNote && (
            <p className="text-sm">Catatan: {settings.customNote}</p>
          )}
          {errors.length > 0 && <Alert>{errors.join(" ")}</Alert>}
          {error && <Alert>{error}</Alert>}
        </CardContent>
        <WorkflowFooter
          onBack={() => onBackToEdit(2)}
          onNext={() => void generate()}
          busy={isGenerating}
          nextDisabled={errors.length > 0 || !!result}
          nextLabel={
            result ? "Hasil siap" : error ? "Coba lagi" : "Buat prompt"
          }
          icon={<SparklesIcon data-icon="inline-start" />}
        />
      </Card>
      {result && (
        <div className="flex flex-col gap-3">
          {onUse && (
            <Button
              onClick={() =>
                onUse({
                  prompt: result.prompt.prompt,
                  sheet: result.imageUrl,
                  model,
                })
              }
            >
              Gunakan di Proyek
            </Button>
          )}
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold">Prompt & Lembar Referensi</h3>
            <Badge variant="secondary">Siap Digunakan</Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            Unggah lembar referensi dan tempel prompt di aplikasi AI untuk
            membuat foto lookbook.
          </p>
          <div className="grid items-start gap-4 lg:grid-cols-2">
            <CompositePreviewCard
              canvas={result.canvas}
              imageUrl={result.imageUrl}
            />
            <PromptOutputCard result={result.prompt} />
          </div>
        </div>
      )}
    </div>
  );
}
