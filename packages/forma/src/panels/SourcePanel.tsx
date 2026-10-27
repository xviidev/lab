import { ProductPanel, ProductRow } from "@evetry/ui/components/product-panel";
import { PanelHeading } from "@evetry/ui/components/workspace-panel";
import { useState } from "react";
import {
  CheckIcon,
  ImageIcon,
  Loader2Icon,
  PlusIcon,
  RotateCwIcon,
  XIcon,
} from "lucide-react";
import { SearchField } from "@evetry/ui/components/search-field";
import { Button } from "@evetry/ui/components/ui/button";
import { Alert, AlertDescription } from "@evetry/ui/components/ui/alert";
import { Tabs, TabsList, TabsTrigger } from "@evetry/ui/components/ui/tabs";
import { useStudio } from "../studio-context";

export function SourcePanel() {
  const {
    sourceCatalog,
    sourceActions,
    sourceImport,
    sourceGenerationError,
    generateSelectedSourcePages,
    data,
    sourceProducts,
    sourceCollections,
    sourceLoadState,
    retrySource,
    sources,
    targetType,
    setTargetType,
    query,
    setQuery,
    chooseTarget,
  } = useStudio();
  const [sourceQuery, setSourceQuery] = useState("");
  const targets =
    targetType === "product"
      ? sourceCatalog.products.map((item) => ({
          id: item.id,
          title: item.name,
          image: item.image,
          subtitle: item.brandName || "Produk",
        }))
      : sourceCatalog.collections.map((item) => ({
          id: item.id,
          title: item.title,
          image: item.featuredImage,
          subtitle: item.productCount + " produk",
        }));
  const choices = targets.filter((item) =>
    (item.title + " " + item.subtitle)
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  if (sourceImport)
    return (
      <aside
        aria-label="Impor produk"
        className="flex h-[min(36rem,65dvh)] min-w-0 flex-col overflow-y-auto border-r border-border bg-card p-4 lg:h-full"
      >
        {sourceImport}
      </aside>
    );
  if (data)
    return (
      <aside
        aria-label="Produk dan koleksi"
        className="flex h-[min(36rem,65dvh)] min-w-0 flex-col overflow-y-auto border-r border-border bg-card p-4 lg:h-full"
      >
        <ProductPanel
          count={targets.length}
          actions={sourceActions}
          query={query}
          onQueryChange={setQuery}
          searchLabel={
            targetType === "product" ? "Cari produk" : "Cari koleksi"
          }
          empty={!choices.length}
          emptyLabel={
            targetType === "product" ? "Belum ada produk" : "Belum ada koleksi"
          }
          filters={
            <Tabs
              value={targetType}
              onValueChange={(key) => {
                if (key === "product" || key === "collection") {
                  setTargetType(key);
                  setQuery("");
                }
              }}
            >
              <TabsList className="w-full">
                <TabsTrigger value="product">Produk</TabsTrigger>
                <TabsTrigger value="collection">Koleksi</TabsTrigger>
              </TabsList>
            </Tabs>
          }
        >
          <ul
            className="grid min-w-0 gap-2"
            aria-label={
              targetType === "product" ? "Daftar produk" : "Daftar koleksi"
            }
          >
            {choices.map((item) => (
              <li key={item.id}>
                <ProductRow
                  name={item.title}
                  image={item.image}
                  description={item.subtitle}
                />
              </li>
            ))}
          </ul>
        </ProductPanel>
      </aside>
    );
  const selected = sources
    .map((source) => {
      const product =
        source.type === "product"
          ? sourceCatalog.products.find((item) => item.id === source.id)
          : undefined;
      const collection =
        source.type === "collection"
          ? sourceCatalog.collections.find((item) => item.id === source.id)
          : undefined;
      const state = sourceLoadState[source.type + ":" + source.id];
      return {
        ...source,
        title: product?.name ?? collection?.title ?? source.id,
        image: product?.image ?? collection?.featuredImage,
        subtitle: collection
          ? "Koleksi · " + collection.productCount + " produk"
          : source.type === "collection"
            ? "Koleksi"
            : "Produk",
        state,
      };
    })
    .filter(
      (item) =>
        sources.length <= 5 ||
        item.title.toLowerCase().includes(sourceQuery.toLowerCase()),
    );

  return (
    <aside
      aria-label="Sumber data"
      className="flex h-[min(36rem,65dvh)] min-w-0 flex-col overflow-hidden border-r border-border bg-card lg:h-full"
    >
      <header className="shrink-0 border-b border-border p-4">
        <PanelHeading>Produk</PanelHeading>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          Koleksi otomatis menyertakan seluruh produknya.
        </p>
        {sourceActions}
        {sourceGenerationError && (
          <Alert className="mt-3">
            <AlertDescription>{sourceGenerationError}</AlertDescription>
          </Alert>
        )}
      </header>
      <section
        aria-label="Sumber terpilih"
        className="flex max-h-[44%] shrink-0 flex-col border-b border-border"
      >
        <div className="flex items-center justify-between gap-2 px-4 pt-3 pb-2">
          <h3 className="text-xs font-semibold">
            Digunakan ({sources.length})
          </h3>
          <span role="status" className="text-[11px] text-muted-foreground">
            {sourceProducts.length} produk tersedia
          </span>
        </div>
        {sources.length > 0 && !data && (
          <div className="px-4 pb-2">
            <Button
              size="sm"
              onClick={generateSelectedSourcePages}
              disabled={Object.values(sourceLoadState).includes("loading")}
            >
              Buat halaman
            </Button>
          </div>
        )}
        {sources.length > 5 && (
          <div className="px-4 pb-2">
            <SearchField
              label="Cari sumber terpilih"
              value={sourceQuery}
              onChange={(event) => setSourceQuery(event.target.value)}
              placeholder="Cari sumber terpilih"
            />
          </div>
        )}
        <div className="min-h-0 overflow-y-auto px-2 pb-2">
          {!sources.length && (
            <p className="px-2 py-3 text-xs text-muted-foreground">
              Belum ada sumber. Tambahkan dari daftar di bawah.
            </p>
          )}
          {sources.length > 0 && !selected.length && (
            <p className="px-2 py-3 text-xs text-muted-foreground">
              Sumber tidak ditemukan.
            </p>
          )}
          <ul aria-label="Daftar sumber terpilih">
            {selected.map((item) => (
              <li
                key={item.type + item.id}
                className="flex items-center gap-2 rounded-lg px-2 py-2"
              >
                <SourceThumbnail image={item.image} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium">{item.title}</p>
                  <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                    {item.state === "loading"
                      ? "Memuat data…"
                      : item.state === "error"
                        ? "Gagal memuat data"
                        : item.subtitle}
                  </p>
                </div>
                {item.state === "loading" && (
                  <Loader2Icon
                    aria-label="Memuat data"
                    className="size-3.5 animate-spin text-muted-foreground"
                  />
                )}
                {item.state === "error" && (
                  <Button
                    size="icon-xs"
                    className="min-h-0! min-w-0! size-6!"
                    variant="ghost"
                    aria-label={"Coba lagi " + item.title}
                    onClick={() =>
                      retrySource({ type: item.type, id: item.id })
                    }
                  >
                    <RotateCwIcon />
                  </Button>
                )}
                <Button
                  size="icon-xs"
                  className="min-h-0! min-w-0! size-6!"
                  variant="ghost"
                  aria-label={"Hapus sumber " + item.title}
                  onClick={() => chooseTarget(item.type, item.id)}
                >
                  <XIcon />
                </Button>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <section
        aria-label="Tambah sumber"
        className="flex min-h-0 flex-1 flex-col"
      >
        <div className="flex shrink-0 flex-col gap-2 px-4 pt-3 pb-2">
          <h3 className="text-xs font-semibold">Tambah sumber</h3>
          <Tabs
            value={targetType}
            onValueChange={(key) => {
              if (key === "product" || key === "collection") {
                setTargetType(key);
                setQuery("");
              }
            }}
            className="gap-0"
          >
            <TabsList className="w-full">
              <TabsTrigger value="product">Produk</TabsTrigger>
              <TabsTrigger value="collection">Koleksi</TabsTrigger>
            </TabsList>
          </Tabs>
          <SearchField
            label={"Cari " + (targetType === "product" ? "produk" : "koleksi")}
            placeholder={
              "Cari " + (targetType === "product" ? "produk" : "koleksi")
            }
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
          {choices.map((item) => {
            const explicit = sources.some(
              (source) => source.type === targetType && source.id === item.id,
            );
            const inherited =
              targetType === "product"
                ? sourceCollections.find((collection) =>
                    collection.products.some(
                      (product) => product.id === item.id,
                    ),
                  )
                : undefined;
            const included = explicit || !!inherited;
            return (
              <Button
                variant="ghost"
                key={item.id}
                type="button"
                aria-label={
                  (included ? "Sudah tersedia " : "Tambahkan sumber ") +
                  item.title
                }
                disabled={included}
                onClick={() => chooseTarget(targetType, item.id)}
                className="h-auto w-full justify-start gap-2 px-2 py-2 text-left disabled:cursor-default"
              >
                <SourceThumbnail image={item.image} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-medium">
                    {item.title}
                  </span>
                  <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
                    {inherited
                      ? "Termasuk dari " + inherited.title
                      : explicit
                        ? "Sudah ditambahkan"
                        : item.subtitle}
                  </span>
                </span>
                {included ? (
                  <CheckIcon className="size-3.5 text-muted-foreground" />
                ) : (
                  <PlusIcon className="size-3.5 text-muted-foreground" />
                )}
              </Button>
            );
          })}
          {!choices.length && (
            <p className="px-2 py-6 text-center text-xs text-muted-foreground">
              {query ? "Tidak ditemukan." : "Belum ada data."}
            </p>
          )}
        </div>
      </section>
    </aside>
  );
}

function SourceThumbnail({ image }: { image?: string | null }) {
  return image ? (
    <img
      src={image}
      alt=""
      loading="lazy"
      decoding="async"
      className="size-8 shrink-0 rounded-md object-cover"
    />
  ) : (
    <span className="grid size-8 shrink-0 place-items-center rounded-md bg-muted text-muted-foreground">
      <ImageIcon className="size-3.5" />
    </span>
  );
}
