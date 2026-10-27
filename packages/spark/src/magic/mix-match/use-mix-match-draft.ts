import type { CuratedProduct } from "@evetry/core/types";
import type { Dispatch, SetStateAction } from "react";
import { useMagicDraftSaved, useMagicState } from "../../magic-state";
import { resolveOutfitProducts } from "../../product-data";
import type { MixMatchDraft } from "./mix-match-draft";
import { createDefaultDraft, restoreDraftValue } from "./mix-match-draft";

export function useMixMatchDraft(
  products: CuratedProduct[],
  initialDraft?: MixMatchDraft,
) {
  const saved = useMagicDraftSaved("outfit-draft");
  const [stored, setStored] = useMagicState<MixMatchDraft>(
    "outfit-draft",
    () => initialDraft ?? createDefaultDraft(),
    !initialDraft,
  );
  const read = (value: MixMatchDraft) =>
    initialDraft
      ? {
          draft: {
            ...value,
            slots: resolveOutfitProducts(value.slots, products, true),
          },
          removedProducts: false,
        }
      : restoreDraftValue(value, products);
  let draft: MixMatchDraft,
    storageError = "";
  try {
    const result = read(stored);
    draft = result.draft;
    if (result.removedProducts)
      storageError =
        "Produk tidak tersedia atau diarsipkan. Pilih ulang produk pada slot kosong.";
  } catch {
    draft = createDefaultDraft();
    storageError = "Draft tidak valid. Pilih ulang produk dan pengaturan.";
  }
  const setDraft: Dispatch<SetStateAction<MixMatchDraft>> = (action) =>
    setStored((previous) => {
      let current: MixMatchDraft;
      try {
        current = read(previous).draft;
      } catch {
        current = createDefaultDraft();
      }
      return typeof action === "function" ? action(current) : action;
    });
  return {
    draft,
    setDraft,
    saveStatus:
      saved && !initialDraft ? "Draft tersimpan di perangkat ini" : "",
    storageError,
    isRestored: true,
  };
}
