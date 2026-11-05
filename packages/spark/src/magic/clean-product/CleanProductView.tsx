import { PromptActions } from "../shared/PromptActions";
import type { CuratedCategory, CuratedProduct } from "@evetry/core/types";
import { Alert } from "@evetry/ui/components/ui/alert";
import { Button } from "@evetry/ui/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@evetry/ui/components/ui/card";
import { FieldGroup } from "@evetry/ui/components/ui/field";
import { WorkspaceHeader } from "@evetry/ui/components/workspace-header";
import { WorkspaceBack } from "@evetry/ui/components/workspace-navigation";
import {
  SparkOptions,
  SparkPanel,
  SparkSettingsSection,
} from "@evetry/ui/mobile";
import { CopyIcon, ScanLineIcon } from "lucide-react";
import { useRef, useState } from "react";
import { useMagicState } from "../../magic-state";
import { ProductPresentationControls } from "../shared/ProductPresentationControls";
import {
  generateProductPhotoPrompt,
  photoPresentation,
} from "./product-photo-prompt";
import type { ProductPresentation } from "@evetry/core/product-presentation";
import { WorkflowFooter, WorkflowSteps } from "../../workflow";
import {
  useWorkflowProduct,
  WorkflowProductInput,
} from "../shared/workflow-product";

import type { CleanProductInput } from "../engine/clean-product-prompt";
import { parseGarmentJson } from "../mix-match/outfit-config";
import { ProductPickerModal } from "../shared/ProductPickerModal";
import { ProductReferenceResult } from "../shared/ProductReferences";
import type {
  ProductToolContext,
  ProductToolResult,
} from "../shared/tool-context";

interface CleanProductViewProps {
  products: CuratedProduct[];
  categories: CuratedCategory[];
  onBack: () => void;
  initialContext?: ProductToolContext;
  onUse?: (result: ProductToolResult) => void;
}
export function CleanProductView({
  products,
  categories,
  onBack,
  initialContext,
  onUse,
}: CleanProductViewProps) {
  const [input, setInput] = useMagicState<
    Pick<
      CleanProductInput,
      "productType" | "presentation" | "background" | "aspectRatio"
    >
  >("CleanProductView.input", {
    productType: "auto",
    presentation: "auto",
    background: "white",
    aspectRatio: "4:5",
  });
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [error, setError] = useState("");
  const [prompt, setPrompt] = useMagicState("CleanProductView.prompt", "");
  const [copied, setCopied] = useState(false);
  const generation = useRef(0);
  const clearResult = () => {
    generation.current += 1;
    setPrompt("");
    setCopied(false);
    setError("");
  };
  const update = (changes: Partial<typeof input>) => {
    setInput((previous) => ({ ...previous, ...changes }));
    clearResult();
  };
  const source = useWorkflowProduct(
    products,
    "CleanProductView",
    () => {
      clearResult();
      setCurrentStep(0);
    },
    initialContext,
  );
  const [savedPresentation, setPresentation] =
    useMagicState<ProductPresentation | null>(
      "CleanProductView.presentation",
      null,
    );
  const product = {
    id: source.context?.productId ?? "source-product",
    sparkCategory: source.context?.sparkCategory,
    name: source.context?.productName ?? "",
    categoryName: source.product?.categoryName,
    categorySlug: source.product?.categorySlug,
  };
  const presentation = photoPresentation(
    product.id,
    savedPresentation,
    input.presentation,
  );
  const updatePresentation = (patch: Partial<ProductPresentation>) => {
    setPresentation({ ...presentation, ...patch });
    clearResult();
  };
  const references = source.references;
  let jsonError = "";
  try {
    parseGarmentJson(source.context?.attributeJson ?? "");
  } catch {
    jsonError = "Gunakan objek JSON yang valid, atau kosongkan kolom ini.";
  }
  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied(true);
      setError("");
    } catch {
      setError(
        "Tidak dapat menyalin otomatis. Pilih teks prompt dan salin secara manual.",
      );
    }
  };
  const [currentStep, setCurrentStep] = useMagicState<number>(
    "CleanProductView.step",
    () => (prompt ? 2 : 0),
  );
  const generate = async () => {
    try {
      if (!source.context) throw new Error("Pilih produk terlebih dahulu.");
      const sequence = ++generation.current;
      const sheet = await references.build();
      if (sheet === null || sequence !== generation.current) return;
      setPrompt(
        generateProductPhotoPrompt(
          {
            ...input,
            productType: "auto",
            attributeJson: source.context.attributeJson,
            target: [source.context.productName, source.context.description]
              .filter(Boolean)
              .join("\n\n"),
            hasImage: references.images.length > 0,
            referenceCount: references.images.length,
          },
          product,
          presentation,
        ),
      );
      setCopied(false);
      setError("");
      setCurrentStep(2);
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Prompt tidak dapat dibuat.",
      );
    }
  };
  return (
    <div className="admin-ui admin-page flex flex-col gap-4">
      <WorkspaceHeader
        title={
          <>
            <WorkspaceBack
              onBack={onBack}
              label={onUse ? "Kembali ke alat utama" : "Semua alat Spark"}
            />
            <ScanLineIcon className="size-5 text-primary" />
            <span>Foto Produk</span>
          </>
        }
      />
      {(error || references.error) && (
        <Alert>{error || references.error}</Alert>
      )}
      <WorkflowSteps
        name="Foto Produk"
        steps={[
          {
            label: "Referensi",
            description: "Pilih foto asli produk sebagai acuan.",
          },
          {
            label: "Pengaturan",
            description: "Tentukan penataan dan latar foto hasil.",
          },
          {
            label: "Hasil",
            description:
              "Gunakan prompt bersama lembar referensi di aplikasi AI.",
          },
        ]}
        value={currentStep}
        onChange={setCurrentStep}
        maxStep={
          references.images.length && !references.hasFailed
            ? prompt
              ? 2
              : 1
            : 0
        }
      />
      <div className="workflow-stage">
        <section
          className="workflow-pane flex min-w-0 flex-col gap-4"
          hidden={currentStep === 2}
        >
          <header className="flex flex-col gap-1.5" hidden={currentStep !== 0}>
            <h3 className="font-heading text-base font-medium">
              {currentStep === 0 ? "Referensi produk" : "Atur hasil foto"}
            </h3>
            <p className="text-sm text-muted-foreground">
              {currentStep === 0
                ? "Pilih produk proyek untuk memakai foto dan detailnya."
                : "Detail dan bentuk asli produk tetap menjadi acuan utama."}
            </p>
          </header>
          <div className="flex flex-col gap-4">
            <div className="workflow-pane" hidden={currentStep !== 0}>
              <WorkflowProductInput
                source={source}
                onPick={() => setIsPickerOpen(true)}
                locked={!!initialContext}
              />
            </div>
            <FieldGroup className="workflow-pane" hidden={currentStep !== 1}>
              <SparkSettingsSection
                title="Produk & penataan"
                summary="Jenis produk, penyajian dan detail"
              >
                <ProductPresentationControls
                  product={product}
                  value={presentation}
                  standalone
                  detailsCollapsible
                  onChange={updatePresentation}
                />
              </SparkSettingsSection>
              <SparkPanel title="Tampilan hasil">
                <SparkOptions
                  label="Latar foto"
                  appearance="swatches"
                  value={input.background}
                  options={[
                    { value: "white", label: "Putih polos" },
                    { value: "transparent", label: "Transparan" },
                  ]}
                  onChange={(value) =>
                    update({ background: value as typeof input.background })
                  }
                />
                <SparkOptions
                  label="Rasio foto"
                  appearance="ratios"
                  value={input.aspectRatio}
                  options={["4:5", "1:1", "3:4", "9:16", "16:9"].map(
                    (value) => ({ value, label: value }),
                  )}
                  onChange={(value) =>
                    update({ aspectRatio: value as typeof input.aspectRatio })
                  }
                />
              </SparkPanel>
            </FieldGroup>
          </div>
        </section>
        <Card
          size="sm"
          className="workflow-pane shadow-none"
          hidden={currentStep !== 2}
        >
          <CardHeader>
            <CardTitle>Prompt foto produk</CardTitle>
            <CardDescription>
              Salin prompt dan sertakan referensi gabungan di aplikasi AI untuk
              memperoleh foto produk clean.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {prompt ? (
              <>
                {onUse && (
                  <Button
                    onClick={() =>
                      onUse({
                        prompt,
                        sheet: references.sheet,
                        references: references.images,
                      })
                    }
                  >
                    Gunakan di Proyek
                  </Button>
                )}
                <PromptActions
                  title="Prompt foto produk"
                  prompt={prompt}
                  onChange={setPrompt}
                  onCopy={() => void copyPrompt()}
                  copied={copied}
                />

                <ProductReferenceResult
                  sheet={references.sheet}
                  filename="evetry-clean-references.png"
                />
              </>
            ) : (
              <p className="text-xs text-muted-foreground">
                Prompt menjaga bentuk, warna, bahan, dan detail asli produk.
                Hasil mengikuti display yang dipilih tanpa model manusia.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
      <WorkflowFooter
        onBack={
          currentStep > 0 ? () => setCurrentStep(currentStep - 1) : undefined
        }
        onNext={() =>
          currentStep === 0
            ? setCurrentStep(1)
            : currentStep === 1
              ? void generate()
              : void copyPrompt()
        }
        nextLabel={
          currentStep === 0
            ? "Berikutnya"
            : currentStep === 1
              ? "Buat prompt foto"
              : copied
                ? "Prompt tersalin"
                : "Salin prompt"
        }
        nextDisabled={
          !source.context ||
          !references.images.length ||
          references.hasFailed ||
          (currentStep === 1 && !!jsonError)
        }
        busy={references.busy}
        status={
          !source.context
            ? "Pilih produk referensi"
            : !references.images.length
              ? "Tambahkan foto referensi"
              : currentStep === 1
                ? "Buat prompt foto"
                : references.images.length + " foto referensi"
        }
        icon={
          currentStep === 2 ? <CopyIcon data-icon="inline-start" /> : undefined
        }
      />
      {isPickerOpen && (
        <ProductPickerModal
          isOpen
          products={products}
          categories={categories}
          title="Pilih Foto Produk Referensi"
          description="Pilih produk untuk foto display tanpa model manusia."
          onClose={() => setIsPickerOpen(false)}
          onSelect={(product) => {
            source.choose(product.id);
            setIsPickerOpen(false);
          }}
        />
      )}
    </div>
  );
}
