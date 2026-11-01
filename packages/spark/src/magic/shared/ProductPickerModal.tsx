import {
  availableSparkCategories,
  productDirectionType,
  sparkCategoryName,
} from "@evetry/core/product-presentation";
import type { CuratedCategory, CuratedProduct } from "@evetry/core/types";
import { ProductRow } from "@evetry/ui/components/product-panel";
import { SearchField } from "@evetry/ui/components/search-field";
import { Button } from "@evetry/ui/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@evetry/ui/components/ui/empty";
import { formatCurrency } from "@evetry/ui/lib/utils";
import { SparkChoice, SparkSheet } from "@evetry/ui/mobile";
import * as React from "react";
import { useProductsNavigation } from "../../magic-state";
import { selectLibraryProduct } from "../../product-data";
import type { SelectedProductItem } from "../types";

interface ProductPickerModalProps {
  isOpen: boolean;
  onClose?: () => void;
  onOpenChange?: (open: boolean) => void;
  slotLabel?: string;
  title?: string;
  actionLabel?: string;
  description?: string;
  products: CuratedProduct[];
  categories?: CuratedCategory[];
  selectedProductId?: string | null;
  preferredCategoryIds?: string[];
  onSelect: (product: SelectedProductItem) => void;
}

export function ProductPickerModal({
  isOpen,
  onClose,
  onOpenChange,
  slotLabel,
  title,
  actionLabel = "Pilih",
  description = "Pilih produk proyek.",
  products,
  selectedProductId,
  preferredCategoryIds = [],
  onSelect,
}: ProductPickerModalProps) {
  const openProducts = useProductsNavigation();
  const categoryChoices = availableSparkCategories(
    products.filter((item) => item.status === "PUBLISHED"),
  );
  const searchId = React.useId();
  const [searchQuery, setSearchQuery] = React.useState("");
  const hasSuggestions = products.some(
    (product) =>
      product.status === "PUBLISHED" &&
      preferredCategoryIds.includes(productDirectionType(product)),
  );
  const [activeCategory, setActiveCategory] = React.useState<string>(() =>
    hasSuggestions ? "SUGGESTED" : "ALL",
  );

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      if (onClose) onClose();
      if (onOpenChange) onOpenChange(false);
    } else {
      if (onOpenChange) onOpenChange(true);
    }
  };

  // Reset filter when modal closes
  React.useEffect(() => {
    if (!isOpen) {
      setSearchQuery("");
      setActiveCategory("ALL");
    }
  }, [isOpen]);

  const availableProducts = React.useMemo(() => {
    return products.filter((p) => p.status === "PUBLISHED");
  }, [products]);

  const filteredProducts = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return availableProducts.filter((p) => {
      const matchSearch =
        q === "" ||
        p.name.toLowerCase().includes(q) ||
        p.brandName.toLowerCase().includes(q) ||
        sparkCategoryName(p).toLowerCase().includes(q);

      const matchCat =
        activeCategory === "ALL" ||
        (activeCategory === "SUGGESTED" &&
          preferredCategoryIds.includes(productDirectionType(p))) ||
        productDirectionType(p) === activeCategory;

      return matchSearch && matchCat;
    });
  }, [availableProducts, searchQuery, activeCategory, preferredCategoryIds]);

  const handlePick = (p: CuratedProduct) => {
    onSelect(selectLibraryProduct(p));
    handleOpenChange(false);
  };

  const modalTitle =
    title || (slotLabel ? `Pilih Produk: ${slotLabel}` : "Pilih Produk");

  return (
    <SparkSheet
      open={isOpen}
      onOpenChange={handleOpenChange}
      title={modalTitle}
      description={description}
    >
      <SearchField
        label="Cari produk"
        id={searchId}
        value={searchQuery}
        onChange={(event) => setSearchQuery(event.target.value)}
        placeholder="Cari nama, brand, kategori…"
        autoComplete="off"
      />
      {categoryChoices.length > 0 && (
        <div className="spark-picker-filters">
          <SparkChoice
            label="Kategori"
            value={activeCategory}
            onChange={setActiveCategory}
            options={[
              ...(hasSuggestions
                ? [{ value: "SUGGESTED", label: "Disarankan" }]
                : []),
              { value: "ALL", label: "Semua" },
              ...categoryChoices.map((category) => ({
                value: category.id,
                label: category.name,
              })),
            ]}
          />
        </div>
      )}
      {filteredProducts.length ? (
        <div className="flex flex-col gap-2">
          {filteredProducts.map((product) => (
            <ProductRow
              key={product.id}
              name={product.name}
              image={product.image}
              description={[product.brandName, sparkCategoryName(product)]
                .filter(Boolean)
                .join(" · ")}
              price={formatCurrency(product.minPrice)}
              onOpen={() => handlePick(product)}
              actionLabel={"Pilih " + product.name}
            >
              {selectedProductId === product.id && <span>Dipilih</span>}
            </ProductRow>
          ))}
        </div>
      ) : (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>
              {availableProducts.length
                ? "Produk tidak ditemukan"
                : "Belum ada produk"}
            </EmptyTitle>
            <EmptyDescription>
              {availableProducts.length
                ? "Coba nama atau kategori lain."
                : "Tambahkan lewat panel Produk."}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
      {openProducts && (
        <Button
          variant="outline"
          onClick={() => {
            handleOpenChange(false);
            openProducts();
          }}
        >
          Kelola Produk
        </Button>
      )}
      <p className="spark-help">
        {filteredProducts.length} dari {availableProducts.length} produk
      </p>
    </SparkSheet>
  );
}
