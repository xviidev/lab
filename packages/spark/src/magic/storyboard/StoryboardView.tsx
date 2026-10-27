import { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Download,
  Film,
  Plus,
  Trash2,
} from "lucide-react";
import {
  createStoryboard,
  createStoryboardFrame,
  storyboardSchema,
  type Storyboard,
  type StoryboardFrame,
} from "@evetry/core/storyboard";
import type { CuratedCategory, CuratedProduct } from "@evetry/core/types";
import { download } from "@evetry/core/projects";
import { Alert } from "@evetry/ui/components/ui/alert";
import { Button } from "@evetry/ui/components/ui/button";
import { Badge } from "@evetry/ui/components/ui/badge";
import { ProductRow } from "@evetry/ui/components/product-panel";
import { WorkspaceHeader } from "@evetry/ui/components/workspace-header";
import { WorkspaceBack } from "@evetry/ui/components/workspace-navigation";
import {
  SparkCounter,
  SparkOptions,
  SparkPanel,
  SparkTextField,
} from "@evetry/ui/mobile";
import { useMagicState, useProductsNavigation } from "../../magic-state";
import { WorkflowFooter, WorkflowSteps } from "../../workflow";
import { ModelSelectorCard } from "../mix-match/ModelSelectorCard";
import { ProductPickerModal } from "../shared/ProductPickerModal";
import { buildStoryboard, storyboardText } from "./storyboard-engine";

async function embedModel(src: string): Promise<string> {
  if (src.startsWith("data:")) return src;
  const response = await fetch(src, { credentials: "omit" });
  if (!response.ok) throw new Error("Foto model tidak dapat dimuat.");
  const blob = await response.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () =>
      reject(new Error("Foto model tidak dapat disertakan."));
    reader.onload = () =>
      typeof reader.result === "string"
        ? resolve(reader.result)
        : reject(new Error("Foto model tidak valid."));
    reader.readAsDataURL(blob);
  });
}

export function StoryboardView({
  products,
  categories = [],
  onBack,
}: {
  products: CuratedProduct[];
  categories?: CuratedCategory[];
  onBack?: () => void;
}) {
  const [fallback] = useState(createStoryboard);
  const [stored, setStored] = useMagicState<unknown>(
    "draft.v1",
    () => fallback,
  );
  const parsed = storyboardSchema.safeParse(stored);
  const draft = parsed.success ? parsed.data : fallback;
  const [step, setStep] = useState(0);
  const [picker, setPicker] = useState(false);
  const [notice, setNotice] = useState("");
  const [exporting, setExporting] = useState(false);
  const [activeFrame, setActiveFrame] = useState("");
  const openProducts = useProductsNavigation();
  const patch = (change: Partial<Storyboard>) => {
    setStored({ ...draft, ...change });
    setNotice("");
  };
  const updateFrame = (id: string, change: Partial<StoryboardFrame>) =>
    patch({
      frames: draft.frames.map((frame) =>
        frame.id === id ? { ...frame, ...change } : frame,
      ),
    });
  const moveFrame = (index: number, offset: number) => {
    const frames = [...draft.frames];
    const target = index + offset;
    if (target < 0 || target >= frames.length) return;
    [frames[index], frames[target]] = [frames[target], frames[index]];
    patch({ frames });
  };
  const result = useMemo(() => {
    try {
      return { board: buildStoryboard(draft, products), error: "" };
    } catch (error) {
      return {
        board: null,
        error:
          error instanceof Error ? error.message : "Storyboard belum lengkap.",
      };
    }
  }, [stored, products, fallback]);
  const currentFrame =
    result.board?.frames.find((frame) => frame.id === activeFrame) ??
    result.board?.frames[0];
  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setNotice("Prompt tersalin.");
    } catch {
      setNotice(
        "Prompt tidak dapat disalin. Pilih teks prompt atau unduh TXT.",
      );
    }
  };
  const exportBoard = async () => {
    if (!result.board) return;
    setExporting(true);
    try {
      const board = result.board;
      const model = {
        ...board.model,
        imageUrl: board.model.imageUrl
          ? await embedModel(board.model.imageUrl)
          : null,
      };
      download(
        new Blob([JSON.stringify({ ...board, model }, null, 2)], {
          type: "application/json",
        }),
        "storyboard.json",
      );
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "Storyboard tidak dapat diunduh.",
      );
    } finally {
      setExporting(false);
    }
  };
  return (
    <div className="admin-ui admin-page flex flex-col gap-4">
      <WorkspaceHeader
        title={
          <>
            <WorkspaceBack onBack={onBack} label="Semua alat Spark" />
            <Film />
            <span>Storyboard</span>
          </>
        }
      />
      {!parsed.success && (
        <Alert>
          Draft tidak valid. Simpan perubahan untuk memulai draft baru.
        </Alert>
      )}
      {notice && <Alert>{notice}</Alert>}
      <WorkflowSteps
        name="Storyboard"
        value={step}
        onChange={setStep}
        maxStep={result.board ? 2 : draft.productIds.length ? 1 : 0}
        steps={[{ label: "Produk" }, { label: "Frame" }, { label: "Prompt" }]}
      />
      <div className="workflow-stage">
        {step === 0 && (
          <section className="flex min-w-0 flex-col gap-4">
            <SparkPanel title="Produk">
              {draft.productIds.map((id) => {
                const product = products.find(
                  (item) => item.id === id && item.status === "PUBLISHED",
                );
                return (
                  <div key={id} className="flex min-w-0 items-center gap-2">
                    <div className="min-w-0 flex-1">
                      <ProductRow
                        name={product?.name ?? "Produk tidak tersedia"}
                        image={product?.image}
                      >
                        {product?.attributeJson && (
                          <Badge variant="outline">JSON tersedia</Badge>
                        )}
                      </ProductRow>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Lepas ${product?.name ?? "produk"}`}
                      onClick={() =>
                        patch({
                          productIds: draft.productIds.filter(
                            (item) => item !== id,
                          ),
                        })
                      }
                    >
                      <Trash2 />
                    </Button>
                  </div>
                );
              })}
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  disabled={draft.productIds.length >= 12}
                  onClick={() => setPicker(true)}
                >
                  <Plus data-icon="inline-start" />
                  Pilih produk
                </Button>
                {openProducts && (
                  <Button variant="ghost" onClick={() => openProducts()}>
                    Kelola data produk
                  </Button>
                )}
              </div>
            </SparkPanel>
            <ModelSelectorCard
              model={draft.model}
              onChange={(model) => patch({ model })}
            />
          </section>
        )}
        {step === 1 && (
          <section className="flex min-w-0 flex-col gap-4">
            <SparkPanel title="Pengaturan bersama">
              <SparkOptions
                label="Rasio gambar"
                appearance="ratios"
                value={draft.ratio}
                options={["9:16", "16:9", "1:1", "4:5"].map((value) => ({
                  value,
                  label: value,
                }))}
                onChange={(ratio) =>
                  patch({ ratio: ratio as Storyboard["ratio"] })
                }
              />
              <SparkTextField
                label="Latar dan pencahayaan"
                value={draft.setting}
                onChange={(setting) =>
                  patch({ setting: setting.slice(0, 2000) })
                }
                multiline
              />
              <SparkTextField
                label="Konsistensi antarframe"
                value={draft.continuity}
                onChange={(continuity) =>
                  patch({ continuity: continuity.slice(0, 2000) })
                }
                multiline
              />
            </SparkPanel>
            {draft.frames.map((frame, index) => (
              <SparkPanel
                key={frame.id}
                title={`${index + 1}. ${frame.title || "Frame"}`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Naikkan frame ${index + 1}`}
                    disabled={index === 0}
                    onClick={() => moveFrame(index, -1)}
                  >
                    <ArrowUp />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Turunkan frame ${index + 1}`}
                    disabled={index === draft.frames.length - 1}
                    onClick={() => moveFrame(index, 1)}
                  >
                    <ArrowDown />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Hapus frame ${index + 1}`}
                    disabled={draft.frames.length === 1}
                    onClick={() =>
                      patch({
                        frames: draft.frames.filter(
                          (item) => item.id !== frame.id,
                        ),
                      })
                    }
                  >
                    <Trash2 />
                  </Button>
                </div>
                <SparkTextField
                  label="Judul frame"
                  value={frame.title}
                  onChange={(title) =>
                    updateFrame(frame.id, { title: title.slice(0, 120) })
                  }
                />
                <SparkTextField
                  label="Komposisi gambar"
                  value={frame.visual}
                  onChange={(visual) =>
                    updateFrame(frame.id, { visual: visual.slice(0, 2000) })
                  }
                  multiline
                />
                <SparkTextField
                  label="Gerakan dari gambar"
                  value={frame.motion}
                  onChange={(motion) =>
                    updateFrame(frame.id, { motion: motion.slice(0, 2000) })
                  }
                  multiline
                />
                <SparkCounter
                  label="Durasi klip (detik)"
                  value={frame.seconds}
                  min={1}
                  max={20}
                  onChange={(seconds) =>
                    updateFrame(frame.id, { seconds: Math.round(seconds) })
                  }
                />
              </SparkPanel>
            ))}
            <Button
              variant="outline"
              disabled={draft.frames.length >= 12}
              onClick={() =>
                patch({
                  frames: [
                    ...draft.frames,
                    createStoryboardFrame(draft.frames.length),
                  ],
                })
              }
            >
              <Plus data-icon="inline-start" />
              Tambah frame
            </Button>
          </section>
        )}
        {step === 2 && (
          <section className="flex min-w-0 flex-col gap-4">
            {result.board && currentFrame ? (
              <>
                <p className="text-sm text-muted-foreground">
                  {result.board.frames.length} frame ·{" "}
                  {result.board.totalSeconds} detik. Buat setiap gambar
                  terpisah, lalu gunakan gambar itu sebagai frame awal klipnya.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    onClick={() => void copy(storyboardText(result.board!))}
                  >
                    <Copy data-icon="inline-start" />
                    Salin semua
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() =>
                      download(
                        new Blob([storyboardText(result.board!)], {
                          type: "text/plain",
                        }),
                        "storyboard.txt",
                      )
                    }
                  >
                    <Download data-icon="inline-start" />
                    Unduh TXT
                  </Button>
                  <Button
                    variant="outline"
                    disabled={exporting}
                    onClick={() => void exportBoard()}
                  >
                    <Download data-icon="inline-start" />
                    Unduh JSON dan referensi
                  </Button>
                </div>
                <SparkPanel title="Referensi gambar">
                  <div className="flex flex-wrap gap-3">
                    {result.board.products.flatMap((product, productIndex) =>
                      product.references.map((photo, photoIndex) => (
                        <a
                          key={`${product.productId}:${photo.id}`}
                          href={photo.src}
                          download={`product-${productIndex + 1}-${photoIndex + 1}.png`}
                          className="flex w-28 flex-col gap-1 text-xs"
                        >
                          <img
                            src={photo.src}
                            alt={photo.label}
                            className="aspect-square w-full object-contain"
                          />
                          <span>
                            PRODUCT {productIndex + 1} · {photo.label}
                          </span>
                        </a>
                      )),
                    )}
                    {result.board.model.imageUrl && (
                      <a
                        href={result.board.model.imageUrl}
                        download="model.png"
                        className="flex w-44 flex-col gap-1 text-xs"
                      >
                        <img
                          src={result.board.model.imageUrl}
                          alt="Referensi model"
                          className="aspect-video w-full object-contain"
                        />
                        <span>MODEL</span>
                      </a>
                    )}
                  </div>
                </SparkPanel>
                <SparkPanel title="Prompt per frame">
                  <SparkOptions
                    label="Frame"
                    value={currentFrame.id}
                    options={result.board.frames.map((frame, index) => ({
                      value: frame.id,
                      label: `${index + 1}. ${frame.title}`,
                    }))}
                    onChange={setActiveFrame}
                  />
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="outline"
                      onClick={() => void copy(currentFrame.imagePrompt)}
                    >
                      Salin prompt gambar
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => void copy(currentFrame.videoPrompt)}
                    >
                      Salin prompt video · {currentFrame.seconds} detik
                    </Button>
                  </div>
                  <h4 className="text-sm font-medium">Prompt gambar</h4>
                  <pre className="whitespace-pre-wrap break-words text-xs">
                    {currentFrame.imagePrompt}
                  </pre>
                  <h4 className="text-sm font-medium">Prompt video</h4>
                  <pre className="whitespace-pre-wrap break-words text-xs">
                    {currentFrame.videoPrompt}
                  </pre>
                </SparkPanel>
              </>
            ) : (
              <Alert>{result.error}</Alert>
            )}
          </section>
        )}
      </div>
      {step < 2 && result.error && draft.productIds.length > 0 && (
        <p role="status" className="text-sm text-muted-foreground">
          {result.error}
        </p>
      )}
      <WorkflowFooter
        onBack={step ? () => setStep(step - 1) : undefined}
        onNext={step < 2 ? () => setStep(step + 1) : undefined}
        nextDisabled={step === 0 ? !draft.productIds.length : !result.board}
        nextLabel={step === 1 ? "Lihat prompt" : "Berikutnya"}
      />
      <ProductPickerModal
        isOpen={picker}
        onOpenChange={setPicker}
        title="Pilih produk storyboard"
        products={products.filter(
          (product) => !draft.productIds.includes(product.id),
        )}
        categories={categories}
        onSelect={(product) => {
          patch({ productIds: [...draft.productIds, product.id] });
          setPicker(false);
        }}
      />
    </div>
  );
}
