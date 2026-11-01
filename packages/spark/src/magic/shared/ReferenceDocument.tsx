import { useEffect, useState } from "react";
import { Alert } from "@evetry/ui/components/ui/alert";
import { sourceSignature } from "../../source-signature";
import {
  LOOKBOOK_LAYOUT_VERSION,
  renderReferenceDocument,
  type ReferenceDocumentOptions,
} from "../engine/lookbook-sheet";
import { ProductReferenceResult } from "./ProductReferences";

export function ReferenceDocumentResult({
  options,
  filename,
  noScroll = false,
}: {
  options: ReferenceDocumentOptions;
  filename: string;
  noScroll?: boolean;
}) {
  const key = sourceSignature([LOOKBOOK_LAYOUT_VERSION, options]);
  const [result, setResult] = useState({ key: "", sheet: "", error: "" });
  useEffect(() => {
    let cancelled = false;
    void renderReferenceDocument(options).then(
      (canvas) => {
        if (!cancelled)
          setResult({ key, sheet: canvas.toDataURL("image/png"), error: "" });
      },
      (error) => {
        if (!cancelled)
          setResult({
            key,
            sheet: "",
            error:
              error instanceof Error
                ? error.message
                : "Dokumen referensi tidak dapat dibuat.",
          });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [key]);
  if (result.key !== key)
    return (
      <p role="status" className="text-sm text-muted-foreground">
        Menyiapkan dokumen referensi…
      </p>
    );
  if (result.error) return <Alert>{result.error}</Alert>;
  return (
    <ProductReferenceResult
      sheet={result.sheet}
      filename={filename}
      noScroll={noScroll}
    />
  );
}
