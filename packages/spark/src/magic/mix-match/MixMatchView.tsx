import { validateFashionOutfit } from "../engine/fashion-prompt";
import { DEFAULT_MODEL } from "./outfit-config";
import { WorkspaceBack } from "@evetry/ui/components/workspace-navigation";
import { WorkflowSteps, WorkflowFooter } from "../../workflow";
import type { CuratedCategory, CuratedProduct } from "@evetry/core/types";
import type {
  FashionSlotType,
  SelectedProductItem,
  SlotState,
  ModelPersona,
} from "../types";
import { ModelSelectorCard } from "./ModelSelectorCard";
import { SlotManager } from "./SlotManager";
import { SettingsPanel } from "./SettingsPanel";
import { MixMatchResult } from "./MixMatchResult";
import { useMixMatchDraft } from "./use-mix-match-draft";
import { createDefaultDraft } from "./mix-match-draft";
import type { MixMatchDraft } from "./mix-match-draft";
import { SparklesIcon, RotateCcwIcon } from "lucide-react";
import { Button } from "@evetry/ui/components/ui/button";
import { Alert } from "@evetry/ui/components/ui/alert";
import { Skeleton } from "@evetry/ui/components/ui/skeleton";
import { WorkspaceHeader } from "@evetry/ui/components/workspace-header";

interface MixMatchViewProps {
  products: CuratedProduct[];
  categories?: CuratedCategory[];
  onBack?: () => void;
  initialDraft?: MixMatchDraft;
  onUse?: (result: {
    prompt: string;
    sheet: string;
    model: ModelPersona;
  }) => void;
}

const STEPS = ["Produk", "Model", "Pengaturan", "Hasil"];

export function MixMatchView({
  products,
  categories = [],
  onBack,
  initialDraft,
  onUse,
}: MixMatchViewProps) {
  const { draft, setDraft, saveStatus, storageError, isRestored } =
    useMixMatchDraft(products, initialDraft);
  const { currentStep, slots, settings } = draft;
  const model = settings.modelPersona;
  const filledCount = slots.filter((slot) => slot.product).length;
  const productErrors = validateFashionOutfit(slots, DEFAULT_MODEL);
  const errors = validateFashionOutfit(slots, model);
  const maxStep = productErrors.length ? 0 : errors.length ? 1 : 3;
  const step = Math.min(currentStep, maxStep);
  const setCurrentStep = (step: number) => {
    setDraft((previous) => ({ ...previous, currentStep: step }));
  };

  const handleUpdateSlot = (
    slotId: string,
    product: SelectedProductItem | null,
  ) => {
    setDraft((previous) => ({
      ...previous,
      slots: previous.slots.map((slot) =>
        slot.slotId === slotId
          ? {
              ...slot,
              product,
              ...(slot.product?.id !== product?.id
                ? {
                    visualDetails: product?.description ?? "",
                    stylingNote: "",
                    presentation: undefined,
                    garmentJson: product?.attributeJson ?? "",
                  }
                : {}),
            }
          : slot,
      ),
    }));
  };
  const updateDetails = (
    slotId: string,
    changes: Pick<SlotState, "stylingNote" | "presentation">,
  ) => {
    setDraft((previous) => ({
      ...previous,
      slots: previous.slots.map((slot) =>
        slot.slotId === slotId ? { ...slot, ...changes } : slot,
      ),
    }));
  };
  const addSlot = (label: string, id?: FashionSlotType) => {
    if (slots.length >= 12) return;
    const slotId = id ?? `custom_${crypto.randomUUID()}`;
    if (slots.some((slot) => slot.slotId === slotId)) return;
    setDraft((previous) => ({
      ...previous,
      slots: [...previous.slots, { slotId, slotLabel: label, product: null }],
    }));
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
            <SparklesIcon className="size-5 text-primary" />
            <span>Mix & Match</span>
          </>
        }
        actions={
          <Button
            variant="ghost"
            size="icon"
            aria-label="Atur ulang"
            disabled={!isRestored}
            onClick={() => {
              setDraft(createDefaultDraft());
            }}
          >
            <RotateCcwIcon data-icon="inline-start" />
          </Button>
        }
      />
      {storageError && <Alert>{storageError}</Alert>}
      {!isRestored ? (
        <Skeleton className="h-72 w-full" />
      ) : (
        <>
          <WorkflowSteps
            name="Mix & Match"
            steps={STEPS.map((label) => ({
              label,
            }))}
            maxStep={maxStep}
            value={step}
            onChange={setCurrentStep}
            status={saveStatus}
          />
          {step < 3 ? (
            <div className="flex min-w-0 flex-col gap-4">
              <div className="min-w-0">
                {step === 0 && (
                  <SlotManager
                    slots={slots}
                    products={products}
                    categories={categories}
                    onUpdateSlot={handleUpdateSlot}
                    onUpdateDetails={updateDetails}
                    onAddCustomSlot={addSlot}
                    onRemoveSlot={(id) =>
                      setDraft((previous) => ({
                        ...previous,
                        slots: previous.slots.filter(
                          (slot) => slot.slotId !== id,
                        ),
                      }))
                    }
                  />
                )}
                {step === 1 && (
                  <ModelSelectorCard
                    model={model}
                    onChange={(newModel) =>
                      setDraft((previous) => ({
                        ...previous,
                        settings: {
                          ...previous.settings,
                          modelPersona: newModel,
                        },
                      }))
                    }
                  />
                )}
                {step === 2 && (
                  <SettingsPanel
                    settings={settings}
                    onChange={(newSettings) =>
                      setDraft((previous) => ({
                        ...previous,
                        settings: newSettings,
                      }))
                    }
                  />
                )}
              </div>
              <WorkflowFooter
                onBack={step > 0 ? () => setCurrentStep(step - 1) : undefined}
                onNext={() => setCurrentStep(step + 1)}
                nextLabel={["Pilih model", "Atur hasil", "Buat prompt"][step]}
                nextDisabled={step >= maxStep}
                status={
                  (step === 0 ? productErrors[0] : errors[0]) ||
                  (step === 2 ? "Buat prompt" : filledCount + " produk dipilih")
                }
              />
            </div>
          ) : (
            <MixMatchResult
              onUse={onUse}
              slots={slots}
              model={model}
              settings={settings}
              onBackToEdit={setCurrentStep}
            />
          )}
        </>
      )}
    </div>
  );
}

export const PromptMagicView = MixMatchView;
