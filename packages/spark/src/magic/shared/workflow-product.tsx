import { SparkPanel } from "@evetry/ui/mobile";
import type { CuratedProduct } from "@evetry/core/types";
import { ProductRow } from "@evetry/ui/components/product-panel";
import { Alert } from "@evetry/ui/components/ui/alert";
import { Badge } from "@evetry/ui/components/ui/badge";
import { Button } from "@evetry/ui/components/ui/button";
import { useEffect, useMemo, useRef } from "react";
import { useMagicState, useProductsNavigation } from "../../magic-state";
import { resolveWorkflowContext } from "../../product-data";
import { sourceSignature } from "../../source-signature";
import {
  ProductReferencesInput,
  useProductReferences,
} from "./ProductReferences";
import type { ProductToolContext } from "./tool-context";

/** Resolve the chosen project product on every render; utilities use their supplied context. */
export function useWorkflowProduct(
  products: CuratedProduct[],
  key: string,
  onChange: () => void,
  initialContext?: ProductToolContext,
  attributesAffectOutput = true,
) {
  const [productId, setProductId] = useMagicState<string | null>(
    key + ".productId",
    null,
  );
  const selectedId = initialContext?.productId ?? productId;
  const product = products.find(
    (item) => item.id === selectedId && item.status === "PUBLISHED",
  );
  const context = useMemo(
    () => resolveWorkflowContext(products, productId, initialContext),
    [products, productId, initialContext],
  );
  const references = useProductReferences(onChange, context?.references);
  const fingerprint = useMemo(
    () =>
      sourceSignature(
        attributesAffectOutput
          ? context
          : context && { ...context, attributeJson: undefined },
      ),
    [context, attributesAffectOutput],
  );
  const [savedFingerprint, setSavedFingerprint] = useMagicState(
    key + ".source",
    "",
  );
  const current = useRef({ references, context });
  current.current = { references, context };
  useEffect(() => {
    if (fingerprint === savedFingerprint) return;
    current.current.references.replace(
      current.current.context?.references ?? [],
    );
    setSavedFingerprint(fingerprint);
  }, [fingerprint, savedFingerprint]);
  return {
    product,
    context,
    references,
    choose: (id: string) => {
      setProductId(id);
      references.replace(
        resolveWorkflowContext(products, id)?.references ?? [],
      );
    },
    restoreReferences: () => references.replace(context?.references ?? []),
    missing: !!selectedId && !product,
  };
}

export function WorkflowProductInput({
  source,
  onPick,
  locked = false,
}: {
  source: ReturnType<typeof useWorkflowProduct>;
  onPick: () => void;
  locked?: boolean;
}) {
  return (
    <SparkPanel title="Produk referensi">
      <WorkflowProductSummary
        context={source.context}
        missing={source.missing}
        onPick={onPick}
        locked={locked}
      />
      {source.context && (
        <ProductReferencesInput references={source.references} />
      )}
      {source.context &&
        source.references.images.length < source.context.references.length && (
          <Button
            variant="ghost"
            onClick={source.restoreReferences}
            disabled={source.references.busy}
          >
            Pulihkan foto referensi
          </Button>
        )}
    </SparkPanel>
  );
}

export function WorkflowProductSummary({
  context,
  missing = false,
  onPick,
  locked = false,
}: {
  context: ProductToolContext | null;
  missing?: boolean;
  onPick: () => void;
  locked?: boolean;
}) {
  const openProducts = useProductsNavigation();
  return (
    <div className="flex min-w-0 flex-col gap-3">
      {missing && (
        <Alert>
          {locked
            ? "Produk sumber tidak tersedia. Kembali ke alat utama untuk memilih produk."
            : "Produk tidak tersedia atau diarsipkan. Pilih produk lain."}
        </Alert>
      )}
      {context && (
        <ProductRow
          name={context.productName}
          image={context.references[0]?.src}
        >
          <Badge variant="secondary">{context.references.length} foto</Badge>
          {context.description && (
            <Badge variant="outline">Detail produk</Badge>
          )}
          {context.attributeJson && (
            <Badge variant="outline">JSON tersedia</Badge>
          )}
        </ProductRow>
      )}
      <div className="flex flex-wrap gap-2">
        {!locked && (
          <Button variant="outline" onClick={onPick}>
            {context ? "Ganti produk" : "Pilih produk"}
          </Button>
        )}
        {openProducts && (
          <Button
            variant="ghost"
            onClick={() => openProducts(context?.productId)}
          >
            Kelola data produk
          </Button>
        )}
      </div>
    </div>
  );
}
