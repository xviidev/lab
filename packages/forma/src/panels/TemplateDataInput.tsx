import * as React from "react";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  PlusIcon,
  XIcon,
  ImageIcon,
  PackageIcon,
  ChevronRightIcon,
} from "lucide-react";
import { Button } from "@evetry/ui/components/ui/button";
import { Field, FieldLabel } from "@evetry/ui/components/ui/field";
import { Checkbox } from "@evetry/ui/components/ui/checkbox";
import { SearchField } from "@evetry/ui/components/search-field";
import { WorkspaceOverlay } from "@evetry/ui/components/workspace-overlay";
import {
  Empty,
  EmptyHeader,
  EmptyTitle,
  EmptyContent,
} from "@evetry/ui/components/ui/empty";
import { useStudio } from "../studio-context";
import type {
  BannerPage,
  BannerProduct,
  PageDraft,
  StudioCollectionInput,
} from "../studio-types";
import type { BannerTemplateInput } from "../templates/banner-templates";
import {
  createPageDraft,
  createLibraryFillDraft,
  readSource,
} from "./template-input-values";

export function TemplateDataInput({
  input,
  page,
  onPageUpdate,
  renderProductEditor,
}: {
  input: BannerTemplateInput;
  page: BannerPage;
  onPageUpdate: (draft: PageDraft) => void;
  renderProductEditor?: (item: BannerProduct, index: number) => React.ReactNode;
}) {
  const fieldId = React.useId();
  const { sourceProducts, sourceCollections, setSidebarMode, shortCodes } =
    useStudio();
  const [query, setQuery] = React.useState("");
  const [pickerOpen, setPickerOpen] = React.useState(false);
  const update = (value: unknown) =>
    onPageUpdate(createPageDraft(page, { [input.source]: value }));
  const value = readSource(page, input.source);

  if (input.type === "product-list") {
    const selected = (value as BannerProduct[] | undefined) ?? [];
    const selectedIds = new Set(selected.map((item) => item.id));
    const candidates = sourceProducts.filter((item) =>
      (item.name + " " + (item.brandName ?? ""))
        .toLowerCase()
        .includes(query.toLowerCase()),
    );
    const move = (index: number, offset: number) => {
      const next = [...selected];
      [next[index], next[index + offset]] = [next[index + offset], next[index]];
      update(next);
    };
    return (
      <section aria-label={input.label} className="flex min-w-0 flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold">
            {input.label}{" "}
            <span className="font-normal text-muted-foreground">
              ({selected.length})
            </span>
          </h3>
        </div>
        {!selected.length && (
          <p className="text-xs text-muted-foreground">
            Belum ada produk di halaman ini.
          </p>
        )}
        {selected.map((item, index) => (
          <article
            key={item.id}
            aria-label={"Produk " + (index + 1)}
            className="flex flex-col gap-3 rounded-lg border border-border p-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-muted-foreground">
                Produk {String(index + 1).padStart(2, "0")}
              </span>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label={"Naikkan " + item.name}
                  disabled={index === 0}
                  onClick={() => move(index, -1)}
                >
                  <ArrowUpIcon />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label={"Turunkan " + item.name}
                  disabled={index === selected.length - 1}
                  onClick={() => move(index, 1)}
                >
                  <ArrowDownIcon />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label={"Hapus " + item.name + " dari halaman"}
                  onClick={() =>
                    update(selected.filter((product) => product.id !== item.id))
                  }
                >
                  <XIcon />
                </Button>
              </div>
            </div>
            <div className="flex min-w-0 flex-1 items-start gap-3">
              <DataThumbnail image={item.image} large />
              <div className="min-w-0 flex-1">
                {renderProductEditor ? (
                  renderProductEditor(item, index)
                ) : (
                  <>
                    <p className="text-xs font-medium leading-snug">
                      {item.name}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {item.brandName}
                    </p>
                  </>
                )}
              </div>
            </div>
          </article>
        ))}
        <Button
          variant="outline"
          size="sm"
          className="w-full"
          onClick={() => {
            setQuery("");
            setPickerOpen(true);
          }}
        >
          <PlusIcon data-icon="inline-start" />
          Tambah produk
        </Button>
        <WorkspaceOverlay
          open={pickerOpen}
          onOpenChange={setPickerOpen}
          title="Pilih produk"
          toolbar={
            <SearchField
              label={"Cari " + input.label}
              placeholder="Cari nama atau brand"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          }
        >
          <div className="flex min-h-0 flex-col gap-3">
            {!query &&
              sourceCollections
                .filter((collection) =>
                  collection.products.some((item) => !selectedIds.has(item.id)),
                )
                .map((collection) => (
                  <Button
                    key={collection.id}
                    aria-label={"Tambahkan semua dari " + collection.title}
                    variant="secondary"
                    size="sm"
                    className="h-auto justify-between whitespace-normal px-3 py-2 text-left"
                    onClick={() =>
                      update([
                        ...new Map(
                          [
                            ...selected,
                            ...collection.products.map(
                              (item) =>
                                sourceProducts.find(
                                  (product) => product.id === item.id,
                                ) ?? item,
                            ),
                          ].map((item) => [item.id, item]),
                        ).values(),
                      ])
                    }
                  >
                    <span className="min-w-0 truncate text-xs">
                      {collection.title}
                    </span>
                    <span className="ml-2 shrink-0 text-xs">Tambah semua</span>
                  </Button>
                ))}
            <div className="flex flex-col gap-1">
              {candidates.map((item) => {
                const checked = selectedIds.has(item.id);
                return (
                  <FieldLabel key={item.id} htmlFor={`${fieldId}-${item.id}`}>
                    <Field orientation="horizontal">
                      <DataThumbnail image={item.image} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">{item.name}</span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {item.brandName}
                        </span>
                      </span>
                      <Checkbox
                        id={`${fieldId}-${item.id}`}
                        checked={checked}
                        aria-label={
                          (checked ? "Lepas " : "Tambahkan ") + item.name
                        }
                        onCheckedChange={(next) =>
                          update(
                            next
                              ? [...selected, item]
                              : selected.filter(
                                  (product) => product.id !== item.id,
                                ),
                          )
                        }
                      />
                    </Field>
                  </FieldLabel>
                );
              })}
            </div>
            {!candidates.length && (
              <Empty>
                <EmptyHeader>
                  <EmptyTitle>
                    {query
                      ? "Produk tidak ditemukan."
                      : "Belum ada produk."}
                  </EmptyTitle>
                </EmptyHeader>
              </Empty>
            )}
            {!sourceProducts.length && (
              <Button
                variant="outline"
                onClick={() => {
                  setPickerOpen(false);
                  setSidebarMode("content");
                }}
              >
                Tambah sumber
              </Button>
            )}
          </div>
          <p role="status" className="text-sm text-muted-foreground">
            {selected.length} produk dipilih
          </p>
        </WorkspaceOverlay>
      </section>
    );
  }

  const isCollection = input.type === "collection";
  const candidates: Array<{
    id: string;
    label: string;
    image?: string | null;
    value: BannerProduct | StudioCollectionInput;
  }> = isCollection
    ? sourceCollections.map((item) => ({
        id: item.id,
        label: item.title,
        image: item.featuredImage,
        value: item,
      }))
    : sourceProducts.map((item) => ({
        id: item.id,
        label: item.name,
        image: item.image,
        value: item,
      }));
  const filtered = candidates.filter((item) =>
    item.label.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()),
  );
  const searchLabel = isCollection ? "Cari koleksi" : "Cari produk";
  return (
    <>
      <Button
        variant="outline"
        className="h-auto w-full justify-start gap-3 px-3 py-3"
        onClick={() => {
          setQuery("");
          setPickerOpen(true);
        }}
      >
        <PackageIcon data-icon="inline-start" />
        <span className="flex-1 text-left">Isi dari produk & koleksi</span>
        <ChevronRightIcon data-icon="inline-end" />
      </Button>
      <WorkspaceOverlay
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        title="Isi dari produk & koleksi"
        description={
          isCollection
            ? "Pilih koleksi untuk mengisi judul, foto, dan kode."
            : page.templateId === 'product-cover' ? "Pilih produk untuk mengisi foto dan kode." : "Pilih produk untuk mengisi judul, foto, dan kode."
        }
        toolbar={
          candidates.length > 0 && (
            <SearchField label={searchLabel} value={query} onChange={event => setQuery(event.target.value)} />
          )
        }
      >
        <div className="flex flex-col gap-2">
          {filtered.map((item) => (
            <Button
              key={item.id}
              variant="outline"
              className="h-auto w-full justify-start gap-3 p-3 text-left whitespace-normal"
              aria-label={
                (isCollection ? "Isi dari koleksi " : "Isi dari produk ") +
                item.label
              }
              onClick={() => {
                const shortCode = shortCodes.find(
                  (code) =>
                    code.targetType ===
                      (isCollection ? "collection" : "product") &&
                    code.target === item.id,
                );
                onPageUpdate(
                  createLibraryFillDraft(
                    page,
                    input.source,
                    item.value,
                    shortCode?.code,
                  ),
                );
                setPickerOpen(false);
              }}
            >
              <DataThumbnail image={item.image} />
              <span className="min-w-0 flex-1 text-sm">{item.label}</span>
              <ChevronRightIcon data-icon="inline-end" />
            </Button>
          ))}
        </div>
        {!filtered.length && (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>
                {query ? "Tidak ditemukan" : "Belum ada produk"}
              </EmptyTitle>
            </EmptyHeader>
            {!candidates.length && (
              <EmptyContent>
                <Button
                  variant="outline"
                  onClick={() => {
                    setPickerOpen(false);
                    setSidebarMode("content");
                  }}
                >
                  Buka produk
                </Button>
              </EmptyContent>
            )}
          </Empty>
        )}
      </WorkspaceOverlay>
    </>
  );
}

function DataThumbnail({
  image,
  large = false,
}: {
  image?: string | null;
  large?: boolean;
}) {
  return image ? (
    <img
      src={image}
      alt=""
      className={
        large
          ? "h-12 w-10 shrink-0 rounded-md object-cover"
          : "size-9 shrink-0 rounded-md object-cover"
      }
    />
  ) : (
    <span
      className={
        large
          ? "grid h-12 w-10 shrink-0 place-items-center rounded-md bg-muted text-muted-foreground"
          : "grid size-9 shrink-0 place-items-center rounded-md bg-muted text-muted-foreground"
      }
    >
      <ImageIcon className="size-4" />
    </span>
  );
}
