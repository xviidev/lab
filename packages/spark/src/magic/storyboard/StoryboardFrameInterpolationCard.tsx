import { useEffect, useRef, useState } from "react";
import { Button } from "@evetry/ui/components/ui/button";
import { Badge } from "@evetry/ui/components/ui/badge";
import { SparkPanel } from "@evetry/ui/mobile";
import { Check, Copy, Download, Layers } from "lucide-react";

async function renderCompositeBlob(
  startSrc: string,
  endSrc: string,
  frameNumber: number,
  seconds: number,
): Promise<{ blob: Blob; dataUrl: string }> {
  const img1 = new Image();
  const img2 = new Image();
  img1.crossOrigin = "anonymous";
  img2.crossOrigin = "anonymous";

  await Promise.all([
    new Promise<void>((res, rej) => {
      img1.onload = () => res();
      img1.onerror = () => rej(new Error("Gagal memuat frame awal."));
      img1.src = startSrc;
    }),
    new Promise<void>((res, rej) => {
      img2.onload = () => res();
      img2.onerror = () => rej(new Error("Gagal memuat frame akhir."));
      img2.src = endSrc;
    }),
  ]);

  const targetHeight = 1200;
  const aspect1 = img1.width / img1.height;
  const aspect2 = img2.width / img2.height;
  const w1 = Math.round(targetHeight * aspect1);
  const w2 = Math.round(targetHeight * aspect2);
  const gap = 40;
  const topHeaderHeight = 110;
  const bottomFooterHeight = 90;
  const paddingX = 32;

  const canvas = document.createElement("canvas");
  canvas.width = w1 + w2 + gap + (paddingX * 2);
  canvas.height = targetHeight + topHeaderHeight + bottomFooterHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Gagal inisialisasi canvas.");

  // High-contrast clean black backdrop for zero OCR confusion
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Top Global Machine Instruction Banner
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(0, 0, canvas.width, 42);

  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 20px 'Courier New', monospace, sans-serif";
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  ctx.fillText(
    `AI VIDEO INTERPOLATION REFERENCE (FRAME ${frameNumber}): LEFT = START (TIME 0.0s) | RIGHT = END (TIME 0.0${seconds}s)`,
    canvas.width / 2,
    21,
  );

  const startX = paddingX;
  const endX = startX + w1 + gap;
  const contentY = topHeaderHeight;

  // Draw Images
  ctx.drawImage(img1, startX, contentY, w1, targetHeight);
  ctx.drawImage(img2, endX, contentY, w2, targetHeight);

  // Frame Borders: Bold distinct colors for clear spatial grounding
  ctx.lineWidth = 6;
  ctx.strokeStyle = "#2563eb"; // Blue for START
  ctx.strokeRect(startX, contentY, w1, targetHeight);

  ctx.strokeStyle = "#10b981"; // Green for END
  ctx.strokeRect(endX, contentY, w2, targetHeight);

  // -------------------------------------------------------------
  // HEADER BADGES (ABOVE IMAGES)
  // -------------------------------------------------------------
  ctx.fillStyle = "#2563eb";
  ctx.fillRect(startX, 52, w1, 48);

  ctx.fillStyle = "#ffffff";
  ctx.font = "900 28px 'Courier New', monospace, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("FRAME START: AWAL (TIME 00:00)", startX + (w1 / 2), 76);

  ctx.fillStyle = "#10b981";
  ctx.fillRect(endX, 52, w2, 48);

  ctx.fillStyle = "#ffffff";
  ctx.font = "900 28px 'Courier New', monospace, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`FRAME END: AKHIR (TIME 00:0${seconds})`, endX + (w2 / 2), 76);

  // -------------------------------------------------------------
  // FOOTER INSTRUCTIONS (BELOW IMAGES)
  // -------------------------------------------------------------
  const footerY = contentY + targetHeight + 16;

  // Left Footer Box
  ctx.fillStyle = "#111827";
  ctx.fillRect(startX, footerY, w1, 60);
  ctx.strokeStyle = "#2563eb";
  ctx.lineWidth = 2;
  ctx.strokeRect(startX, footerY, w1, 60);

  ctx.fillStyle = "#60a5fa";
  ctx.font = "bold 18px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("INITIAL KEYFRAME (BEGIN EXACTLY HERE)", startX + (w1 / 2), footerY + 22);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "14px sans-serif";
  ctx.fillText("Preserve exact subject pose, camera angle & lighting", startX + (w1 / 2), footerY + 44);

  // Right Footer Box
  ctx.fillStyle = "#111827";
  ctx.fillRect(endX, footerY, w2, 60);
  ctx.strokeStyle = "#10b981";
  ctx.lineWidth = 2;
  ctx.strokeRect(endX, footerY, w2, 60);

  ctx.fillStyle = "#34d399";
  ctx.font = "bold 18px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("TARGET KEYFRAME (END EXACTLY HERE)", endX + (w2 / 2), footerY + 22);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "14px sans-serif";
  ctx.fillText("Smooth natural transition to this destination pose", endX + (w2 / 2), footerY + 44);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Gagal menghasilkan blob gambar."));
          return;
        }
        resolve({ blob, dataUrl: canvas.toDataURL("image/png") });
      },
      "image/png",
    );
  });
}

export function StoryboardFrameInterpolationCard({
  startImageUrl,
  endImageUrl,
  frameIndex,
  seconds,
  onError,
}: {
  startImageUrl?: string;
  endImageUrl?: string;
  frameIndex: number;
  seconds: number;
  onError: (message: string) => void;
}) {
  const [compositeUrl, setCompositeUrl] = useState<string>("");
  const compositeBlobRef = useRef<Blob | null>(null);
  const [generating, setGenerating] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!startImageUrl || !endImageUrl) {
      setCompositeUrl("");
      compositeBlobRef.current = null;
      return;
    }

    let isMounted = true;
    setGenerating(true);
    renderCompositeBlob(startImageUrl, endImageUrl, frameIndex + 1, seconds)
      .then(({ blob, dataUrl }) => {
        if (!isMounted) return;
        compositeBlobRef.current = blob;
        setCompositeUrl(dataUrl);
      })
      .catch((err) => {
        if (!isMounted) return;
        onError(err instanceof Error ? err.message : "Gagal menyusun gambar komposit.");
      })
      .finally(() => {
        if (isMounted) setGenerating(false);
      });

    return () => {
      isMounted = false;
    };
  }, [startImageUrl, endImageUrl, frameIndex, seconds, onError]);

  if (!startImageUrl || !endImageUrl) {
    return (
      <SparkPanel
        title="Bahan Interpolasi Frame"
        description={`Frame ${frameIndex + 1} memakai mode awal & akhir. Unggah foto gambar awal dan gambar akhir di panel Arsip Frame di bawah untuk menghasilkan bahan visual interpolasi AI.`}
      >
        <div className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
          Belum lengkap: Pastikan gambar awal dan gambar akhir pada frame ini sudah terisi.
        </div>
      </SparkPanel>
    );
  }

  const copyImage = async () => {
    if (!compositeBlobRef.current) return;
    try {
      if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
        await navigator.clipboard.write([
          new ClipboardItem({ "image/png": compositeBlobRef.current }),
        ]);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } else {
        throw new Error("Clipboard gambar tidak didukung browser ini.");
      }
    } catch {
      downloadImage();
      onError("Gambar tidak bisa disalin otomatis di browser ini. File telah otomatis diunduh.");
    }
  };

  const downloadImage = () => {
    if (!compositeUrl) return;
    const a = document.createElement("a");
    a.href = compositeUrl;
    a.download = `interpolasi-frame-${frameIndex + 1}-${Date.now()}.png`;
    a.click();
  };

  return (
    <SparkPanel
      title="Bahan Gambar Interpolasi AI"
      description={`Gambar penjelas frame awal & akhir untuk memandu AI video generator pada Frame ${frameIndex + 1}.`}
    >
      <div className="space-y-4">
        {generating ? (
          <div className="flex h-48 items-center justify-center rounded-lg border bg-muted/40 text-sm text-muted-foreground">
            Sedang menyusun gambar komposit frame…
          </div>
        ) : compositeUrl ? (
          <>
            <div className="overflow-hidden rounded-xl border bg-black p-2 shadow-sm">
              <img
                src={compositeUrl}
                alt={`Interpolasi Frame ${frameIndex + 1}`}
                className="max-h-[60vh] w-full rounded object-contain"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                onClick={copyImage}
                className="gap-2"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4" />
                    Gambar Interpolasi Tersalin!
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    Salin Gambar Interpolasi
                  </>
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={downloadImage}
                className="gap-2"
              >
                <Download className="h-4 w-4" />
                Unduh Gambar (.PNG)
              </Button>
            </div>
          </>
        ) : null}
      </div>
    </SparkPanel>
  );
}
