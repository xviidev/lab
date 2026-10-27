import { Alert } from "@evetry/ui/components/ui/alert";
import { Button } from "@evetry/ui/components/ui/button";
import { SparkMediaTray } from "@evetry/ui/mobile";
import { CheckIcon, CopyIcon, DownloadIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useMagicState } from "../../magic-state";
import type { ProductReferenceImage } from "../engine/canvas-hd-exporter";
import {
  copyReferenceImageToClipboard,
  downloadReferenceImage,
  exportProductReferenceSheet,
  MAX_PRODUCT_REFERENCES,
} from "../engine/canvas-hd-exporter";

export function useProductReferences(
  onChange: () => void,
  initialImages: ProductReferenceImage[] = [],
) {
  const [images, setImages] = useMagicState<ProductReferenceImage[]>(
    "ProductReferences.images",
    initialImages,
  );
  const [sheet, setSheet] = useMagicState("ProductReferences.sheet", "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<string[]>([]);
  const revision = useRef(0);
  const currentImages = useRef(images);
  const changeCallback = useRef(onChange);
  changeCallback.current = onChange;
  useEffect(
    () => () => {
      revision.current += 1;
    },
    [],
  );
  const change = (next: ProductReferenceImage[]) => {
    revision.current += 1;
    currentImages.current = next;
    setImages(next);
    setSheet("");
    setError("");
    setFailed((previous) =>
      previous.filter((id) => next.some((image) => image.id === id)),
    );
    changeCallback.current();
  };
  const build = async (): Promise<string | null> => {
    if (busy || failed.length) return null;
    if (!currentImages.current.length) return "";
    const sequence = ++revision.current;
    setBusy(true);
    setError("");
    try {
      const result = await exportProductReferenceSheet(currentImages.current);
      if (sequence !== revision.current) return null;
      setSheet(result);
      return result;
    } catch (failure) {
      if (sequence === revision.current)
        setError(
          failure instanceof Error
            ? failure.message
            : "Foto tidak dapat digabung.",
        );
      return null;
    } finally {
      if (sequence === revision.current) setBusy(false);
    }
  };
  return {
    images,
    sheet,
    error,
    busy,
    hasFailed: !!failed.length,
    replace: change,
    build,
    remove: (id: string) => {
      if (!busy) change(currentImages.current.filter((item) => item.id !== id));
    },
    move: (index: number, direction: number) => {
      if (busy) return;
      const next = [...currentImages.current];
      const other = index + direction;
      if (other < 0 || other >= next.length) return;
      [next[index], next[other]] = [next[other], next[index]];
      change(next);
    },
    fail: (id: string) => {
      setFailed((previous) =>
        previous.includes(id) ? previous : [...previous, id],
      );
      setError(
        "Foto tidak dapat dimuat. Hapus foto tersebut atau unggah ulang.",
      );
      setSheet("");
      changeCallback.current();
    },
  };
}

type ReferenceController = ReturnType<typeof useProductReferences>;

export function ProductReferencesInput({
  references,
}: {
  references: ReferenceController;
}) {
  return (
    <div className="spark-reference-input">
      <SparkMediaTray
        items={references.images}
        onMove={references.move}
        onRemove={references.remove}
        onError={references.fail}
        busy={references.busy}
        max={MAX_PRODUCT_REFERENCES}
      />
    </div>
  );
}

export function ProductReferenceResult({
  sheet,
  filename,
}: {
  sheet: string;
  filename: string;
}) {
  const [copied, setCopied] = useState(false);
  const [isCopying, setIsCopying] = useState(false);
  const [copyError, setCopyError] = useState("");
  useEffect(() => {
    setCopied(false);
    setCopyError("");
  }, [sheet]);
  const copy = async () => {
    setIsCopying(true);
    setCopyError("");
    const success = await copyReferenceImageToClipboard(sheet);
    setIsCopying(false);
    setCopied(success);
    if (!success)
      setCopyError(
        "Gambar tidak dapat disalin di browser ini. Unduh referensi gabungan lalu unggah ke aplikasi AI.",
      );
  };
  if (!sheet) return null;
  return (
    <div className="flex flex-col gap-2">
      <div
        className="max-h-80 overflow-y-auto rounded-lg border border-border"
        tabIndex={0}
        aria-label="Pratinjau referensi gabungan, gulir untuk melihat seluruh gambar"
      >
        <img
          src={sheet}
          alt="Lembar referensi produk gabungan bernomor"
          className="h-auto w-full"
        />
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => downloadReferenceImage(sheet, filename)}
        >
          <DownloadIcon data-icon="inline-start" />
          Unduh Referensi Gabungan
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={isCopying}
          onClick={() => void copy()}
        >
          {copied ? (
            <CheckIcon data-icon="inline-start" />
          ) : (
            <CopyIcon data-icon="inline-start" />
          )}
          {isCopying
            ? "Menyalin…"
            : copied
              ? "Gambar Tersalin"
              : "Salin Gambar"}
        </Button>
      </div>
      {copyError && <Alert>{copyError}</Alert>}
      <p className="text-xs text-muted-foreground">
        Sertakan gambar gabungan ini bersama prompt di aplikasi AI. Menyalin
        prompt hanya menyalin teks.
      </p>
    </div>
  );
}
