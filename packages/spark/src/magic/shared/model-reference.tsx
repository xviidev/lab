import { useEffect, useState } from "react";
import { composeModelPhoto } from "@evetry/core/images/model-photo";
import type { ModelPersona } from "../types";
import { currentModel, modelDescriptionInfo } from "../model-presets";

export function useModelReference(supplied: ModelPersona) {
  const model = currentModel(supplied);
  const imageUrl = model.sourceType === "external" ? null : model.imageUrl;
  const portraitUrl =
    model.sourceType === "external" ? undefined : model.portraitUrl;
  const desc = modelDescriptionInfo(model);
  const descText = desc.sections.map((s) => `${s.label} ${s.text}`).join(" ");
  const key = JSON.stringify([imageUrl, portraitUrl, descText]);
  const [result, setResult] = useState({
    key: "",
    imageUrl: null as string | null,
    error: "",
  });
  useEffect(() => {
    if (!imageUrl || !portraitUrl) return;
    let cancelled = false;
    void composeModelPhoto({
      imageUrl,
      portraitUrl,
      name: model.name,
      description: descText,
    }).then(
      (combined) => {
        if (!cancelled) setResult({ key, imageUrl: combined, error: "" });
      },
      (error) => {
        if (!cancelled)
          setResult({
            key,
            imageUrl: null,
            error:
              error instanceof Error
                ? error.message
                : "Referensi model tidak dapat dibuat.",
          });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [key, imageUrl, portraitUrl]);
  if (!imageUrl || !portraitUrl) return { imageUrl, error: "", busy: false };
  if (result.key !== key) return { imageUrl: null, error: "", busy: true };
  return { imageUrl: result.imageUrl, error: result.error, busy: false };
}
