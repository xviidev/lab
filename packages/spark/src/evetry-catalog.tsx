import { Tabs, TabsList, TabsTrigger } from "@evetry/ui/components/ui/tabs";
import { Checkbox } from "@evetry/ui/components/ui/checkbox";
import { Field, FieldGroup, FieldLabel } from "@evetry/ui/components/ui/field";
import { ProductRow } from "@evetry/ui/components/product-panel";
import { PanelHeading } from "@evetry/ui/components/workspace-panel";
import { SearchField } from "@evetry/ui/components/search-field";
import "@evetry/ui/mobile.css";
import { useEffect, useId, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  Download,
  LoaderCircle,
  Search,
  ShoppingBag,
} from "lucide-react";
import { Button } from "@evetry/ui/components/ui/button";
import { Alert, AlertDescription } from "@evetry/ui/components/ui/alert";
import { Empty, EmptyHeader, EmptyTitle } from "@evetry/ui/components/ui/empty";
import { Skeleton } from "@evetry/ui/components/ui/skeleton";
import { SparkSheet, SparkUpload } from "@evetry/ui/mobile";
import {
  searchEvetryProducts,
  searchEvetryCollections,
  loadCollectionProducts,
  type CatalogProduct,
  type CatalogCollection,
} from "@evetry/core/evetry-catalog";
import {
  importCatalogItems,
  CatalogImageError,
  downloadCatalogPhoto,
} from "@evetry/core/evetry-import";
import { readModelPhoto } from "@evetry/core/images/model-photo";
import { cn, formatCurrency, getOptimizedImageUrl } from "@evetry/ui/lib/utils";
import type { CuratedProduct } from "@evetry/core/types";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  onPick?: (product: CuratedProduct) => void;
  initialKind?: "products" | "collections";
  density?: "compact" | "comfortable";
  onImport?: (selection: {
    type: "product" | "collection";
    ids: string[];
    shortCodesAvailable: boolean;
  }) => void | Promise<void>;
}
export function EvetryCatalog(props: Props) {
  return (
    <SparkSheet
      open={props.open}
      onOpenChange={props.onOpenChange}
      title="Katalog Evetry"
    >
      {props.open && <CatalogBrowser {...props} />}
    </SparkSheet>
  );
}
/** Embedded catalog with direct selection and import from the product list. */
export function EvetryCatalogPanel({
  onClose,
  ...props
}: Omit<Props, "open" | "onOpenChange" | "onPick"> & { onClose: () => void }) {
  return (
    <CatalogBrowser
      {...props}
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      inline
    />
  );
}
function CatalogBrowser({
  projectId,
  onPick,
  onOpenChange,
  initialKind = "products",
  density = "comfortable",
  onImport,
  inline = false,
}: Props & { inline?: boolean }) {
  const [kind, setKind] = useState(initialKind);
  const [search, setSearch] = useState("");
  const [collection, setCollection] = useState<CatalogCollection | null>(null);
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [collections, setCollections] = useState<CatalogCollection[]>([]);
  const [selected, setSelected] = useState<CatalogProduct[]>([]);
  const [failedPhoto, setFailedPhoto] = useState<CatalogProduct | null>(null);
  const [photoOverrides, setPhotoOverrides] = useState<Record<string, string>>(
    {},
  );
  const [offset, setOffset] = useState(0),
    [nextOffset, setNextOffset] = useState<number | null>(null);
  const [loading, setLoading] = useState(true),
    [busy, setBusy] = useState(false);
  const [error, setError] = useState(""),
    [importError, setImportError] = useState("");
  const [photoFallback, setPhotoFallback] = useState(false),
    [notice, setNotice] = useState("");
  const [retry, setRetry] = useState(0);
  const searchId = useId();
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => {
    const request = new AbortController();
    setLoading(true);
    setError("");
    const timer = window.setTimeout(() => {
      const query = {
        search,
        collectionId: collection?.id,
        offset,
        signal: request.signal,
      };
      const operation =
        kind === "products" || collection
          ? searchEvetryProducts(query)
          : searchEvetryCollections(query);
      void operation
        .then((page) => {
          if (request.signal.aborted) return;
          if (kind === "products" || collection)
            setProducts((previous) => [
              ...new Map(
                [
                  ...(offset ? previous : []),
                  ...(page.items as CatalogProduct[]),
                ].map((item) => [item.id, item]),
              ).values(),
            ]);
          else
            setCollections((previous) => [
              ...new Map(
                [
                  ...(offset ? previous : []),
                  ...(page.items as CatalogCollection[]),
                ].map((item) => [item.id, item]),
              ).values(),
            ]);
          setNextOffset(
            page.pagination.hasMore ? page.pagination.nextOffset : null,
          );
        })
        .catch((failure) => {
          if (!request.signal.aborted)
            setError(
              failure instanceof Error
                ? failure.message
                : "Katalog belum dapat dimuat.",
            );
        })
        .finally(() => {
          if (!request.signal.aborted) setLoading(false);
        });
    }, 250);
    return () => {
      window.clearTimeout(timer);
      request.abort();
    };
  }, [kind, search, collection?.id, offset, retry]);
  const reset = () => {
    setOffset(0);
    setNextOffset(null);
    setProducts([]);
    setCollections([]);
    setError("");
    setNotice("");
    setImportError("");
    setPhotoFallback(false);
  };
  async function saveProducts(overrides = photoOverrides) {
    if (!selected.length || busy) return;
    const items = [...selected];
    const request = new AbortController();
    controller.current?.abort();
    controller.current = request;
    setBusy(true);
    setImportError("");
    setPhotoFallback(false);
    setFailedPhoto(null);
    try {
      const result = await importCatalogItems(projectId, items, undefined, {
        signal: request.signal,
        imageLoader: async (url) => {
          if (overrides[url]) return overrides[url];
          try {
            return await downloadCatalogPhoto(url, request.signal);
          } catch (error) {
            if (!request.signal.aborted && error instanceof CatalogImageError)
              setFailedPhoto(items.find((item) => item.image === url) ?? null);
            throw error;
          }
        },
      });
      if (request.signal.aborted) return;
      setSelected([]);
      setPhotoOverrides({});
      setNotice(items.length + " produk diimpor.");
      if (onImport) {
        await onImport({
          type: "product",
          ids: result.products.map((product) => product.id),
          shortCodesAvailable: items.every(
            (item) => item.shortCodes !== undefined,
          ),
        });
        onOpenChange(false);
      } else if (onPick) {
        onPick(result.products[0]);
        onOpenChange(false);
      }
    } catch (failure) {
      if (!request.signal.aborted) {
        setImportError(
          failure instanceof Error ? failure.message : "Produk gagal diimpor.",
        );
        setPhotoFallback(failure instanceof CatalogImageError);
      }
    } finally {
      if (!request.signal.aborted) setBusy(false);
    }
  }
  async function saveCollection() {
    if (!collection) return;
    const request = new AbortController();
    controller.current?.abort();
    controller.current = request;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const items = await loadCollectionProducts(collection.id, request.signal);
      await importCatalogItems(projectId, items, collection, {
        signal: request.signal,
      });
      if (!request.signal.aborted) {
        setNotice(`Koleksi tersimpan · ${items.length} produk`);
        if (onImport) {
          await onImport({
            type: "collection",
            ids: ["evetry:" + collection.id],
            shortCodesAvailable:
              collection.shortCodes !== undefined &&
              items.every((item) => item.shortCodes !== undefined),
          });
          onOpenChange(false);
        }
      }
    } catch (failure) {
      if (!request.signal.aborted)
        setError(
          failure instanceof Error
            ? failure.message
            : "Koleksi gagal disimpan.",
        );
    } finally {
      if (!request.signal.aborted) setBusy(false);
    }
  }
  const isProducts = kind === "products" || !!collection;
  return (
    <div
      data-slot="catalog-panel"
      className={cn(
        "evetry-catalog",
        density === "compact" && "evetry-catalog-compact",
      )}
    >
      {inline && (
        <div className="flex flex-col gap-3">
          <Button
            variant="ghost"
            className="self-start"
            disabled={busy}
            onClick={() => onOpenChange(false)}
          >
            <ArrowLeft data-icon="inline-start" />
            Produk
          </Button>
          <PanelHeading>Impor Evetry</PanelHeading>
        </div>
      )}
      {!collection ? (
        <Tabs
          value={kind}
          onValueChange={(value) => {
            if (busy || (value !== "products" && value !== "collections"))
              return;
            reset();
            setKind(value);
            setSearch("");
          }}
        >
          <TabsList className="w-full">
            <TabsTrigger value="products" disabled={busy}>
              Produk
            </TabsTrigger>
            <TabsTrigger value="collections" disabled={busy}>
              Koleksi
            </TabsTrigger>
          </TabsList>
        </Tabs>
      ) : (
        <div className="evetry-catalog-collection">
          <Button
            variant="ghost"
            disabled={busy}
            onClick={() => {
              reset();
              setCollection(null);
              setSearch("");
            }}
          >
            <ArrowLeft data-icon="inline-start" />
            Koleksi
          </Button>
          <h3>{collection.title}</h3>
          <Button
            variant="outline"
            disabled={busy}
            onClick={() => void saveCollection()}
          >
            {busy ? (
              <LoaderCircle className="animate-spin" data-icon="inline-start" />
            ) : (
              <Download data-icon="inline-start" />
            )}
            {onImport ? "Impor koleksi" : "Simpan koleksi"}
          </Button>
        </div>
      )}
      <SearchField
        disabled={busy}
        label="Cari di Evetry"
        id={searchId}
        value={search}
        maxLength={100}
        placeholder={isProducts ? "Cari produk atau merek…" : "Cari koleksi…"}
        onChange={(event) => {
          reset();
          setSearch(event.target.value);
        }}
        autoComplete="off"
        enterKeyHint="search"
      />
      {isProducts && !onPick && products.length > 0 && (
        <Field orientation="horizontal">
          <Checkbox
            id={searchId + "-all"}
            disabled={busy}
            checked={products.every((product) =>
              selected.some((item) => item.id === product.id),
            )}
            indeterminate={
              products.some((product) =>
                selected.some((item) => item.id === product.id),
              ) &&
              !products.every((product) =>
                selected.some((item) => item.id === product.id),
              )
            }
            onCheckedChange={(checked) => {
              setSelected((previous) =>
                checked
                  ? [
                      ...new Map(
                        [...previous, ...products].map((item) => [
                          item.id,
                          item,
                        ]),
                      ).values(),
                    ]
                  : previous.filter(
                      (item) =>
                        !products.some((product) => product.id === item.id),
                    ),
              );
              setImportError("");
              setPhotoFallback(false);
              setFailedPhoto(null);
            }}
          />
          <FieldLabel htmlFor={searchId + "-all"}>Pilih semua hasil</FieldLabel>
        </Field>
      )}
      {notice && (
        <p role="status" className="evetry-catalog-notice">
          <Check />
          {notice}
        </p>
      )}
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
          <Button
            variant="outline"
            onClick={() => setRetry((value) => value + 1)}
          >
            Coba lagi
          </Button>
        </Alert>
      )}
      {loading && offset === 0 ? (
        <div
          className="flex flex-col gap-2"
          aria-label="Memuat katalog"
          role="status"
        >
          {[1, 2, 3, 4].map((id) => (
            <Skeleton key={id} className="h-24 w-full" />
          ))}
        </div>
      ) : isProducts ? (
        <FieldGroup className="gap-2" aria-label="Pilih produk">
          {products.map((product) => (
            <ProductRow
              key={product.id}
              name={product.name}
              image={getOptimizedImageUrl(product.image, { width: 160 })}
              description={product.brandName}
              price={formatCurrency(product.minPrice)}
              selection={{
                checked: selected.some((item) => item.id === product.id),
                disabled: busy,
                onCheckedChange: (checked) => {
                  setSelected((previous) =>
                    checked
                      ? onPick
                        ? [product]
                        : [
                            ...previous.filter(
                              (item) => item.id !== product.id,
                            ),
                            product,
                          ]
                      : previous.filter((item) => item.id !== product.id),
                  );
                  setImportError("");
                  setPhotoFallback(false);
                  setFailedPhoto(null);
                },
              }}
            />
          ))}
        </FieldGroup>
      ) : (
        <div className="evetry-catalog-collections">
          {collections.map((item) => (
            <Button
              key={item.id}
              variant="outline"
              disabled={busy}
              className="evetry-catalog-collection-card"
              onClick={() => {
                reset();
                setCollection(item);
                setSearch("");
              }}
            >
              {item.featuredImage ? (
                <img
                  src={getOptimizedImageUrl(item.featuredImage, {
                    width: density === "compact" ? 160 : 640,
                  })}
                  alt=""
                  loading="lazy"
                />
              ) : (
                <ShoppingBag />
              )}
              <span>
                <strong>{item.title}</strong>
                <small>{item.productCount} produk</small>
              </span>
            </Button>
          ))}
        </div>
      )}
      {!loading && !error && !(isProducts ? products : collections).length && (
        <Empty>
          <EmptyHeader>
            <Search />
            <EmptyTitle>Tidak ada hasil</EmptyTitle>
          </EmptyHeader>
        </Empty>
      )}
      {nextOffset !== null && !error && (
        <Button
          variant="outline"
          disabled={loading}
          onClick={() => setOffset(nextOffset)}
        >
          {loading ? "Memuat…" : "Muat lainnya"}
        </Button>
      )}
      {isProducts && (
        <div className="sticky bottom-0 flex flex-col gap-3 border-t border-border bg-background py-3">
          <div className="flex items-center justify-between gap-3">
            <p role="status" className="text-sm text-muted-foreground">
              {selected.length} dipilih
            </p>
            {!!selected.length && (
              <Button
                variant="ghost"
                size="sm"
                disabled={busy}
                onClick={() => {
                  setSelected([]);
                  setPhotoOverrides({});
                  setPhotoFallback(false);
                  setFailedPhoto(null);
                  setImportError("");
                }}
              >
                Batal pilih
              </Button>
            )}
          </div>
          {importError && (
            <Alert variant="destructive">
              <AlertDescription>{importError}</AlertDescription>
            </Alert>
          )}
          {photoFallback && failedPhoto && (
            <SparkUpload
              label={"Foto " + failedPhoto.name}
              description="JPG, PNG, WEBP · Maks. 10 MB"
              accept="image/jpeg,image/png,image/webp"
              multiple={false}
              busy={busy}
              onFiles={(files) => {
                void readModelPhoto(files[0])
                  .then((photo) => {
                    const overrides = {
                      ...photoOverrides,
                      [failedPhoto.image]: photo,
                    };
                    setPhotoOverrides(overrides);
                    return saveProducts(overrides);
                  })
                  .catch((failure) =>
                    setImportError(
                      failure instanceof Error
                        ? failure.message
                        : "Foto tidak valid.",
                    ),
                  );
              }}
            />
          )}
          <Button
            disabled={!selected.length || busy}
            onClick={() => void saveProducts()}
          >
            {busy ? (
              <LoaderCircle className="animate-spin" data-icon="inline-start" />
            ) : (
              <Download data-icon="inline-start" />
            )}
            {busy
              ? "Mengimpor…"
              : onPick
                ? "Gunakan produk"
                : selected.length
                  ? "Impor (" + selected.length + ")"
                  : "Impor"}
          </Button>
        </div>
      )}
    </div>
  );
}
