import { Textarea } from "@evetry/ui/components/ui/textarea";
import { productEditorValues } from "./product-data";
import { cn } from "@evetry/ui/lib/utils";
import { useId, useState, useEffect, useRef } from "react";
import {
  ArrowDown,
  ArrowUp,
  Braces,
  ImagePlus,
  Plus,
  Trash2,
} from "lucide-react";
import type { CuratedProduct } from "@evetry/core/types";
import {
  libraryProductPhotos,
  localProductSchema,
  saveLibraryProduct,
  type Workspace,
} from "@evetry/core/workspaces";
import { readModelPhoto } from "@evetry/core/images/model-photo";
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from "@evetry/ui/components/ui/tabs";
import {
  Collapsible,
  CollapsibleTrigger,
  CollapsibleContent,
} from "@evetry/ui/components/ui/collapsible";
import { Separator } from "@evetry/ui/components/ui/separator";
import { ProductPanel, ProductRow } from "@evetry/ui/components/product-panel";
import { Button } from "@evetry/ui/components/ui/button";
import { Badge } from "@evetry/ui/components/ui/badge";
import {
  Field,
  FieldGroup,
  FieldLabel,
  FieldDescription,
  FieldSet,
  FieldLegend,
} from "@evetry/ui/components/ui/field";
import { Input } from "@evetry/ui/components/ui/input";
import { Alert, AlertDescription } from "@evetry/ui/components/ui/alert";
import { Empty, EmptyHeader, EmptyTitle } from "@evetry/ui/components/ui/empty";
import { SparkTextField, SparkUpload, SparkOptions } from "@evetry/ui/mobile";

function newProduct(): CuratedProduct {
  return {
    id: crypto.randomUUID(),
    name: "",
    brandName: "",
    image: "",
    slug: "",
    rating: null,
    reviewsCount: 0,
    brandVerified: false,
    tags: [],
    marketplaces: [],
    minPrice: 0,
    maxPrice: 0,
    status: "PUBLISHED",
    createdAt: new Date().toISOString(),
  };
}

/** Product enrichment is local to the Lab project, independent of its original provider. */
export function ProductLibrary({
  workspace,
  onChange,
  onImport,
  productId,
  createNew = false,
  onOpenProduct,
  onCreate,
  onBack,
  onDirtyChange,
  compact = false,
  showHeading = true,
}: {
  workspace: Workspace;
  onChange: (workspace: Workspace) => void;
  onImport: () => void;
  productId?: string;
  createNew?: boolean;
  onOpenProduct: (id: string) => void;
  onCreate: () => void;
  onBack: () => void;
  onDirtyChange: (dirty: boolean) => void;
  compact?: boolean;
  showHeading?: boolean;
}) {
  const [query, setQuery] = useState("");
  const product = workspace.products.find((item) => item.id === productId);
  if (createNew)
    return (
      <NewProductEditor
        compact={compact}
        projectId={workspace.projectId}
        onClose={onBack}
        onDirtyChange={onDirtyChange}
        onSaved={(next) => {
          onDirtyChange(false);
          onChange(next);
          onBack();
        }}
      />
    );
  if (productId) {
    if (!product)
      return (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>Produk tidak ditemukan</EmptyTitle>
          </EmptyHeader>
          <Button variant="outline" onClick={onBack}>
            Kembali ke produk
          </Button>
        </Empty>
      );
    return (
      <ProductEditor
        compact={compact}
        key={createNew ? "new" : product.id}
        product={product}
        projectId={workspace.projectId}
        onClose={onBack}
        onDirtyChange={onDirtyChange}
        onSaved={(next) => {
          onDirtyChange(false);
          onChange(next);
          onBack();
        }}
      />
    );
  }
  const filtered = workspace.products.filter((product) =>
    [product.name, product.brandName, product.categoryName, ...product.tags]
      .join(" ")
      .toLocaleLowerCase()
      .includes(query.trim().toLocaleLowerCase()),
  );
  return (
    <ProductPanel
      showHeading={showHeading}
      count={workspace.products.length}
      query={query}
      onQueryChange={setQuery}
      empty={!filtered.length}
      actions={
        <>
          <Button variant="outline" onClick={onImport}>
            Impor Evetry
          </Button>
          <Button
            size={compact ? "icon-sm" : "default"}
            onClick={onCreate}
            aria-label="Tambah produk"
          >
            <Plus data-icon="inline-start" />
            {!compact && "Tambah produk"}
          </Button>
        </>
      }
    >
      <ul
        className={cn(
          "grid min-w-0 gap-2",
          !compact && "md:grid-cols-2 xl:grid-cols-3",
        )}
      >
        {filtered.map((product) => (
          <li key={product.id} className="min-w-0">
            <ProductRow
              name={product.name}
              image={product.image}
              description={product.brandName}
              onOpen={() => onOpenProduct(product.id)}
            >
              <Badge variant="secondary">
                {libraryProductPhotos(product).length} foto
              </Badge>
              {product.attributeJson?.trim() && (
                <Badge variant="outline">
                  <Braces />
                  JSON
                </Badge>
              )}
              {product.status !== "PUBLISHED" && (
                <Badge variant="secondary">
                  {product.status === "ARCHIVED" ? "Arsip" : "Draft"}
                </Badge>
              )}
            </ProductRow>
          </li>
        ))}
      </ul>
    </ProductPanel>
  );
}

function NewProductEditor(
  props: Omit<Parameters<typeof ProductEditor>[0], "product">,
) {
  const [product] = useState(newProduct);
  return <ProductEditor {...props} product={product} />;
}

function ProductEditor({
  product,
  projectId,
  onClose,
  onSaved,
  onDirtyChange,
  compact = false,
}: {
  product: CuratedProduct;
  projectId: string;
  onClose: () => void;
  onSaved: (workspace: Workspace) => void;
  onDirtyChange: (dirty: boolean) => void;
  compact?: boolean;
}) {
  const id = useId();
  const committed = useRef(false);
  const [draft, setDraft] = useState(() => productEditorValues(product));
  const [photos, setPhotos] = useState(() => libraryProductPhotos(product));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("detail");
  const [tags, setTags] = useState(product.tags.join(", "));
  const json = draft.attributeJson ?? "";
  const jsonValid =
    localProductSchema.shape.attributeJson.safeParse(json).success;
  const update = (changes: Partial<CuratedProduct>) =>
    setDraft((current) => ({ ...current, ...changes }));
  const move = (index: number, direction: -1 | 1) =>
    setPhotos((current) => {
      const next = [...current];
      const other = index + direction;
      if (other < 0 || other >= next.length) return current;
      [next[index], next[other]] = [next[other], next[index]];
      return next;
    });
  const upload = async (files: File[]) => {
    if (busy) return;
    if (photos.length + files.length > 12) {
      setError("Maksimal 12 foto per produk.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const added = await Promise.all(
        files.map(async (file) => ({
          id: crypto.randomUUID(),
          label: file.name.slice(0, 300),
          image: await readModelPhoto(file),
        })),
      );
      setPhotos((current) => [
        ...new Map(
          [...current, ...added].map((photo) => [photo.image, photo]),
        ).values(),
      ]);
    } catch (failure) {
      setError(
        failure instanceof Error ? failure.message : "Foto tidak dapat dimuat.",
      );
    } finally {
      setBusy(false);
    }
  };
  const save = async () => {
    if (busy) return;
    if (!draft.name.trim() || !photos.length) {
      setError("Isi nama dan tambahkan foto produk.");
      return;
    }
    if (!jsonValid) {
      setError(
        "Atribut harus berupa satu objek JSON yang valid, maksimal 50.000 karakter.",
      );
      return;
    }
    setBusy(true);
    setError("");
    try {
      const next = await saveLibraryProduct(projectId, {
        ...draft,
        name: draft.name.trim(),
        image: photos[0].image,
        photos,
        tags: [
          ...new Set(
            tags
              .split(",")
              .map((tag) => tag.trim())
              .filter(Boolean),
          ),
        ],
        attributeJson: json.trim(),
      });
      committed.current = true;
      onDirtyChange(false);
      onSaved(next);
    } catch (failure) {
      setError(
        failure instanceof Error ? failure.message : "Produk gagal disimpan.",
      );
    } finally {
      setBusy(false);
    }
  };
  const initial = useRef(
    JSON.stringify({
      draft: productEditorValues(product),
      photos: libraryProductPhotos(product),
      tags: product.tags.join(", "),
    }),
  );
  const dirty = JSON.stringify({ draft, photos, tags }) !== initial.current;
  useEffect(() => {
    onDirtyChange(!committed.current && (dirty || busy));
  }, [dirty, busy, onDirtyChange]);
  useEffect(() => () => onDirtyChange(false), [onDirtyChange]);
  return (
    <section className="spark-product-editor flex min-w-0 flex-col gap-5">
      <header className="flex items-center gap-3">
        <Button
          variant="outline"
          size="icon"
          className="size-16 shrink-0"
          aria-label="Lihat foto produk"
          onClick={() => setTab("photos")}
        >
          {photos[0] ? (
            <img
              src={photos[0].image}
              alt=""
              className="size-full object-contain"
            />
          ) : (
            <ImagePlus />
          )}
        </Button>
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <div className="min-w-0">
            <h2 className="font-heading text-base font-medium">
              {product.name ? "Edit produk" : "Tambah produk"}
            </h2>
            <p className="text-sm text-muted-foreground">
              {dirty
                ? "Perubahan belum disimpan"
                : product.name || "Produk baru"}
            </p>
          </div>
        </div>
      </header>
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {!jsonValid && (
        <Alert variant="destructive">
          <AlertDescription>
            Atribut JSON belum valid. Periksa tab Atribut.
          </AlertDescription>
        </Alert>
      )}
      <Tabs value={tab} onValueChange={(value) => setTab(String(value))}>
        <TabsList className="w-full" aria-label="Bagian produk">
          <TabsTrigger value="detail">Detail</TabsTrigger>
          <TabsTrigger value="photos">Foto ({photos.length})</TabsTrigger>
          <TabsTrigger value="attributes">Atribut</TabsTrigger>
        </TabsList>
        <TabsContent value="detail">
          <FieldSet className="py-3">
            <FieldLegend className="sr-only">Detail produk</FieldLegend>
            <FieldGroup
              className={cn(
                "spark-product-detail-fields gap-5",
                !compact && "grid lg:grid-cols-2",
              )}
            >
              <SparkTextField
                label="Nama produk"
                value={draft.name}
                maxLength={300}
                onChange={(name) => update({ name })}
              />
              <SparkTextField
                label="Merek"
                value={draft.brandName}
                onChange={(brandName) => update({ brandName })}
              />
              <SparkTextField
                label="Kategori"
                value={draft.categoryName ?? ""}
                onChange={(categoryName) => update({ categoryName })}
              />
              <SparkTextField
                label="Deskripsi detail"
                multiline
                rows={5}
                maxLength={12000}
                value={draft.description ?? ""}
                onChange={(description) => update({ description })}
                placeholder="Bahan, warna, potongan, dan ukuran."
              />
            </FieldGroup>
            <Separator />
            <Collapsible>
              <CollapsibleTrigger>Informasi tambahan</CollapsibleTrigger>
              <CollapsibleContent>
                <FieldGroup className="pt-4">
                  <Field>
                    <FieldLabel htmlFor={id + "-price"}>Harga (Rp)</FieldLabel>
                    <Input
                      id={id + "-price"}
                      type="number"
                      min={0}
                      value={draft.minPrice}
                      onChange={(event) => {
                        const price = Number(event.target.value);
                        if (Number.isFinite(price) && price >= 0)
                          update({ minPrice: price, maxPrice: price });
                      }}
                    />
                  </Field>
                  <SparkTextField
                    label="Tag"
                    value={tags}
                    onChange={setTags}
                    description="Pisahkan dengan koma."
                  />
                  <SparkOptions
                    label="Status"
                    value={draft.status}
                    onChange={(status) =>
                      update({ status: status as CuratedProduct["status"] })
                    }
                    options={[
                      { value: "PUBLISHED", label: "Aktif" },
                      { value: "DRAFT", label: "Draft" },
                      { value: "ARCHIVED", label: "Arsip" },
                    ]}
                  />
                  <SparkTextField
                    label="Catatan produk"
                    multiline
                    maxLength={4000}
                    value={draft.notes ?? ""}
                    onChange={(notes) => update({ notes })}
                  />
                </FieldGroup>
              </CollapsibleContent>
            </Collapsible>
          </FieldSet>
        </TabsContent>
        <TabsContent value="photos">
          <FieldSet className="py-3">
            <FieldLegend className="sr-only">Galeri produk</FieldLegend>
            <FieldGroup>
              {" "}
              <SparkUpload
                label="Tambah foto produk"
                description={`${photos.length}/12 foto · JPG, PNG, WEBP`}
                accept="image/png,image/jpeg,image/webp"
                busy={busy}
                onFiles={(files) => void upload(files)}
                icon={<ImagePlus />}
              />
              <div
                className={cn(
                  "grid min-w-0 gap-4",
                  compact ? "grid-cols-2" : "sm:grid-cols-2 xl:grid-cols-3",
                )}
              >
                {photos.map((photo, index) => (
                  <div key={photo.id} className="flex flex-col gap-2">
                    <div className="flex min-w-0 flex-col gap-3">
                      <img
                        src={photo.image}
                        alt={photo.label}
                        className={cn(
                          "aspect-square w-full rounded-lg bg-muted object-contain",
                          compact ? "max-h-40" : "max-h-80",
                        )}
                      />
                      <Field className="min-w-0 flex-1">
                        <FieldLabel htmlFor={id + photo.id}>
                          {index === 0 ? "Foto utama" : "Foto " + (index + 1)}
                        </FieldLabel>
                        <Input
                          id={id + photo.id}
                          value={photo.label}
                          maxLength={300}
                          placeholder="Tampak depan, belakang, detail…"
                          onChange={(event) =>
                            setPhotos((current) =>
                              current.map((item) =>
                                item.id === photo.id
                                  ? { ...item, label: event.target.value }
                                  : item,
                              ),
                            )
                          }
                        />
                      </Field>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      <Button
                        variant="outline"
                        size="icon-sm"
                        disabled={busy || index === 0}
                        aria-label={"Naikkan foto " + (index + 1)}
                        onClick={() => move(index, -1)}
                      >
                        <ArrowUp />
                      </Button>
                      <Button
                        variant="outline"
                        size="icon-sm"
                        disabled={busy || index === photos.length - 1}
                        aria-label={"Turunkan foto " + (index + 1)}
                        onClick={() => move(index, 1)}
                      >
                        <ArrowDown />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={"Hapus foto " + (index + 1)}
                        disabled={busy}
                        onClick={() =>
                          setPhotos((current) =>
                            current.filter((item) => item.id !== photo.id),
                          )
                        }
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
              <FieldDescription>
                Foto pertama menjadi foto utama. Maksimal 12 foto per produk.
              </FieldDescription>
            </FieldGroup>
          </FieldSet>
        </TabsContent>
        <TabsContent value="attributes">
          <FieldSet className="py-3">
            <FieldLegend className="sr-only">Atribut JSON</FieldLegend>
            <FieldGroup className="max-w-4xl">
              {" "}
              <Field data-invalid={!jsonValid}>
                <FieldLabel htmlFor={id + "-json"}>Atribut JSON</FieldLabel>
                <Textarea
                  id={id + "-json"}
                  rows={16}
                  maxLength={50000}
                  value={json}
                  aria-invalid={!jsonValid}
                  onChange={(event) =>
                    update({ attributeJson: event.target.value })
                  }
                  placeholder='{"material":"cotton","color":"cream"}'
                />
                {!jsonValid && (
                  <FieldDescription>
                    Satu objek JSON yang valid, maksimal 50.000 karakter.
                  </FieldDescription>
                )}
              </Field>
              <FieldDescription>
                Detail produk dapat dipakai ulang saat memilih produk di
                workflow.
              </FieldDescription>
            </FieldGroup>
          </FieldSet>
        </TabsContent>
      </Tabs>
      <footer className="spark-product-editor-actions sticky bottom-0 mt-auto flex items-center justify-between gap-3 border-t border-border bg-card py-3">
        <Button variant="outline" disabled={busy} onClick={onClose}>
          Batal
        </Button>
        <Button
          disabled={busy || !jsonValid || !dirty}
          onClick={() => void save()}
        >
          {busy ? "Menyimpan…" : "Simpan produk"}
        </Button>
      </footer>
    </section>
  );
}
