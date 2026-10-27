import type { CuratedCategory, CuratedProduct } from "@evetry/core/types";
import { Badge } from "@evetry/ui/components/ui/badge";
import { Button } from "@evetry/ui/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@evetry/ui/components/ui/field";
import { Input } from "@evetry/ui/components/ui/input";
import { Textarea } from "@evetry/ui/components/ui/textarea";
import { SparkActionRow, SparkChoice, SparkSheet } from "@evetry/ui/mobile";
import {
  Ellipsis,
  PlusIcon,
  RefreshCwIcon,
  Shirt,
  Trash2Icon,
} from "lucide-react";
import { useId, useState } from "react";
import { useMagicState, useProductsNavigation } from "../../magic-state";
import { ProductPickerModal } from "../shared/ProductPickerModal";
import type { FashionSlotType, SelectedProductItem, SlotState } from "../types";
import {
  getPreferredCategoryIds,
  SLOT_LABELS,
  STYLING_OPTIONS,
} from "./outfit-config";

interface SlotManagerProps {
  slots: SlotState[];
  products: CuratedProduct[];
  categories?: CuratedCategory[];
  onUpdateSlot: (slotId: string, product: SelectedProductItem | null) => void;
  onUpdateDetails: (
    slotId: string,
    details: Pick<SlotState, "stylingNote">,
  ) => void;
  onAddCustomSlot: (label: string, id?: FashionSlotType) => void;
  onRemoveSlot: (slotId: string) => void;
}

export function SlotManager({
  slots,
  products,
  categories = [],
  onUpdateSlot,
  onUpdateDetails,
  onAddCustomSlot,
  onRemoveSlot,
}: SlotManagerProps) {
  const fieldId = useId();
  const openProducts = useProductsNavigation();
  const [activeSlot, setActiveSlot] = useState<SlotState | null>(null);
  const [expandedSlotId, setExpandedSlotId] = useState<string | null>(null);
  const [showAddSlot, setShowAddSlot] = useState(false);
  const [newSlotType, setNewSlotType] = useMagicState(
    "SlotManager.newSlotType",
    "custom",
  );
  const [customSlotName, setCustomSlotName] = useMagicState(
    "SlotManager.customSlotName",
    "",
  );
  const selected = slots.filter((slot) => slot.product);
  const availableSlots = Object.entries(SLOT_LABELS).filter(
    ([id]) => !slots.some((slot) => slot.slotId === id),
  );
  const addSlot = () => {
    const preset = availableSlots.find(([id]) => id === newSlotType);
    const label = preset?.[1] ?? customSlotName.trim();
    if (!label || slots.length >= 12) return;
    onAddCustomSlot(label, preset?.[0] as FashionSlotType | undefined);
    setCustomSlotName("");
    setNewSlotType("custom");
    setShowAddSlot(false);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold">Produk outfit</h3>
        </div>
        <Badge variant="secondary">{selected.length} dipilih</Badge>
      </div>
      <div className="spark-outfit-list">
        {slots.map((slot) => {
          const number =
            selected.findIndex((item) => item.slotId === slot.slotId) + 1;
          const presets = STYLING_OPTIONS[slot.slotId] ?? [];
          const isExpanded = expandedSlotId === slot.slotId;
          return (
            <div key={slot.slotId} className="spark-outfit-item">
              <div className="spark-outfit-row">
                <SparkActionRow
                  label={slot.slotLabel}
                  value={slot.product?.title ?? "Tambahkan produk"}
                  icon={
                    slot.product ? (
                      <img src={slot.product.imageUrl} alt="" />
                    ) : (
                      <Shirt />
                    )
                  }
                  onClick={() => setActiveSlot(slot)}
                />
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={"Opsi " + slot.slotLabel}
                  onClick={() => setExpandedSlotId(slot.slotId)}
                >
                  <Ellipsis />
                </Button>
              </div>
              <SparkSheet
                open={isExpanded}
                onOpenChange={(open) => {
                  if (!open) setExpandedSlotId(null);
                }}
                title={slot.slotLabel}
                description={
                  slot.product?.title ?? "Pilih atau hapus slot ini."
                }
              >
                <SparkActionRow
                  label={slot.product ? "Ganti produk" : "Pilih produk"}
                  icon={<RefreshCwIcon />}
                  onClick={() => {
                    setExpandedSlotId(null);
                    setActiveSlot(slot);
                  }}
                />
                <SparkActionRow
                  label={"Hapus slot " + slot.slotLabel}
                  icon={<Trash2Icon />}
                  onClick={() => {
                    onRemoveSlot(slot.slotId);
                    setExpandedSlotId(null);
                  }}
                />
                {slot.product && (
                  <FieldGroup
                    id={`details-${slot.slotId}`}
                    className="gap-3 border-t border-border pt-3"
                  >
                    <p className="text-sm text-muted-foreground">
                      Detail dan atribut JSON menggunakan data Produk.
                    </p>
                    {openProducts && (
                      <Button
                        variant="outline"
                        onClick={() => {
                          setExpandedSlotId(null);
                          openProducts(slot.product!.id);
                        }}
                      >
                        Kelola data produk
                      </Button>
                    )}
                    {presets.length > 0 && (
                      <SparkChoice
                        label="Cara pemakaian"
                        value={
                          presets.some(
                            (item) => item.value === slot.stylingNote,
                          )
                            ? slot.stylingNote!
                            : "custom"
                        }
                        options={[
                          {
                            value: "custom",
                            label: "Default / catatan sendiri",
                          },
                          ...presets,
                        ]}
                        onChange={(value) =>
                          onUpdateDetails(slot.slotId, {
                            stylingNote: value === "custom" ? "" : value,
                          })
                        }
                      />
                    )}
                    <Field>
                      <FieldLabel htmlFor={`${fieldId}-${slot.slotId}-styling`}>
                        Catatan Pemakaian
                      </FieldLabel>
                      <Textarea
                        id={`${fieldId}-${slot.slotId}-styling`}
                        rows={2}
                        maxLength={500}
                        value={slot.stylingNote ?? ""}
                        onChange={(event) =>
                          onUpdateDetails(slot.slotId, {
                            stylingNote: event.target.value,
                          })
                        }
                        placeholder="Contoh: tas di bahu kiri, gunakan tali asli produk."
                      />
                    </Field>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onUpdateSlot(slot.slotId, null)}
                      className="self-start"
                    >
                      Kosongkan Pilihan
                    </Button>
                  </FieldGroup>
                )}
              </SparkSheet>
            </div>
          );
        })}
      </div>
      <SparkSheet
        open={showAddSlot}
        onOpenChange={setShowAddSlot}
        title="Tambah slot outfit"
        description="Pilih jenis item atau buat slot Anda sendiri."
      >
        {" "}
        <FieldGroup className="gap-3 rounded-xl border border-dashed border-border p-3">
          <SparkChoice
            label="Slot baru"
            value={newSlotType}
            options={[
              { value: "custom", label: "Slot bebas" },
              ...availableSlots.map(([value, label]) => ({ value, label })),
            ]}
            onChange={setNewSlotType}
          />
          {newSlotType === "custom" && (
            <Field>
              <FieldLabel htmlFor={`${fieldId}-custom-name`}>
                Nama Slot
              </FieldLabel>
              <Input
                id={`${fieldId}-custom-name`}
                value={customSlotName}
                maxLength={40}
                onChange={(event) => setCustomSlotName(event.target.value)}
                placeholder="Tas, topi, kacamata…"
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    addSlot();
                  }
                }}
                autoFocus
              />
            </Field>
          )}
          <div className="flex justify-end gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowAddSlot(false)}
            >
              Batal
            </Button>
            <Button
              size="sm"
              disabled={
                slots.length >= 12 ||
                (newSlotType === "custom" && !customSlotName.trim())
              }
              onClick={addSlot}
            >
              Tambah
            </Button>
          </div>
        </FieldGroup>
      </SparkSheet>
      <Button
        variant="outline"
        onClick={() => setShowAddSlot(true)}
        disabled={slots.length >= 12}
      >
        <PlusIcon data-icon="inline-start" />
        Tambah slot
      </Button>
      {activeSlot && (
        <ProductPickerModal
          isOpen
          onClose={() => setActiveSlot(null)}
          slotLabel={activeSlot.slotLabel}
          products={products}
          categories={categories}
          selectedProductId={activeSlot.product?.id}
          preferredCategoryIds={getPreferredCategoryIds(
            activeSlot.slotId,
            categories,
          )}
          onSelect={(product) => {
            onUpdateSlot(activeSlot.slotId, product);
            setActiveSlot(null);
          }}
        />
      )}
    </div>
  );
}
