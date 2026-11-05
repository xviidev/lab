import { PromptActions } from "../shared/PromptActions";
import type { CuratedCategory, CuratedProduct } from "@evetry/core/types";
import { saveProductAttributeJson } from "@evetry/core/workspaces";
import { Alert } from "@evetry/ui/components/ui/alert";
import { Badge } from "@evetry/ui/components/ui/badge";
import { Button } from "@evetry/ui/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@evetry/ui/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@evetry/ui/components/ui/field";
import { WorkspaceHeader } from "@evetry/ui/components/workspace-header";
import { WorkspaceBack } from "@evetry/ui/components/workspace-navigation";
import { BracesIcon, CopyIcon } from "lucide-react";
import { useId, useMemo, useRef, useState } from "react";
import { useMagicProjectId, useMagicState } from "../../magic-state";
import { WorkflowFooter, WorkflowSteps } from "../../workflow";
import {
  useWorkflowProduct,
  WorkflowProductInput,
} from "../shared/workflow-product";

import { Textarea } from "@evetry/ui/components/ui/textarea";
import {
  formatAttributeJson,
  generateAttributeJsonPrompt,
  MAX_ATTRIBUTE_JSON_LENGTH,
} from "../engine/attribute-json-prompt";
import { ProductPickerModal } from "../shared/ProductPickerModal";
import { ProductReferenceResult } from "../shared/ProductReferences";
import type {
  ProductToolContext,
  ProductToolResult,
} from "../shared/tool-context";

interface AttributeJsonViewProps {
  products: CuratedProduct[];
  categories: CuratedCategory[];
  onBack: () => void;
  initialContext?: ProductToolContext;
  onUse?: (result: ProductToolResult) => void;
}

export function AttributeJsonView({
  products,
  categories,
  onBack,
  initialContext,
  onUse,
}: AttributeJsonViewProps) {
  const attributeJsonId = useId();
  const projectId = useMagicProjectId();
  const [savedJson, setSavedJson] = useState("");
  const [savingProduct, setSavingProduct] = useState(false);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState<"prompt" | "json" | null>(null);
  const [prompt, setPrompt] = useMagicState("AttributeJsonView.prompt", "");
  const [jsonText, setJsonText] = useMagicState(
    "AttributeJsonView.jsonText",
    initialContext?.attributeJson ?? "",
  );
  const jsonResult = useMemo(() => {
    if (!jsonText.trim()) return { formatted: "", error: "" };
    try {
      return { formatted: formatAttributeJson(jsonText), error: "" };
    } catch {
      return {
        formatted: "",
        error:
          "Gunakan satu objek JSON yang valid, tanpa blok Markdown. Maksimal 50.000 karakter.",
      };
    }
  }, [jsonText]);

  const [currentStep, setCurrentStep] = useMagicState<number>(
    "AttributeJsonView.step",
    () => (prompt ? 1 : 0),
  );
  const generation = useRef(0);
  const clearResult = () => {
    generation.current += 1;
    setPrompt("");
    setJsonText("");
    setCopied(null);
    setError("");
  };
  const source = useWorkflowProduct(
    products,
    "AttributeJsonView",
    () => {
      clearResult();
      setCurrentStep(0);
    },
    initialContext,
    false,
  );
  const references = source.references;
  const productName = source.context?.productName ?? "";
  const description = source.context?.description ?? "";
  const sourceName = source.context?.sourceName ?? "";
  const linkedProductId = source.context?.productId;
  const copy = async (text: string, target: "prompt" | "json") => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(target);
      setError("");
    } catch {
      setError(
        "Tidak dapat menyalin otomatis. Pilih teks, lalu salin secara manual.",
      );
    }
  };
  const generate = async () => {
    try {
      if (!source.context) throw new Error("Pilih produk terlebih dahulu.");
      const sequence = ++generation.current;
      const sheet = await references.build();
      if (sheet === null || sequence !== generation.current) return;
      setPrompt(
        generateAttributeJsonPrompt({
          productName,
          sourceName,
          description,
          hasImage: references.images.length > 0,
          referenceCount: references.images.length,
        }),
      );
      setCopied(null);
      setError("");
      setCurrentStep(1);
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
            <BracesIcon className="size-5 text-primary" />
            <span>Atribut JSON</span>
          </>
        }
      />
      {(error || references.error) && (
        <Alert>{error || references.error}</Alert>
      )}
      <WorkflowSteps
        name="Atribut JSON"
        steps={[
          {
            label: "Referensi",
            description: "Pilih produk proyek.",
          },
          {
            label: "Prompt",
            description:
              "Salin prompt analisis dan sertakan referensi di aplikasi AI.",
          },
          {
            label: "Atribut",
            description:
              "Tempel jawaban AI untuk memvalidasi dan menyalin atribut.",
          },
        ]}
        value={currentStep}
        onChange={setCurrentStep}
        maxStep={prompt ? 2 : 0}
      />
      <div className="workflow-stage">
        <section
          className="workflow-pane flex min-w-0 flex-col gap-4"
          hidden={currentStep !== 0}
        >
          <header className="flex flex-col gap-1.5">
            <h3 className="font-heading text-base font-medium">
              Referensi Produk
            </h3>
            <p className="text-sm text-muted-foreground">
              Foto dan deskripsi memakai data produk proyek.
            </p>
          </header>
          <div className="flex flex-col gap-4">
            <WorkflowProductInput
              source={source}
              onPick={() => setIsPickerOpen(true)}
              locked={!!initialContext}
            />
          </div>
        </section>
        <Card
          size="sm"
          className="workflow-pane shadow-none"
          hidden={currentStep === 0}
        >
          <CardHeader>
            <CardTitle>
              {currentStep === 1 ? "Prompt analisis" : "Atribut produk"}
            </CardTitle>
            <CardDescription>
              {currentStep === 1
                ? "Salin prompt ke aplikasi AI bersama referensinya untuk memperoleh atribut produk."
                : "Tempel hasil analisis AI. JSON divalidasi sebelum dapat disalin atau digunakan."}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <div
              className="workflow-pane flex flex-col gap-3"
              hidden={currentStep !== 1}
            >
              {prompt ? (
                <>
                  <PromptActions
                    title="Prompt analisis"
                    prompt={prompt}
                    onChange={setPrompt}
                    onCopy={() => void copy(prompt, "prompt")}
                    copied={copied === "prompt"}
                  />

                  <ProductReferenceResult
                    sheet={references.sheet}
                    filename="evetry-attribute-references.png"
                  />
                </>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Isi referensi produk, lalu buat prompt. Analisis mencakup
                  atribut visual, spesifikasi dari deskripsi, asal informasi,
                  dan perbedaan antar sumber.
                </p>
              )}
            </div>
            <section className="workflow-pane" hidden={currentStep !== 2}>
              <h3 className="text-sm font-medium">Tempel Hasil Atribut JSON</h3>
              <FieldGroup className="mt-3 gap-3">
                <Field data-invalid={!!jsonResult.error}>
                  <FieldLabel htmlFor={attributeJsonId}>
                    Atribut JSON
                  </FieldLabel>
                  <Textarea
                    id={attributeJsonId}
                    rows={5}
                    maxLength={MAX_ATTRIBUTE_JSON_LENGTH}
                    className="max-h-80 overflow-y-auto"
                    value={jsonText}
                    aria-invalid={!!jsonResult.error}
                    aria-describedby={`${attributeJsonId}-help`}
                    onChange={(event) => {
                      setJsonText(event.target.value);
                      setCopied(null);
                    }}
                    placeholder='{"product_type":"top","visual_attributes":{}}'
                  />
                  <FieldDescription id={`${attributeJsonId}-help`}>
                    {jsonResult.error ||
                      "Tempel jawaban AI, lalu simpan JSON ke Produk agar digunakan alat lain."}
                  </FieldDescription>
                </Field>
                {jsonResult.formatted && (
                  <>
                    {linkedProductId &&
                      projectId &&
                      products.some(
                        (product) => product.id === linkedProductId,
                      ) && (
                        <Button
                          variant="outline"
                          disabled={savingProduct}
                          onClick={async () => {
                            setSavingProduct(true);
                            setError("");
                            try {
                              await saveProductAttributeJson(
                                projectId,
                                linkedProductId,
                                jsonResult.formatted,
                              );
                              setSavedJson(jsonResult.formatted);
                            } catch (failure) {
                              setError(
                                failure instanceof Error
                                  ? failure.message
                                  : "JSON gagal disimpan ke produk.",
                              );
                            } finally {
                              setSavingProduct(false);
                            }
                          }}
                        >
                          {savedJson === jsonResult.formatted
                            ? "JSON tersimpan di produk"
                            : "Simpan JSON ke " +
                              (products.find(
                                (product) => product.id === linkedProductId,
                              )?.name ?? "produk")}
                        </Button>
                      )}
                    {onUse && (
                      <Button
                        onClick={() =>
                          onUse({
                            prompt,
                            sheet: references.sheet,
                            attributeJson: jsonResult.formatted,
                            references: references.images,
                          })
                        }
                      >
                        Gunakan di Proyek
                      </Button>
                    )}
                    <Badge variant="secondary" className="self-start">
                      Format JSON valid
                    </Badge>
                  </>
                )}
              </FieldGroup>
            </section>
          </CardContent>
        </Card>
      </div>
      <WorkflowFooter
        onBack={
          currentStep > 0 ? () => setCurrentStep(currentStep - 1) : undefined
        }
        onNext={() =>
          currentStep === 0
            ? void generate()
            : currentStep === 1
              ? setCurrentStep(2)
              : void copy(jsonResult.formatted, "json")
        }
        nextLabel={
          currentStep === 0
            ? "Buat prompt analisis"
            : currentStep === 1
              ? "Tempel hasil JSON"
              : copied === "json"
                ? "JSON tersalin"
                : "Salin JSON"
        }
        nextDisabled={
          currentStep === 0
            ? !source.context ||
              references.hasFailed ||
              (!references.images.length && !description.trim())
            : currentStep === 2
              ? !jsonResult.formatted
              : false
        }
        busy={references.busy}
        status={
          currentStep === 0
            ? !source.context
              ? "Pilih produk referensi"
              : "Buat prompt analisis"
            : currentStep === 1
              ? "Tempel jawaban AI pada langkah Atribut"
              : jsonResult.error ||
                (!jsonResult.formatted
                  ? "Tempel hasil JSON"
                  : "JSON siap digunakan")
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
          title="Pilih Produk Referensi"
          description="Pilih produk yang fotonya akan digunakan sebagai referensi analisis atribut."
          onClose={() => setIsPickerOpen(false)}
          onSelect={(product) => {
            source.choose(product.id);
            setSavedJson("");
            setIsPickerOpen(false);
          }}
        />
      )}
    </div>
  );
}
