import { useMagicState } from "../../magic-state";
import { WorkflowFooter, WorkflowSteps, type WorkflowStep } from "../../workflow";
import {
  buildFrameInterpolationVideoPrompt,
  type FrameInterpolationRatio,
} from "@evetry/core/frame-interpolation";
import { Button } from "@evetry/ui/components/ui/button";
import { Badge } from "@evetry/ui/components/ui/badge";
import { SparkPanel, SparkTextField, SparkUpload } from "@evetry/ui/mobile";
import {
  Check,
  Copy,
  Download,
  Image as ImageIcon,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";

const STEPS: WorkflowStep[] = [
  { label: "Bahan Frame", description: "Frame awal & akhir" },
  { label: "Hasil & Prompt", description: "Panduan interpolasi" },
];

const RATIO_OPTIONS: Array<{ id: FrameInterpolationRatio; label: string }> = [
  { id: "9:16", label: "9:16 (Vertikal)" },
  { id: "16:9", label: "16:9 (Horizontal)" },
  { id: "1:1", label: "1:1 (Persegi)" },
];

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("Gagal membaca file gambar."));
    reader.readAsDataURL(file);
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
  const [seconds, setSeconds] = useMagicState<number>(
    "FrameInterpolationView.seconds",
    () => 4,
  );
  const [ratio, setRatio] = useMagicState<FrameInterpolationRatio>(
    "FrameInterpolationView.ratio",
    () => "9:16",
  );
  const [subjectContext, setSubjectContext] = useMagicState<string>(
    "FrameInterpolationView.subjectContext",
    () => "",
  );
  const [motionDescription, setMotionDescription] = useMagicState<string>(
    "FrameInterpolationView.motionDescription",
    () => "",
  );

  const [copied, setCopied] = useState(false);
  const [downloadingComposite, setDownloadingComposite] = useState(false);
  const [error, setError] = useState("");

  const videoPrompt = useMemo(() => {
    return buildFrameInterpolationVideoPrompt({
      seconds,
      ratio,
      subjectContext,
      motionDescription,
    });
  }, [seconds, ratio, subjectContext, motionDescription]);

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

  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(videoPrompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      setError("");
    } catch {
      setError("Gagal menyalin teks secara otomatis. Silakan salin manual.");
    }
  };

  const downloadComposite = async () => {
    if (!startImage || !endImage) return;
    setDownloadingComposite(true);
    try {
      const img1 = new Image();
      const img2 = new Image();
      img1.crossOrigin = "anonymous";
      img2.crossOrigin = "anonymous";

      await Promise.all([
        new Promise<void>((res, rej) => {
          img1.onload = () => res();
          img1.onerror = () => rej(new Error("Gagal render frame awal."));
          img1.src = startImage;
        }),
        new Promise<void>((res, rej) => {
          img2.onload = () => res();
          img2.onerror = () => rej(new Error("Gagal render frame akhir."));
          img2.src = endImage;
        }),
      ]);

      const canvas = document.createElement("canvas");
      const targetHeight = 1280;
      const aspect1 = img1.width / img1.height;
      const aspect2 = img2.width / img2.height;
      const w1 = Math.round(targetHeight * aspect1);
      const w2 = Math.round(targetHeight * aspect2);
      const gap = 24;
      const headerHeight = 80;

      canvas.width = w1 + w2 + gap;
      canvas.height = targetHeight + headerHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Gagal inisialisasi canvas.");

      // Background
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw frames
      ctx.drawImage(img1, 0, headerHeight, w1, targetHeight);
      ctx.drawImage(img2, w1 + gap, headerHeight, w2, targetHeight);

      // Draw Labels
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 28px sans-serif";
      ctx.textBaseline = "middle";

      // Label 1
      ctx.fillStyle = "#2563eb";
      ctx.fillRect(16, 18, 280, 44);
      ctx.fillStyle = "#ffffff";
      ctx.fillText("1. START FRAME (00:00)", 28, 40);

      // Label 2
      ctx.fillStyle = "#059669";
      ctx.fillRect(w1 + gap + 16, 18, 280, 44);
      ctx.fillStyle = "#ffffff";
      ctx.fillText(`2. END FRAME (00:0${seconds})`, w1 + gap + 28, 40);

      const a = document.createElement("a");
      a.href = canvas.toDataURL("image/jpeg", 0.95);
      a.download = `interpolasi-frame-${Date.now()}.jpg`;
      a.click();
    } catch {
      setError("Gagal membuat gambar komposit frame.");
    } finally {
      setDownloadingComposite(false);
    }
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
                title="Input Bahan Frame"
                description="Unggah dua gambar acuan: satu sebagai gambar frame awal (waktu 00:00) dan satu sebagai gambar frame akhir."
              >
                <div className="grid gap-6 md:grid-cols-2">
                  {/* Start Frame */}
                  <div className="flex flex-col space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">1. Frame Awal (Start)</span>
                      <Badge variant="secondary">00:00</Badge>
                    </div>
                    {startImage ? (
                      <div className="relative aspect-[9/16] max-h-80 w-full overflow-hidden rounded-lg border bg-muted">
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
                        description="JPG, PNG, WEBP · Posisi/sudut awal"
                        accept="image/png,image/jpeg,image/webp"
                        onFiles={handleStartUpload}
                        icon={<ImageIcon />}
                      />
                    )}
                  </div>

                  {/* End Frame */}
                  <div className="flex flex-col space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">2. Frame Akhir (End)</span>
                      <Badge variant="secondary">00:0{seconds}</Badge>
                    </div>
                    {endImage ? (
                      <div className="relative aspect-[9/16] max-h-80 w-full overflow-hidden rounded-lg border bg-muted">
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
                        description="JPG, PNG, WEBP · Posisi/sudut akhir"
                        accept="image/png,image/jpeg,image/webp"
                        onFiles={handleEndUpload}
                        icon={<ImageIcon />}
                      />
                    )}
                  </div>
                </div>
              </SparkPanel>

              <SparkPanel
                title="Pengaturan Transisi"
                description="Sesuaikan durasi klip dan arah gerakan agar video generator menginterpolasikan transisi secara realistis."
              >
                <div className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <span className="text-xs font-semibold text-muted-foreground">
                        Durasi Video
                      </span>
                      <div className="mt-1 flex gap-2">
                        {[3, 4, 5, 6].map((sec) => (
                          <Button
                            key={sec}
                            type="button"
                            size="sm"
                            variant={seconds === sec ? "default" : "outline"}
                            onClick={() => setSeconds(sec)}
                          >
                            {sec}s
                          </Button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-muted-foreground">
                        Rasio Video
                      </span>
                      <div className="mt-1 flex gap-2">
                        {RATIO_OPTIONS.map((opt) => (
                          <Button
                            key={opt.id}
                            type="button"
                            size="sm"
                            variant={ratio === opt.id ? "default" : "outline"}
                            onClick={() => setRatio(opt.id)}
                          >
                            {opt.label}
                          </Button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <SparkTextField
                    label="Konteks Subjek / Produk (Opsional)"
                    value={subjectContext}
                    onChange={(val) => setSubjectContext(val)}
                    placeholder="Contoh: Phone case minimalis dipegang satu tangan di depan rak toko gadget"
                  />

                  <SparkTextField
                    label="Deskripsi Gerakan / Transisi (Opsional)"
                    value={motionDescription}
                    onChange={(val) => setMotionDescription(val)}
                    placeholder="Contoh: Perputaran tangan perlahan 15 derajat ke kanan untuk menyorot sisi kamera dan tombol"
                  />
                </div>
              </SparkPanel>
            </div>
          )}

          {currentStep === 1 && (
            <div className="space-y-6">
              <SparkPanel
                title="Bahan Visual Frame"
                description="Dua frame yang telah ditandai secara eksplisit perannya untuk dimasukkan ke generator video."
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="flex flex-col space-y-2 rounded-lg border p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Peran: START FRAME
                      </span>
                      <Badge className="bg-blue-600">00:00</Badge>
                    </div>
                    <div className="relative aspect-[9/16] max-h-96 w-full overflow-hidden rounded bg-black/5">
                      <img
                        src={startImage}
                        alt="Start Frame"
                        className="h-full w-full object-contain"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col space-y-2 rounded-lg border p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Peran: END FRAME
                      </span>
                      <Badge className="bg-emerald-600">00:0{seconds}</Badge>
                    </div>
                    <div className="relative aspect-[9/16] max-h-96 w-full overflow-hidden rounded bg-black/5">
                      <img
                        src={endImage}
                        alt="End Frame"
                        className="h-full w-full object-contain"
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={downloadComposite}
                    disabled={downloadingComposite}
                  >
                    <Download className="mr-2 h-4 w-4" />
                    {downloadingComposite
                      ? "Menyiapkan Komposit…"
                      : "Unduh Gambar Komposit Berdampingan"}
                  </Button>
                </div>
              </SparkPanel>

              <SparkPanel
                title="Prompt Video Interpolasi"
                description="Instruksi terstruktur untuk AI video generator (Luma, Kling, Runway, Hailuo, Sora) dengan aturan anti-melayang dan anti-halusinasi yang ketat."
              >
                <div className="space-y-3">
                  <div className="relative rounded-md border bg-muted/50 p-4 font-mono text-xs leading-relaxed text-foreground">
                    <pre className="whitespace-pre-wrap">{videoPrompt}</pre>
                  </div>
                  <Button
                    type="button"
                    onClick={copyPrompt}
                    className="w-full sm:w-auto"
                  >
                    {copied ? (
                      <>
                        <Check className="mr-2 h-4 w-4" />
                        Tersalin!
                      </>
                    ) : (
                      <>
                        <Copy className="mr-2 h-4 w-4" />
                        Salin Prompt Video
                      </>
                    )}
                  </Button>
                </div>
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
        nextLabel="Lihat Bahan & Prompt"
        nextDisabled={!canProceed}
      />
    </div>
  );
}
