import { useState } from "react";
import {
  copyCanvasImageToClipboard,
  downloadReferenceImage,
} from "../engine/canvas-hd-exporter";
import { DownloadIcon, CopyIcon, CheckIcon } from "lucide-react";
import { Button } from "@evetry/ui/components/ui/button";
import { Badge } from "@evetry/ui/components/ui/badge";
import { Alert } from "@evetry/ui/components/ui/alert";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@evetry/ui/components/ui/card";

interface CompositePreviewCardProps {
  canvas: HTMLCanvasElement;
  imageUrl: string;
}
export function CompositePreviewCard({
  canvas,
  imageUrl,
}: CompositePreviewCardProps) {
  const [copied, setCopied] = useState(false);
  const [isCopying, setIsCopying] = useState(false);
  const [error, setError] = useState("");
  const handleCopy = async () => {
    setError("");
    setIsCopying(true);
    const success = await copyCanvasImageToClipboard(canvas);
    setIsCopying(false);
    setCopied(success);
    if (!success)
      setError(
        "Gambar tidak dapat disalin di browser ini. Gunakan Unduh PNG, lalu unggah file ke aplikasi AI.",
      );
  };
  return (
    <Card size="sm" className="shadow-none">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle>Lembar Referensi</CardTitle>
          <Badge variant="outline">
            {canvas.width} × {canvas.height} px
          </Badge>
        </div>
        <CardDescription>
          Referensi identitas model dan produk bernomor.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div
          className="max-h-96 overflow-y-auto rounded-lg border border-border"
          tabIndex={0}
          aria-label="Pratinjau lembar referensi, gulir untuk melihat seluruh gambar"
        >
          <img
            src={imageUrl}
            alt="Lembar referensi dengan panel MODEL dan produk bernomor"
            className="h-auto w-full"
          />
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          <Button
            onClick={() =>
              downloadReferenceImage(
                imageUrl,
                `evetry-lookbook-${Date.now()}.png`,
              )
            }
          >
            <DownloadIcon data-icon="inline-start" />
            Unduh PNG
          </Button>
          <Button
            variant="outline"
            disabled={isCopying}
            onClick={() => void handleCopy()}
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
        {error && <Alert>{error}</Alert>}
        <p className="text-xs text-muted-foreground">
          Unggah lembar ini bersama teks prompt ke aplikasi AI yang menerima
          gambar referensi. Rasio di pengaturan berlaku untuk foto hasil AI;
          tinggi lembar referensi menyesuaikan jumlah dan proporsi gambar.
        </p>
      </CardContent>
    </Card>
  );
}
