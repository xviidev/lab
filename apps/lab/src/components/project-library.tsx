import { cn } from "@evetry/ui/lib/utils";
/** Project-local library with optional Evetry catalog import. */
import { lazy, Suspense, useRef, useState } from "react";
import { ClipboardPaste, FolderOpen, ImagePlus, Plus, X } from "lucide-react";
import { Button } from "@evetry/ui/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@evetry/ui/components/ui/card";
import { FieldGroup, Field, FieldLabel } from "@evetry/ui/components/ui/field";
import { Input } from "@evetry/ui/components/ui/input";
import { Checkbox } from "@evetry/ui/components/ui/checkbox";
import { Alert, AlertDescription } from "@evetry/ui/components/ui/alert";
import { readModelPhoto } from "@evetry/core/images/model-photo";
import { patchWorkspace, type Workspace } from "@evetry/core/workspaces";
import type { CuratedProduct } from "@evetry/core/types";
import {
  extractImageFilesFromClipboardEvent,
  readImageFilesFromClipboard,
} from "@evetry/ui/lib/clipboard";

const EvetryCatalog = lazy(() =>
  import("@evetry/spark/evetry-catalog").then((module) => ({
    default: module.EvetryCatalog,
  })),
);

export function ProjectLibrary({
  workspace,
  onChange,
  defaultOpen = false,
  enableEvetry = false,
  collectionsOnly = false,
}: {
  workspace: Workspace;
  defaultOpen?: boolean;
  enableEvetry?: boolean;
  collectionsOnly?: boolean;
  onChange: (next: Workspace) => void;
}) {
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [open, setOpen] = useState(defaultOpen);
  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [category, setCategory] = useState("");
  const [price, setPrice] = useState("");
  const [image, setImage] = useState("");
  const [collectionName, setCollectionName] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const upload = useRef<HTMLInputElement>(null);

  const processProductFile = async (file: File) => {
    setBusy(true);
    try {
      setImage(await readModelPhoto(file));
      setError("");
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Foto tidak dapat dibaca.",
      );
    } finally {
      setBusy(false);
    }
  };
  async function addProduct() {
    if (!name.trim() || !image) {
      setError("Isi nama dan unggah foto produk terlebih dahulu.");
      return;
    }
    const amount = price.trim() ? Number(price) : 0;
    if (!Number.isFinite(amount) || amount < 0) {
      setError("Harga harus berupa angka positif.");
      return;
    }
    setBusy(true);
    setError("");
    const product: CuratedProduct = {
      id: crypto.randomUUID(),
      name: name.trim(),
      brandName: brand.trim(),
      image,
      categoryId: category.trim() || null,
      categoryName: category.trim() || null,
      slug: "",
      rating: null,
      reviewsCount: 0,
      brandVerified: false,
      tags: [],
      marketplaces: [],
      minPrice: amount,
      maxPrice: amount,
      status: "PUBLISHED",
      createdAt: new Date().toISOString(),
    };
    const products = [...workspace.products, product];
    try {
      await patchWorkspace(workspace.projectId, { products });
      onChange({ ...workspace, products });
      setName("");
      setBrand("");
      setPrice("");
      setImage("");
    } catch {
      setError("Produk gagal disimpan. Periksa ruang perangkat.");
    } finally {
      setBusy(false);
    }
  }
  async function addCollection() {
    if (!collectionName.trim() || !selected.length) {
      setError("Isi nama koleksi dan pilih produknya.");
      return;
    }
    setBusy(true);
    const products = workspace.products.filter((product) =>
      selected.includes(product.id),
    );
    const collections = [
      ...workspace.collections,
      {
        id: crypto.randomUUID(),
        title: collectionName.trim(),
        featuredImage: products[0].image,
        products,
      },
    ];
    try {
      await patchWorkspace(workspace.projectId, { collections });
      onChange({ ...workspace, collections });
      setSelected([]);
      setCollectionName("");
      setError("");
    } catch {
      setError("Koleksi gagal disimpan.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="mb-5">
      {enableEvetry && (
        <>
          <Button className="mb-3 w-full" onClick={() => setCatalogOpen(true)}>
            Cari produk & koleksi Evetry
          </Button>
          {catalogOpen && (
            <Suspense>
              <EvetryCatalog
                open={catalogOpen}
                onOpenChange={setCatalogOpen}
                projectId={workspace.projectId}
              />
            </Suspense>
          )}
        </>
      )}
      <Button
        variant="outline"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
      >
        <FolderOpen data-icon="inline-start" />
        {collectionsOnly ? "Koleksi" : "Produk proyek"} ·{" "}
        {workspace.products.length} produk · {workspace.collections.length}{" "}
        koleksi
      </Button>
      {open && (
        <Card className="mt-3">
          <CardHeader>
            <CardTitle>
              {collectionsOnly ? "Koleksi proyek" : "Produk proyek"}
            </CardTitle>
            <CardDescription>
              Tambahkan produk dari perangkat Anda. Gunakan di sumber Forma,
              pemilih produk Spark, atau susun menjadi koleksi.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div
              className={cn("grid gap-6", !collectionsOnly && "lg:grid-cols-2")}
            >
              {!collectionsOnly && (
                <FieldGroup
                  onPaste={async (event) => {
                    if (busy) return;
                    const target = event.target as HTMLElement | null;
                    if (
                      target &&
                      (target.tagName === "INPUT" || target.tagName === "TEXTAREA")
                    ) {
                      if (event.clipboardData?.getData("text/plain")) return;
                    }
                    const files = await extractImageFilesFromClipboardEvent(
                      event.nativeEvent,
                    );
                    if (files[0]) {
                      event.preventDefault();
                      void processProductFile(files[0]);
                    }
                  }}
                >
                  <Field>
                    <FieldLabel htmlFor="local-product-name">
                      Nama produk
                    </FieldLabel>
                    <Input
                      id="local-product-name"
                      value={name}
                      maxLength={300}
                      onChange={(event) => setName(event.target.value)}
                    />
                  </Field>
                  <div className="grid grid-cols-2 gap-3">
                    <Field>
                      <FieldLabel htmlFor="local-brand">Merek</FieldLabel>
                      <Input
                        id="local-brand"
                        value={brand}
                        onChange={(event) => setBrand(event.target.value)}
                      />
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="local-category">Kategori</FieldLabel>
                      <Input
                        id="local-category"
                        value={category}
                        placeholder="Atasan, tas, sepatu…"
                        onChange={(event) => setCategory(event.target.value)}
                      />
                    </Field>
                  </div>
                  <Field>
                    <FieldLabel htmlFor="local-price">
                      Harga (Rp, opsional)
                    </FieldLabel>
                    <Input
                      id="local-price"
                      type="number"
                      min="0"
                      value={price}
                      onChange={(event) => setPrice(event.target.value)}
                    />
                  </Field>
                  <Field>
                    <FieldLabel>Foto produk</FieldLabel>
                    <input
                      hidden
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      ref={upload}
                      onChange={async (event) => {
                        const file = event.target.files?.[0];
                        event.target.value = "";
                        if (file) void processProductFile(file);
                      }}
                    />
                    {image && (
                      <img
                        src={image}
                        alt="Pratinjau produk baru"
                        className="size-24 rounded-md border object-contain"
                      />
                    )}
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="outline"
                        disabled={busy}
                        onClick={() => upload.current?.click()}
                      >
                        <ImagePlus data-icon="inline-start" />
                        {image ? "Ganti foto" : "Unggah foto"}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        disabled={busy}
                        title="Tempel gambar dari clipboard (Ctrl+V)"
                        onClick={async () => {
                          try {
                            const files = await readImageFilesFromClipboard();
                            if (files[0]) void processProductFile(files[0]);
                          } catch (failure) {
                            setError(
                              failure instanceof Error
                                ? failure.message
                                : "Foto tidak dapat dibaca dari clipboard.",
                            );
                          }
                        }}
                      >
                        <ClipboardPaste data-icon="inline-start" />
                        Tempel foto
                      </Button>
                    </div>
                  </Field>
                  <Button disabled={busy} onClick={() => void addProduct()}>
                    <Plus data-icon="inline-start" />
                    Simpan produk
                  </Button>
                </FieldGroup>
              )}
              <div className="flex min-w-0 flex-col gap-4">
                <h3 className="text-sm font-medium">Produk & koleksi lokal</h3>
                {workspace.products.length ? (
                  <div className="flex max-h-64 flex-col gap-2 overflow-auto">
                    {workspace.products.map((product) => (
                      <label
                        className="flex cursor-pointer items-center gap-3 rounded-md border p-2"
                        key={product.id}
                      >
                        <Checkbox
                          aria-label={`Masukkan ${product.name} ke koleksi`}
                          checked={selected.includes(product.id)}
                          onCheckedChange={(checked) =>
                            setSelected((current) =>
                              checked
                                ? [...current, product.id]
                                : current.filter((id) => id !== product.id),
                            )
                          }
                        />
                        <img
                          src={product.image}
                          alt=""
                          className="size-10 rounded object-contain"
                        />
                        <span className="min-w-0 flex-1 truncate text-sm">
                          {product.name}
                        </span>
                      </label>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    Belum ada produk. Tambahkan foto serta detailnya terlebih
                    dahulu.
                  </p>
                )}
                <FieldGroup>
                  <Field>
                    <FieldLabel htmlFor="local-collection">
                      Nama koleksi
                    </FieldLabel>
                    <Input
                      id="local-collection"
                      placeholder="Koleksi baru…"
                      value={collectionName}
                      onChange={(event) =>
                        setCollectionName(event.target.value)
                      }
                    />
                  </Field>
                  <Button
                    variant="outline"
                    disabled={busy}
                    onClick={() => void addCollection()}
                  >
                    Buat koleksi dari {selected.length} produk
                  </Button>
                </FieldGroup>
                {workspace.collections.map((collection) => (
                  <p
                    className="text-xs text-muted-foreground"
                    key={collection.id}
                  >
                    {collection.title} · {collection.products.length} produk
                  </p>
                ))}
              </div>
            </div>
            {error && (
              <Alert variant="destructive" className="mt-4">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>
      )}
    </section>
  );
}
