import { sourceSignature } from "../../source-signature";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Copy,
  Download,
  Film,
  Ellipsis,
  RefreshCw,
  Shirt,
  MapPin,
  Plus,
  Sun,
  Trash2,
} from "lucide-react";
import {
  createStoryboard,
  createStoryboardFrame,
  createStoryboardDirection,
  resolveStoryboardPrimaryShot,
  resolveStoryboardPrimaryImage,
  storyboardSchema,
  type Storyboard,
  type StoryboardFrame,
} from "@evetry/core/storyboard";
import type { CuratedCategory, CuratedProduct } from "@evetry/core/types";
import { SETTINGS_OPTIONS } from "@evetry/core/video-settings";
import { download } from "@evetry/core/projects";
import { composeModelPhoto } from "@evetry/core/images/model-photo";
import { Alert } from "@evetry/ui/components/ui/alert";
import { Button } from "@evetry/ui/components/ui/button";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@evetry/ui/components/ui/toggle-group";
import { Badge } from "@evetry/ui/components/ui/badge";
import { FieldGroup } from "@evetry/ui/components/ui/field";
import { WorkspaceHeader } from "@evetry/ui/components/workspace-header";
import { WorkspaceBack } from "@evetry/ui/components/workspace-navigation";
import {
  SparkActionRow,
  SparkSheet,
  SparkChoice,
  SparkOptions,
  SparkPanel,
  SparkSettingsSection,
  SparkTextField,
} from "@evetry/ui/mobile";
import { useMagicState, useProductsNavigation } from "../../magic-state";
import { WorkflowFooter, WorkflowSteps } from "../../workflow";
import { ModelSelectorCard } from "../mix-match/ModelSelectorCard";
import { ProductPickerModal } from "../shared/ProductPickerModal";
import { ReferenceDocumentResult } from "../shared/ReferenceDocument";
import { ProductReferenceResult } from "../shared/ProductReferences";
import { renderReferenceDocument } from "../engine/lookbook-sheet";
import { currentModel, modelDescriptionInfo } from "../model-presets";
import { useModelReference } from "../shared/model-reference";
import { LIGHTING_OPTIONS } from "../visual-options";
import {
  buildStoryboard,
  buildStoryboardPrimary,
  storyboardText,
  storyboardDocumentOptions,
  storyboardSheetPrompt,
} from "./storyboard-engine";
import { PromptResult } from "./StoryboardPromptResult";
import { StoryboardFrameImages } from "./StoryboardFrameImages";
import { StoryboardFrameRail } from "./StoryboardFrameRail";
import { StoryboardFrameControls } from "./StoryboardFrameControls";
import { StoryboardVisualControls } from "./StoryboardVisualControls";
import {
  StoryboardImageUpload,
  storyboardImageFilename,
} from "./StoryboardImageUpload";
import { createStoryboardProductStyle } from "@evetry/core/storyboard";
import { sparkCategoryName } from "@evetry/core/product-presentation";
import { ProductPresentationControls } from "../shared/ProductPresentationControls";
import { selectLibraryProduct } from "../../product-data";
import { productReferencePhotos } from "../shared/product-reference-photos";
import { changeStoryboardProduct } from "./storyboard-products";
import { STORYBOARD_TEMPLATES } from "./storyboard-templates";
import { StoryboardMusicPreview } from "./StoryboardMusicPreview";
import {
  createStoryboardRearFrame,
  storyboardRearPhotos,
} from "./rear-reference";
import { StoryboardBackgroundReference } from "./StoryboardBackgroundReference";
import type { StoryboardBackgroundPhoto } from "./background-photos";

function framePrompts(
  frame: ReturnType<typeof buildStoryboard>["frames"][number],
) {
  return [
    {
      kind: "start",
      title: "Prompt gambar awal",
      text: frame.requiresStartImage ? frame.imagePrompt : undefined,
    },
    { kind: "end", title: "Prompt gambar akhir", text: frame.endImagePrompt },
    { kind: "video", title: "Prompt video", text: frame.videoPrompt },
  ].flatMap(({ kind, title, text }) =>
    text ? [{ kind, title, text, key: `${kind}-${frame.id}` }] : [],
  );
}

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
  backgroundPhotos = [],
}: {
  products: CuratedProduct[];
  categories?: CuratedCategory[];
  onBack?: () => void;
  backgroundPhotos?: readonly StoryboardBackgroundPhoto[];
}) {
  const [fallback] = useState(createStoryboard);
  const [stored, setStored] = useMagicState<unknown>(
    "draft.v1",
    () => fallback,
  );
  const parsed = storyboardSchema.safeParse(stored);
  const draft = parsed.success ? parsed.data : fallback;
  const savePrompt = (key: string, text: string) => {
    const unedited = { ...draft, promptEdits: undefined };
    const board =
      key === "primary" ? null : buildStoryboard(unedited, products);
    const generated =
      key === "primary"
        ? buildStoryboardPrimary(unedited, products).primaryPhotoPrompt
        : key === "sheet"
          ? storyboardSheetPrompt(board!)
          : board!.frames
              .flatMap((frame) => [
                [`start-${frame.id}`, frame.imagePrompt],
                [`end-${frame.id}`, frame.endImagePrompt],
                [`video-${frame.id}`, frame.videoPrompt],
              ])
              .find(([id]) => id === key)?.[1];
    if (generated)
      patch({
        promptEdits: {
          ...draft.promptEdits,
          [key]: { source: sourceSignature(generated), text },
        },
      });
  };
  const primaryShot = resolveStoryboardPrimaryShot(draft);
  const [step, setStep] = useState(0);
  const [resultView, setResultView] = useState<"frame" | "shared">("frame");
  const [picker, setPicker] = useState(false);
  const [productOptionsId, setProductOptionsId] = useState<string | null>(null);
  const [replaceProductId, setReplaceProductId] = useState<string | null>(null);
  const [productOptionsOpen, setProductOptionsOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [exporting, setExporting] = useState(false);
  const [selectedFrameId, setSelectedFrameId] = useState("");
  const [pendingTemplateId, setPendingTemplateId] = useState<string | null>(
    null,
  );
  const pendingTemplate = STORYBOARD_TEMPLATES.find(
    (item) => item.id === pendingTemplateId,
  );
  const [copied, setCopied] = useState("");
  const [copiedFramePrompts, setCopiedFramePrompts] = useMagicState<
    Record<string, string>
  >("copied-frame-prompts", {});
  const openProducts = useProductsNavigation();
  const modelReference = useModelReference(draft.model);
  const primary = useMemo(() => {
    try {
      return { value: buildStoryboardPrimary(draft, products), error: "" };
    } catch (error) {
      return {
        value: null,
        error:
          error instanceof Error
            ? error.message
            : "Pengaturan foto utama belum lengkap.",
      };
    }
  }, [stored, products, fallback]);
  const result = useMemo(() => {
    try {
      return { board: buildStoryboard(draft, products), error: "" };
    } catch (error) {
      return {
        board: null,
        error:
          error instanceof Error
            ? error.message
            : "Pengaturan klip belum lengkap.",
      };
    }
  }, [stored, products, fallback]);
  const sourcesReady =
    draft.productIds.length > 0 &&
    draft.productIds.every((id) =>
      products.some(
        (product) =>
          product.id === id &&
          product.status === "PUBLISHED" &&
          Boolean(
            product.image || product.photos?.some((photo) => photo.image),
          ),
      ),
    );
  const resolvedModel = currentModel(draft.model);
  const modelReady =
    resolvedModel.sourceType === "external" || Boolean(resolvedModel.imageUrl);
  const maxStep = sourcesReady && modelReady && primary.value ? 2 : 0;
  const currentStep = Math.min(step, maxStep);
  const primaryImageUrl =
    primary.value?.primaryImageUrl ?? draft.primaryImageUrl;
  const activeIndex = Math.max(
    0,
    draft.frames.findIndex((frame) => frame.id === selectedFrameId),
  );
  const activeFrame = draft.frames[activeIndex];
  const activeResult = result.board?.frames[activeIndex];
  const framePromptSignatures = useMemo(() => {
    return new Map(
      result.board?.frames.flatMap((frame) =>
        framePrompts(frame).map(
          ({ key, text }) => [key, sourceSignature(text)] as const,
        ),
      ),
    );
  }, [result.board]);
  const copiedFrameIds = new Set(
    result.board?.frames
      .filter((frame) =>
        framePrompts(frame).every(
          ({ key }) =>
            copiedFramePrompts?.[key] === framePromptSignatures.get(key),
        ),
      )
      .map((frame) => frame.id),
  );
  const goToResultFrame = (index: number) => {
    const frame = draft.frames[index];
    if (!frame) return;
    setSelectedFrameId(frame.id);
  };
  const selectedProducts = draft.productIds
    .map((id) => products.find((product) => product.id === id))
    .filter((product): product is CuratedProduct => Boolean(product));

  const patch = (change: Partial<Storyboard>) => {
    setStored((current: unknown) => {
      const parsedCurrent = storyboardSchema.safeParse(current);
      const latest = parsedCurrent.success ? parsedCurrent.data : fallback;
      return {
        ...latest,
        primaryShot: resolveStoryboardPrimaryShot(latest),
        primaryImageUrl: resolveStoryboardPrimaryImage(latest),
        primaryImageSignature:
          latest.primaryImageSignature ?? primary.value?.primarySignature,
        ...change,
      };
    });
    setCopied("");
    setNotice("");
  };
  useEffect(() => {
    if (
      primary.value?.primaryImageUrl &&
      (!draft.primaryShot || !draft.primaryImageSignature)
    ) {
      patch({
        primaryShot,
        primaryImageUrl: primary.value.primaryImageUrl,
        primaryImageSignature: primary.value.primarySignature,
      });
    }
  }, [stored, primary.value?.primarySignature]);

  const updateFrame = (id: string, change: Partial<StoryboardFrame>) => {
    setStored((current: unknown) => {
      const parsedCurrent = storyboardSchema.safeParse(current);
      const latest = parsedCurrent.success ? parsedCurrent.data : fallback;
      return {
        ...latest,
        primaryShot: resolveStoryboardPrimaryShot(latest),
        primaryImageUrl: resolveStoryboardPrimaryImage(latest),
        frames: latest.frames.map((frame) =>
          frame.id === id ? { ...frame, ...change } : frame,
        ),
      };
    });
    setCopied("");
    setNotice("");
  };
  const copy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      if (key === "all" || framePromptSignatures.has(key)) {
        setCopiedFramePrompts((previous) =>
          Object.fromEntries(
            [...framePromptSignatures].flatMap(([promptKey, signature]) => {
              const saved =
                key === "all" || key === promptKey
                  ? signature
                  : previous?.[promptKey];
              return saved ? [[promptKey, saved]] : [];
            }),
          ),
        );
      }
      setCopied(key);
      setNotice("");
    } catch {
      setNotice(
        "Prompt tidak dapat disalin. Pilih teks prompt atau unduh TXT.",
      );
    }
  };
  const addFrame = () => {
    if (draft.frames.length >= 12) return;
    const frame = createStoryboardFrame(draft.frames.length);
    patch({ frames: [...draft.frames, frame] });
    setSelectedFrameId(frame.id);
  };
  const moveFrame = (offset: number) => {
    const target = activeIndex + offset;
    if (target < 0 || target >= draft.frames.length) return;
    const frames = [...draft.frames];
    [frames[target], frames[activeIndex]] = [
      frames[activeIndex],
      frames[target],
    ];
    patch({ frames });
  };
  const exportBoard = async () => {
    if (!result.board) return;
    setExporting(true);
    try {
      const board = result.board;
      const description = modelDescriptionInfo(board.model)
        .sections.map((section) => `${section.label} ${section.text}`)
        .join(" ");
      const model = {
        ...board.model,
        imageUrl: board.model.imageUrl
          ? await embedModel(
              await composeModelPhoto({ ...board.model, description }),
            )
          : null,
        portraitUrl: undefined,
      };
      const referenceDocument = (
        await renderReferenceDocument(storyboardDocumentOptions(board))
      ).toDataURL("image/png");
      download(
        new Blob(
          [
            JSON.stringify(
              {
                ...board,
                model,
                sheetPrompt: storyboardSheetPrompt(board),
                referenceDocument,
              },
              null,
              2,
            ),
          ],
          { type: "application/json" },
        ),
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

  const optionsProduct = products.find(
    (product) => product.id === productOptionsId,
  );
  const optionsStyle = optionsProduct
    ? (primaryShot.direction?.productStyles.find(
        (style) => style.productId === optionsProduct.id,
      ) ?? createStoryboardProductStyle(optionsProduct.id))
    : null;

  const productList = (
    <div className="spark-outfit-list">
      {draft.productIds.map((id) => {
        const product = products.find((item) => item.id === id);
        return (
          <div key={id} className="spark-outfit-item">
            <div className="spark-outfit-row">
              <SparkActionRow
                label={
                  product ? sparkCategoryName(product) : "Produk tidak tersedia"
                }
                value={product?.name ?? "Pilih ulang produk"}
                icon={
                  product?.image ? (
                    <img src={product.image} alt="" />
                  ) : (
                    <Shirt />
                  )
                }
                onClick={() => {
                  setReplaceProductId(id);
                  setPicker(true);
                }}
              />
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Opsi ${product?.name ?? "produk"}`}
                onClick={() => {
                  setProductOptionsId(id);
                  setProductOptionsOpen(true);
                }}
              >
                <Ellipsis />
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );
  const referencePreview = primaryImageUrl && (
    <img
      src={primaryImageUrl}
      alt="Foto utama storyboard"
      className="h-auto w-full"
    />
  );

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
        value={currentStep}
        maxStep={maxStep}
        onChange={setStep}
        steps={[{ label: "Siapkan" }, { label: "Susun" }, { label: "Hasil" }]}
      />
      <div className="workflow-stage">
        {currentStep === 0 && (
          <section className="flex min-w-0 flex-col gap-4">
            <SparkPanel
              title="Produk pilihan"
              description={`${draft.productIds.length} dipilih`}
            >
              {draft.productIds.length ? (
                productList
              ) : (
                <p className="text-sm text-muted-foreground">
                  Belum ada produk dipilih.
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  disabled={draft.productIds.length >= 12}
                  onClick={() => {
                    setReplaceProductId(null);
                    setPicker(true);
                  }}
                >
                  <Plus data-icon="inline-start" />
                  Pilih produk
                </Button>
                {openProducts && (
                  <Button variant="ghost" onClick={() => openProducts()}>
                    Kelola produk
                  </Button>
                )}
              </div>
              {draft.productIds.length > 1 && (
                <SparkChoice
                  label="Fokus foto utama"
                  value={primaryShot.focusProductId ?? ""}
                  options={[
                    { value: "", label: "Semua produk seimbang" },
                    ...selectedProducts.map((product) => ({
                      value: product.id,
                      label: product.name,
                    })),
                  ]}
                  onChange={(id) =>
                    patch({
                      primaryShot: {
                        ...primaryShot,
                        focusProductId: id || null,
                      },
                    })
                  }
                />
              )}
              {referencePreview && (
                <SparkSettingsSection
                  title="Foto utama"
                  summary="Lihat referensi yang tersimpan"
                >
                  {referencePreview}
                </SparkSettingsSection>
              )}
            </SparkPanel>

            <SparkPanel title="Model" rows>
              <SparkSettingsSection
                title="Model referensi"
                summary={resolvedModel.name || "Pilih model"}
              >
                <ModelSelectorCard
                  model={draft.model}
                  onChange={(model) => patch({ model })}
                />
              </SparkSettingsSection>
            </SparkPanel>
            <div className="spark-editor-stack">
              <SparkPanel title="Format hasil">
                <SparkOptions
                  label="Rasio foto"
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
              </SparkPanel>
              <SparkPanel title="Pengaturan foto" rows>
                <SparkSettingsSection
                  title="Background"
                  summary={
                    draft.backgroundReference
                      ? "Foto referensi dipilih"
                      : "Latar dan lokasi"
                  }
                >
                  <StoryboardBackgroundReference
                    photos={backgroundPhotos}
                    value={draft.backgroundReference}
                    onChange={(backgroundReference) =>
                      patch({ backgroundReference })
                    }
                    onError={setNotice}
                  />
                </SparkSettingsSection>
                <SparkSettingsSection
                  title="Catatan foto"
                  summary={draft.setting || "Latar dan batasan konsistensi"}
                >
                  <SparkTextField
                    label="Catatan latar"
                    aiKind="notes"
                    value={draft.setting}
                    maxLength={2000}
                    multiline
                    onChange={(setting) => patch({ setting })}
                  />
                  <SparkTextField
                    label="Batasan konsistensi"
                    aiKind="notes"
                    value={draft.continuity}
                    maxLength={2000}
                    multiline
                    onChange={(continuity) => patch({ continuity })}
                  />
                </SparkSettingsSection>
                <SparkSettingsSection
                  title="Arah visual"
                  summary="Komposisi, pose, kamera dan fokus"
                >
                  <StoryboardVisualControls
                    productControls={false}
                    referenceBackground={Boolean(draft.backgroundReference)}
                    hasModel={draft.model.sourceType !== "external"}
                    shot={primaryShot}
                    products={selectedProducts}
                    onChange={(change) =>
                      patch({ primaryShot: { ...primaryShot, ...change } })
                    }
                  >
                    {!draft.backgroundReference && (
                      <SparkChoice
                        label="Latar dan lokasi"
                        value={draft.settingPreset}
                        options={SETTINGS_OPTIONS}
                        icon={<MapPin />}
                        onChange={(settingPreset) => patch({ settingPreset })}
                      />
                    )}
                    {!draft.backgroundReference && (
                      <SparkChoice
                        label="Pencahayaan"
                        value={draft.lightingPreset}
                        options={LIGHTING_OPTIONS}
                        icon={<Sun />}
                        onChange={(lightingPreset) => patch({ lightingPreset })}
                      />
                    )}
                  </StoryboardVisualControls>
                </SparkSettingsSection>
              </SparkPanel>
            </div>
            {primary.error && draft.productIds.length > 0 && (
              <Alert>{primary.error}</Alert>
            )}
          </section>
        )}
        {currentStep === 1 && (
          <section className="flex min-w-0 flex-col gap-4">
            <SparkPanel title="Susun adegan">
              <div className="spark-row-group">
                {referencePreview && (
                  <SparkSettingsSection
                    title="Foto utama"
                    summary="Lihat referensi adegan"
                  >
                    {referencePreview}
                  </SparkSettingsSection>
                )}
                <SparkChoice
                  label="Templat urutan klip"
                  value=""
                  options={STORYBOARD_TEMPLATES.map((template) => ({
                    value: template.id,
                    label: template.label,
                    description: template.description,
                  }))}
                  onChange={(id) => {
                    setPendingTemplateId(id);
                  }}
                />
                {draft.frames.length < 12 &&
                  storyboardRearPhotos(selectedProducts).length > 0 && (
                    <SparkChoice
                      label="Tambah adegan tampak belakang"
                      description="Pilih hanya foto yang benar-benar memperlihatkan belakang produk. Foto ini ikut disertakan dalam lembar referensi."
                      value=""
                      options={storyboardRearPhotos(
                        products.filter((product) =>
                          draft.productIds.includes(product.id),
                        ),
                      )}
                      onChange={(value) => {
                        const photo = storyboardRearPhotos(
                          products.filter((product) =>
                            draft.productIds.includes(product.id),
                          ),
                        ).find((photo) => photo.value === value);
                        if (!photo || draft.frames.length >= 12) return;
                        const frame = createStoryboardRearFrame(
                          draft.frames.length,
                          photo.reference,
                          activeFrame.bodyFraming,
                        );
                        patch({ frames: [...draft.frames, frame] });
                        setSelectedFrameId(frame.id);
                      }}
                    />
                  )}
              </div>
              <StoryboardFrameRail
                frames={draft.frames}
                value={activeFrame.id}
                onChange={setSelectedFrameId}
                onAdd={addFrame}
              />
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Geser klip ke kiri"
                  disabled={activeIndex === 0}
                  onClick={() => moveFrame(-1)}
                >
                  <ArrowLeft />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Geser klip ke kanan"
                  disabled={activeIndex === draft.frames.length - 1}
                  onClick={() => moveFrame(1)}
                >
                  <ArrowRight />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Hapus klip"
                  disabled={draft.frames.length === 1}
                  onClick={() => {
                    patch({
                      frames: draft.frames.filter(
                        (frame) => frame.id !== activeFrame.id,
                      ),
                    });
                    setSelectedFrameId("");
                  }}
                >
                  <Trash2 />
                </Button>
              </div>
            </SparkPanel>
            <StoryboardFrameControls
              backgroundPhotos={backgroundPhotos}
              key={activeFrame.id}
              frame={activeFrame}
              products={selectedProducts}
              frameNumber={activeIndex + 1}
              onError={setNotice}
              previousDirection={draft.frames[activeIndex - 1]?.direction}
              onChange={(change) => updateFrame(activeFrame.id, change)}
              onApplyAll={(direction) =>
                patch({
                  frames: draft.frames.map((frame) => ({
                    ...frame,
                    direction: structuredClone(direction),
                  })),
                })
              }
            />

            {result.error && <Alert>{result.error}</Alert>}
          </section>
        )}

        {currentStep === 2 && primary.value && (
          <section className="flex min-w-0 flex-col gap-4">
            {result.board && activeResult && (
              <ToggleGroup
                variant="outline"
                value={[resultView]}
                className="w-full"
                aria-label="Tampilan hasil"
                onValueChange={(next) => {
                  if (next[0] === "frame" || next[0] === "shared")
                    setResultView(next[0]);
                }}
              >
                <ToggleGroupItem value="frame" className="min-h-11 flex-1">
                  Per frame
                </ToggleGroupItem>
                <ToggleGroupItem value="shared" className="min-h-11 flex-1">
                  Dokumen &amp; ekspor
                </ToggleGroupItem>
              </ToggleGroup>
            )}
            {resultView === "frame" && result.board && activeResult ? (
              <section
                aria-label="Hasil per frame"
                className="flex min-w-0 flex-col gap-4"
              >
                <SparkPanel
                  title={activeFrame.title || "Tanpa judul"}
                  description={
                    "Frame " +
                    (activeIndex + 1) +
                    " dari " +
                    draft.frames.length +
                    " · " +
                    activeFrame.seconds +
                    " detik"
                  }
                  actions={
                    <div className="flex shrink-0 gap-1">
                      <Button
                        variant="outline"
                        size="icon"
                        aria-label="Frame sebelumnya"
                        disabled={activeIndex === 0}
                        onClick={() => goToResultFrame(activeIndex - 1)}
                      >
                        <ArrowLeft />
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        aria-label="Frame berikutnya"
                        disabled={activeIndex === draft.frames.length - 1}
                        onClick={() => goToResultFrame(activeIndex + 1)}
                      >
                        <ArrowRight />
                      </Button>
                    </div>
                  }
                >
                  <StoryboardFrameRail
                    previewImages={result.board.frames.map(
                      (frame) => frame.videoStartImageUrl,
                    )}
                    copiedFrameIds={copiedFrameIds}
                    frames={draft.frames}
                    value={activeFrame.id}
                    onChange={setSelectedFrameId}
                  />
                  <div className="divide-y divide-border">
                    {!activeResult.requiresStartImage && (
                      <p className="pb-3 text-sm text-muted-foreground">
                        Gambar awal memakai foto utama.
                      </p>
                    )}
                    {framePrompts(activeResult).map(
                      ({ kind, title, text, key }) => (
                        <PromptResult
                          key={key}
                          compact
                          kind={kind === "video" ? "video" : "image"}
                          title={title}
                          prompt={text}
                          onCopy={() => void copy(text, key)}
                          onChange={(value) => savePrompt(key, value)}
                          copied={copied === key}
                        />
                      ),
                    )}
                  </div>
                </SparkPanel>
                <StoryboardFrameImages
                  key={activeResult.id}
                  frame={activeResult}
                  index={activeIndex}
                  onChange={(change) => updateFrame(activeResult.id, change)}
                  onError={setNotice}
                />
              </section>
            ) : (
              <>
                <PromptResult
                  title="Prompt foto utama"
                  prompt={primary.value.primaryPhotoPrompt}
                  onChange={(text) => savePrompt("primary", text)}
                  onCopy={() =>
                    void copy(primary.value!.primaryPhotoPrompt, "primary")
                  }
                  copied={copied === "primary"}
                />

                {result.board ? (
                  <>
                    {" "}
                    <PromptResult
                      title="Prompt lembar storyboard"
                      prompt={storyboardSheetPrompt(result.board)}
                      onChange={(text) => savePrompt("sheet", text)}
                      onCopy={() =>
                        void copy(storyboardSheetPrompt(result.board!), "sheet")
                      }
                      copied={copied === "sheet"}
                    />
                  </>
                ) : (
                  <SparkPanel title="Hasil adegan belum tersedia">
                    <Alert>{result.error}</Alert>
                    <Button variant="outline" onClick={() => setStep(1)}>
                      Perbaiki susunan
                    </Button>
                  </SparkPanel>
                )}
                <div className="spark-editor-stack">
                  <SparkPanel title="Referensi untuk membuat foto utama">
                    <ReferenceDocumentResult
                      options={storyboardDocumentOptions(primary.value)}
                      filename="storyboard-sumber-foto-utama.png"
                    />
                    {draft.backgroundReference?.imageUrl && (
                      <ProductReferenceResult
                        sheet={draft.backgroundReference.imageUrl}
                        imageLabel="BACKGROUND REFERENCE"
                        filename={storyboardImageFilename(
                          draft.backgroundReference.imageUrl,
                          "background-reference",
                        )}
                      />
                    )}
                  </SparkPanel>
                </div>
                <SparkPanel
                  title="Arsip foto utama (opsional)"
                  description="Foto dapat tetap digunakan di aplikasi tujuan. Unggah hanya jika ingin menyimpan salinan di Lab."
                >
                  {primaryImageUrl && (
                    <ProductReferenceResult
                      sheet={primaryImageUrl}
                      imageLabel="foto utama"
                      filename={storyboardImageFilename(
                        primaryImageUrl!,
                        "storyboard-foto-utama",
                      )}
                    />
                  )}
                  {primaryImageUrl && (
                    <Badge
                      variant={
                        primary.value.primaryReady ? "secondary" : "outline"
                      }
                    >
                      {primary.value.primaryReady
                        ? "Foto utama tersimpan"
                        : "Pengaturan foto telah berubah"}
                    </Badge>
                  )}
                  {primaryImageUrl && !primary.value.primaryReady && (
                    <Alert>
                      Arsip foto ini memakai pengaturan sebelumnya. Prompt tetap
                      bisa dilanjutkan memakai hasil di aplikasi tujuan.
                    </Alert>
                  )}
                  <StoryboardImageUpload
                    label={
                      primaryImageUrl
                        ? "Ganti foto utama"
                        : "Unggah hasil foto utama"
                    }
                    onError={setNotice}
                    onImage={(primaryImageUrl) =>
                      patch({
                        primaryImageUrl,
                        primaryImageSignature: primary.value!.primarySignature,
                      })
                    }
                  />
                </SparkPanel>
                {modelReference.error && <Alert>{modelReference.error}</Alert>}
                {modelReference.imageUrl && (
                  <>
                    <ProductReferenceResult
                      sheet={modelReference.imageUrl}
                      filename="storyboard-model.png"
                    />
                  </>
                )}

                {result.board && (
                  <>
                    <div className="spark-editor-columns">
                      <SparkPanel
                        title="Referensi model dan produk"
                        description="Foto utama adegan disertakan terpisah dari lembar ini."
                      >
                        <ReferenceDocumentResult
                          options={storyboardDocumentOptions(result.board)}
                          filename="storyboard-referensi.png"
                        />
                        {draft.frames.some(
                          (frame) => frame.backgroundReference?.imageUrl,
                        ) && (
                          <>
                            <div className="flex flex-col gap-4 pt-3">
                              {draft.frames.map(
                                (frame, index) =>
                                  frame.backgroundReference?.imageUrl && (
                                    <ProductReferenceResult
                                      key={frame.id}
                                      sheet={frame.backgroundReference.imageUrl}
                                      imageLabel={`FRAME ${index + 1} BACKGROUND`}
                                      filename={storyboardImageFilename(
                                        frame.backgroundReference.imageUrl,
                                        `frame-${index + 1}-background`,
                                      )}
                                    />
                                  ),
                              )}
                            </div>
                          </>
                        )}
                      </SparkPanel>
                    </div>
                    <SparkPanel
                      title="Arsip lembar storyboard (opsional)"
                      description="Gunakan lembar yang sudah dibuat langsung di aplikasi tujuan. Unggahan ini hanya untuk menyimpan salinan di Lab."
                    >
                      {draft.sheetImageUrl && (
                        <ProductReferenceResult
                          sheet={draft.sheetImageUrl}
                          imageLabel="lembar storyboard"
                          filename={storyboardImageFilename(
                            draft.sheetImageUrl,
                            "storyboard-lembar",
                          )}
                        />
                      )}
                      <StoryboardImageUpload
                        label={
                          draft.sheetImageUrl
                            ? "Ganti lembar storyboard"
                            : "Unggah lembar storyboard"
                        }
                        onError={setNotice}
                        onImage={(sheetImageUrl) =>
                          patch({
                            sheetImageUrl,
                            sheetApprovalSignature: undefined,
                          })
                        }
                      />
                    </SparkPanel>

                    <SparkPanel title="Ekspor storyboard">
                      <div className="flex flex-wrap gap-2">
                        <Button
                          variant="outline"
                          onClick={() =>
                            void copy(storyboardText(result.board!), "all")
                          }
                        >
                          <Copy data-icon="inline-start" />
                          {copied === "all" ? "Tersalin" : "Salin semua prompt"}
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
                          {exporting ? "Menyiapkan…" : "Unduh JSON"}
                        </Button>
                      </div>
                    </SparkPanel>
                  </>
                )}
              </>
            )}
          </section>
        )}
      </div>
      <WorkflowFooter
        status={
          currentStep === 0
            ? !sourcesReady
              ? "Pilih produk dengan foto."
              : !modelReady
                ? "Unggah foto model atau pilih model lain."
                : primary.error || undefined
            : currentStep === 1
              ? result.error || undefined
              : undefined
        }
        onBack={currentStep > 0 ? () => setStep(currentStep - 1) : undefined}
        onNext={currentStep < 2 ? () => setStep(currentStep + 1) : undefined}
        nextDisabled={currentStep >= maxStep}
        nextLabel={currentStep === 0 ? "Susun adegan" : "Buka hasil"}
      />
      <SparkSheet
        open={Boolean(pendingTemplate)}
        onOpenChange={(open) => {
          if (!open) setPendingTemplateId(null);
        }}
        title="Terapkan templat"
      >
        {pendingTemplate && (
          <>
            <p className="text-sm font-medium">{pendingTemplate.label}</p>
            <p className="text-sm text-muted-foreground">
              {pendingTemplate.frames.length} klip ·{" "}
              {pendingTemplate.frames.reduce(
                (sum, frame) => sum + frame.seconds,
                0,
              )}{" "}
              detik. Mengganti susunan dan arahan klip saat ini.
            </p>
            <ol className="flex flex-col gap-2">
              {pendingTemplate.frames.map((frame, index) => (
                <li key={index} className="flex justify-between gap-3 text-sm">
                  <span>
                    {index + 1}. {frame.title}
                  </span>
                  <span className="shrink-0 text-muted-foreground">
                    {frame.seconds} dtk
                  </span>
                </li>
              ))}
            </ol>
            <StoryboardMusicPreview key={pendingTemplate.id} templateId={pendingTemplate.id} />
            <Button
              onClick={() => {
                const frames = pendingTemplate.frames.map((frame) => ({
                  ...frame,
                  id: crypto.randomUUID(),
                  startSource: "derived" as const,
                }));
                patch({ frames });
                setSelectedFrameId(frames[0].id);
                setPendingTemplateId(null);
              }}
            >
              Terapkan templat
            </Button>
          </>
        )}
      </SparkSheet>
      <SparkSheet
        mode="drawer"
        open={productOptionsOpen}
        onOpenChange={setProductOptionsOpen}
        title={
          optionsProduct ? sparkCategoryName(optionsProduct) : "Opsi produk"
        }
        description={optionsProduct?.name}
      >
        <SparkActionRow
          label="Ganti produk"
          icon={<RefreshCw />}
          onClick={() => {
            setReplaceProductId(productOptionsId);
            setProductOptionsOpen(false);
            setPicker(true);
          }}
        />
        <SparkActionRow
          label="Lepas produk"
          icon={<Trash2 />}
          onClick={() => {
            if (productOptionsId)
              patch(changeStoryboardProduct(draft, productOptionsId, null));
            setProductOptionsOpen(false);
          }}
        />
        {optionsProduct && optionsStyle && (
          <FieldGroup className="pt-3">
            {openProducts && (
              <Button
                variant="outline"
                onClick={() => {
                  setProductOptionsOpen(false);
                  openProducts(optionsProduct.id);
                }}
              >
                Kelola data produk
              </Button>
            )}
            <ProductPresentationControls
              referencePhotos={productReferencePhotos(
                selectLibraryProduct(optionsProduct),
              )}
              product={optionsProduct}
              value={optionsStyle}
              onChange={(change) => {
                const direction =
                  primaryShot.direction ?? createStoryboardDirection();
                patch({
                  primaryShot: {
                    ...primaryShot,
                    direction: {
                      ...direction,
                      productStyles: [
                        ...direction.productStyles.filter(
                          (style) => style.productId !== optionsProduct.id,
                        ),
                        { ...optionsStyle, ...change },
                      ],
                    },
                  },
                });
              }}
            />
          </FieldGroup>
        )}
      </SparkSheet>
      <ProductPickerModal
        isOpen={picker}
        onOpenChange={setPicker}
        title="Pilih produk storyboard"
        products={products.filter(
          (product) => !draft.productIds.includes(product.id),
        )}
        categories={categories}
        onSelect={(product) => {
          patch(
            replaceProductId
              ? changeStoryboardProduct(draft, replaceProductId, product.id)
              : { productIds: [...draft.productIds, product.id] },
          );
          setReplaceProductId(null);
          setPicker(false);
        }}
      />
    </div>
  );
}
