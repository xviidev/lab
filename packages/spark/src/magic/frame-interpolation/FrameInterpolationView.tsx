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
  { label: "Gambar Komposit AI", description: "Gambar penjelas untuk AI" },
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
    "AI VIDEO INTERPOLATION REFERENCE: LEFT = START (TIME 0.0s) | RIGHT = END (FINAL SECOND)",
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
  // Left Badge: [START FRAME]
  ctx.fillStyle = "#2563eb";
  ctx.fillRect(startX, 52, w1, 48);

  ctx.fillStyle = "#ffffff";
  ctx.font = "900 28px 'Courier New', monospace, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("FRAME 1: START FRAME (TIME 00:00)", startX + (w1 / 2), 76);

  // Right Badge: [END FRAME]
  ctx.fillStyle = "#10b981";
  ctx.fillRect(endX, 52, w2, 48);

  ctx.fillStyle = "#ffffff";
  ctx.font = "900 28px 'Courier New', monospace, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("FRAME 2: END FRAME (TIME FINAL)", endX + (w2 / 2), 76);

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
      downloadImage();
      setError("Gambar tidak bisa disalin langsung di browser ini. File telah otomatis diunduh.");
    }
  };

  const downloadImage = () => {
    if (!compositeUrl) return;
    const a = document.createElement("a");
    a.href = compositeUrl;
    a.download = `ai-video-keyframes-${Date.now()}.png`;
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
                      <Badge className="bg-blue-600 font-mono">START (00:00)</Badge>
                    </div>
                    {startImage ? (
                      <div className="relative aspect-[9/16] max-h-96 w-full overflow-hidden rounded-lg border-2 border-blue-500 bg-muted">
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
                      <Badge className="bg-emerald-600 font-mono">END (FINAL)</Badge>
                    </div>
                    {endImage ? (
                      <div className="relative aspect-[9/16] max-h-96 w-full overflow-hidden rounded-lg border-2 border-emerald-500 bg-muted">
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
                title="Gambar Panduan AI Video Generator"
                description="Gambar komposit dengan label kontras tinggi dan instruksi mesin (START FRAME vs END FRAME) agar model AI video langsung membaca peran masing-masing frame."
              >
                {generating ? (
                  <div className="flex h-64 items-center justify-center rounded-lg border bg-muted/40 text-sm text-muted-foreground">
                    Sedang menyusun gambar panduan AI…
                  </div>
                ) : compositeUrl ? (
                  <div className="space-y-4">
                    <div className="overflow-hidden rounded-xl border bg-black p-2 shadow-md">
                      <img
                        src={compositeUrl}
                        alt="Bahan Frame Awal dan Akhir untuk AI"
                        className="max-h-[72vh] w-full rounded object-contain"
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
                            Salin Gambar Panduan AI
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
        nextLabel="Lihat Gambar Komposit"
        nextDisabled={!canProceed}
      />
    </div>
  );
}
