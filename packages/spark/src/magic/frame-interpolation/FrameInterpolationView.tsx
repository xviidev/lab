import { useMagicState } from "../../magic-state";
import { WorkflowFooter, WorkflowSteps, type WorkflowStep } from "../../workflow";
import { Button } from "@evetry/ui/components/ui/button";
import { Badge } from "@evetry/ui/components/ui/badge";
import { SparkPanel, SparkUpload } from "@evetry/ui/mobile";
import {
  Check,
  Copy,
  Download,
  Image as ImageIcon,
  Trash2,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

const STEPS: WorkflowStep[] = [
  { label: "Bahan Frame", description: "Pilih frame awal & akhir" },
  { label: "Gambar Komposit", description: "Gambar penjelas frame" },
];

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("Gagal membaca file gambar."));
    reader.readAsDataURL(file);
  });
}

async function renderCompositeBlob(
  startSrc: string,
  endSrc: string,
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
  const gap = 32;
  const headerHeight = 90;
  const paddingBottom = 24;

  const canvas = document.createElement("canvas");
  canvas.width = w1 + w2 + gap + 48;
  canvas.height = targetHeight + headerHeight + paddingBottom;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Gagal inisialisasi canvas.");

  // Dark studio backdrop
  ctx.fillStyle = "#090d16";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const startX = 24;
  const endX = startX + w1 + gap;
  const contentY = headerHeight;

  // Draw images
  ctx.drawImage(img1, startX, contentY, w1, targetHeight);
  ctx.drawImage(img2, endX, contentY, w2, targetHeight);

  // Borders around images
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
  ctx.strokeRect(startX, contentY, w1, targetHeight);
  ctx.strokeRect(endX, contentY, w2, targetHeight);

  // Label 1: START FRAME
  ctx.fillStyle = "#2563eb"; // Blue
  ctx.beginPath();
  ctx.roundRect(startX, 24, Math.min(w1, 320), 48, 8);
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 24px system-ui, -apple-system, sans-serif";
  ctx.textBaseline = "middle";
  ctx.fillText("1. START FRAME (AWAL)", startX + 16, 48);

  // Label 2: END FRAME
  ctx.fillStyle = "#059669"; // Emerald
  ctx.beginPath();
  ctx.roundRect(endX, 24, Math.min(w2, 320), 48, 8);
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  ctx.fillText("2. END FRAME (AKHIR)", endX + 16, 48);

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

export function FrameInterpolationView({ onBack }: { onBack?: () => void } = {}) {
  const [currentStep, setCurrentStep] = useMagicState<number>(
    "FrameInterpolationView.step",
    () => 0,
  );
  const [startImage, setStartImage] = useMagicState<string>(
    "FrameInterpolationView.startImage",
    () => "",
  );
  const [endImage, setEndImage] = useMagicState<string>(
    "FrameInterpolationView.endImage",
    () => "",
  );

  const [compositeUrl, setCompositeUrl] = useState<string>("");
  const compositeBlobRef = useRef<Blob | null>(null);

  const [copied, setCopied] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");

  const handleStartUpload = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    try {
      const dataUrl = await fileToDataUrl(file);
      setStartImage(dataUrl);
      setError("");
    } catch {
      setError("Foto frame awal tidak dapat dimuat.");
    }
  };

  const handleEndUpload = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    try {
      const dataUrl = await fileToDataUrl(file);
      setEndImage(dataUrl);
      setError("");
    } catch {
      setError("Foto frame akhir tidak dapat dimuat.");
    }
  };

  useEffect(() => {
    if (!startImage || !endImage) {
      setCompositeUrl("");
      compositeBlobRef.current = null;
      return;
    }

    let isMounted = true;
    setGenerating(true);
    renderCompositeBlob(startImage, endImage)
      .then(({ blob, dataUrl }) => {
        if (!isMounted) return;
        compositeBlobRef.current = blob;
        setCompositeUrl(dataUrl);
        setError("");
      })
      .catch((err) => {
        if (!isMounted) return;
        setError(err instanceof Error ? err.message : "Gagal merender gambar komposit.");
      })
      .finally(() => {
        if (isMounted) setGenerating(false);
      });

    return () => {
      isMounted = false;
    };
  }, [startImage, endImage]);

  const copyImage = async () => {
    if (!compositeBlobRef.current) return;
    try {
      if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
        await navigator.clipboard.write([
          new ClipboardItem({ "image/png": compositeBlobRef.current }),
        ]);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
        setError("");
      } else {
        throw new Error("Clipboard gambar tidak didukung browser ini.");
      }
    } catch {
      // Fallback: trigger download if clipboard copy is rejected by browser permission
      downloadImage();
      setError("Gambar tidak bisa disalin langsung di browser ini. File telah otomatis diunduh.");
    }
  };

  const downloadImage = () => {
    if (!compositeUrl) return;
    const a = document.createElement("a");
    a.href = compositeUrl;
    a.download = `bahan-frame-awal-akhir-${Date.now()}.png`;
    a.click();
  };

  const canProceed = Boolean(startImage && endImage);

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 overflow-y-auto p-4 md:p-6">
        <div className="mx-auto max-w-4xl space-y-6">
          <WorkflowSteps
            name="Interpolasi Frame"
            steps={STEPS}
            value={currentStep}
            onChange={(val: number) => {
              if (val === 0 || canProceed) setCurrentStep(val);
            }}
          />

          {error && (
            <div className="rounded-md bg-destructive/15 p-3 text-sm text-destructive">
              {error}
            </div>
          )}

          {currentStep === 0 && (
            <div className="space-y-6">
              <SparkPanel
                title="Bahan Frame Awal & Akhir"
                description="Masukkan dua gambar saja: satu gambar sebagai frame awal dan satu gambar sebagai frame akhir."
              >
                <div className="grid gap-6 md:grid-cols-2">
                  {/* Start Frame */}
                  <div className="flex flex-col space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold">1. Gambar Frame Awal</span>
                      <Badge className="bg-blue-600">START FRAME</Badge>
                    </div>
                    {startImage ? (
                      <div className="relative aspect-[9/16] max-h-96 w-full overflow-hidden rounded-lg border bg-muted">
                        <img
                          src={startImage}
                          alt="Frame Awal"
                          className="h-full w-full object-contain"
                        />
                        <button
                          type="button"
                          onClick={() => setStartImage("")}
                          className="absolute right-2 top-2 rounded-md bg-background/80 p-1.5 text-muted-foreground shadow hover:text-foreground"
                          aria-label="Hapus frame awal"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    ) : (
                      <SparkUpload
                        label="Unggah Frame Awal"
                        description="JPG, PNG, WEBP · Sudut / pose awal"
                        accept="image/png,image/jpeg,image/webp"
                        onFiles={handleStartUpload}
                        icon={<ImageIcon />}
                      />
                    )}
                  </div>

                  {/* End Frame */}
                  <div className="flex flex-col space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold">2. Gambar Frame Akhir</span>
                      <Badge className="bg-emerald-600">END FRAME</Badge>
                    </div>
                    {endImage ? (
                      <div className="relative aspect-[9/16] max-h-96 w-full overflow-hidden rounded-lg border bg-muted">
                        <img
                          src={endImage}
                          alt="Frame Akhir"
                          className="h-full w-full object-contain"
                        />
                        <button
                          type="button"
                          onClick={() => setEndImage("")}
                          className="absolute right-2 top-2 rounded-md bg-background/80 p-1.5 text-muted-foreground shadow hover:text-foreground"
                          aria-label="Hapus frame akhir"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    ) : (
                      <SparkUpload
                        label="Unggah Frame Akhir"
                        description="JPG, PNG, WEBP · Sudut / pose akhir"
                        accept="image/png,image/jpeg,image/webp"
                        onFiles={handleEndUpload}
                        icon={<ImageIcon />}
                      />
                    )}
                  </div>
                </div>
              </SparkPanel>
            </div>
          )}

          {currentStep === 1 && (
            <div className="space-y-6">
              <SparkPanel
                title="Gambar Penjelas Frame Awal & Akhir"
                description="Gambar komposit yang menjelaskan secara visual mana frame awal dan mana frame akhir. Siap disalin atau diunduh untuk dimasukkan ke AI generator."
              >
                {generating ? (
                  <div className="flex h-64 items-center justify-center rounded-lg border bg-muted/40 text-sm text-muted-foreground">
                    Sedang menyusun gambar komposit frame…
                  </div>
                ) : compositeUrl ? (
                  <div className="space-y-4">
                    <div className="overflow-hidden rounded-xl border bg-black/90 p-2 shadow-sm">
                      <img
                        src={compositeUrl}
                        alt="Bahan Frame Awal dan Akhir"
                        className="max-h-[70vh] w-full rounded object-contain"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <Button
                        type="button"
                        onClick={copyImage}
                        size="lg"
                        className="gap-2"
                      >
                        {copied ? (
                          <>
                            <Check className="h-5 w-5" />
                            Gambar Tersalin!
                          </>
                        ) : (
                          <>
                            <Copy className="h-5 w-5" />
                            Salin Gambar
                          </>
                        )}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={downloadImage}
                        size="lg"
                        className="gap-2"
                      >
                        <Download className="h-5 w-5" />
                        Unduh Gambar (.PNG)
                      </Button>
                    </div>
                  </div>
                ) : null}
              </SparkPanel>
            </div>
          )}
        </div>
      </div>

      <WorkflowFooter
        onBack={
          currentStep > 0
            ? () => setCurrentStep(currentStep - 1)
            : onBack
        }
        onNext={
          currentStep === 0
            ? () => setCurrentStep(1)
            : undefined
        }
        nextLabel="Lihat Gambar Frame"
        nextDisabled={!canProceed}
      />
    </div>
  );
}
