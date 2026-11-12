import { useState } from "react";
import { Check, Copy, Download } from "lucide-react";
import { Alert } from "@evetry/ui/components/ui/alert";
import { Button } from "@evetry/ui/components/ui/button";
import { SparkActionRow, SparkSheet } from "@evetry/ui/mobile";
import { downloadReferenceImage } from "../engine/canvas-hd-exporter";
import { renderReferenceDocument, type ReferenceDocumentOptions } from "../engine/lookbook-sheet";

async function imageCanvas(src: string): Promise<HTMLCanvasElement> {
  const image = new Image();
  image.src = src;
  await image.decode();
  const canvas = window.document.createElement("canvas");
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Gambar tidak dapat disiapkan.");
  context.drawImage(image, 0, 0);
  return canvas;
}

export function StoryboardReferenceRow({
  title,
  detail,
  imageUrl,
  document,
  filename,
}: {
  title: string;
  detail?: string;
  imageUrl?: string;
  document?: ReferenceDocumentOptions;
  filename: string;
}) {
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState("");
  const available = Boolean(imageUrl || document);

  async function getImage() {
    if (imageUrl) return imageUrl;
    if (document) return (await renderReferenceDocument(document)).toDataURL("image/png");
    throw new Error("Referensi belum tersedia.");
  }

  async function run(action: "copy" | "preview" | "download") {
    setBusy(true);
    setError("");
    try {
      if (action === "copy") {
        setCopied(false);
        if (!navigator.clipboard?.write || !window.ClipboardItem)
          throw new Error("Gambar tidak dapat disalin. Coba unduh gambar.");
        const canvas = document ? renderReferenceDocument(document) : imageCanvas(imageUrl!);
        const png = canvas.then((value) => new Promise<Blob>((resolve, reject) => {
          value.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Gambar tidak dapat disiapkan.")), "image/png");
        }));
        await navigator.clipboard.write([new ClipboardItem({ "image/png": png })]);
        setCopied(true);
      } else {
        const image = await getImage();
        if (action === "preview") setPreview(image);
        else downloadReferenceImage(image, filename);
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : "Referensi tidak dapat disiapkan.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="py-2">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
        {available ? (
          <SparkActionRow label={title} description={detail} expanded={Boolean(preview)} disabled={busy} onClick={() => void run("preview")} />
        ) : (
          <div className="flex min-w-0 flex-col gap-1 p-2 text-sm">
            <span className="font-medium">{title}</span>
            {detail && <span className="text-xs text-muted-foreground">{detail}</span>}
          </div>
        )}
        {available && (
          <div className="flex items-center gap-1">
            <Button variant="outline" className="min-h-11" disabled={busy} aria-label={`Salin ${title}`} onClick={() => void run("copy")}>
              {copied ? <Check data-icon="inline-start" /> : <Copy data-icon="inline-start" />}
              {copied ? "Tersalin" : "Salin"}
            </Button>
            <Button variant="ghost" size="icon" className="min-h-11 min-w-11" disabled={busy} aria-label={`Unduh ${title}`} onClick={() => void run("download")}>
              <Download />
            </Button>
          </div>
        )}
      </div>
      <span role="status" className="sr-only">{busy ? "Menyiapkan gambar" : copied ? "Gambar tersalin" : ""}</span>
      {error && <Alert>{error}</Alert>}
      <SparkSheet open={Boolean(preview)} onOpenChange={(open) => { if (!open) setPreview(""); }} title={title}>
        {preview && <img src={preview} alt={title} className="h-auto w-full" />}
      </SparkSheet>
    </div>
  );
}
