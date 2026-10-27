import { useRef } from "react";
import { useMediaQuery } from "@evetry/ui/hooks/use-media-query";
import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { Button } from "@evetry/ui/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@evetry/ui/components/ui/field";
import { Alert, AlertDescription } from "@evetry/ui/components/ui/alert";
import {
  Empty,
  EmptyHeader,
  EmptyTitle,
  EmptyDescription,
} from "@evetry/ui/components/ui/empty";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
  DrawerClose,
  DrawerFooter,
} from "@evetry/ui/components/ui/drawer";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectGroup,
  SelectItem,
} from "@evetry/ui/components/ui/select";
import { useStudio } from "../studio-context";
import { BANNER_TEMPLATES } from "../templates/banner-templates";
import { planFromSources, librarySources } from "../document-plan";

export function DocumentComposer() {
  const studio = useStudio();
  const isMobile = useMediaQuery("(max-width: 767px)");
  const titleRef = useRef<HTMLHeadingElement>(null);
  const { data, composition: plan, setComposition: setPlan } = studio;
  const move = (index: number, direction: -1 | 1) => {
    const entries = [...plan.entries],
      target = index + direction;
    if (target < 0 || target >= entries.length) return;
    [entries[index], entries[target]] = [entries[target], entries[index]];
    setPlan({ ...plan, entries });
  };
  const issue =
    studio.sourceGenerationError ||
    (plan.entries.length > 100
      ? "Susunan melebihi 100 halaman. Hapus halaman yang tidak diperlukan."
      : "");
  return (
    <Drawer open={studio.composerOpen} onOpenChange={studio.setComposerOpen} swipeDirection={isMobile ? "down" : "right"} showSwipeHandle={isMobile}>
      <DrawerContent
        initialFocus={titleRef}
        className="workspace-overlay"
      >
        <DrawerHeader>
          <DrawerTitle ref={titleRef} tabIndex={-1}>
            Susun dokumen
          </DrawerTitle>
          <DrawerDescription>
            Produk dan koleksi sudah tersedia. Atur halaman sebelum membuat desain.
          </DrawerDescription>
        </DrawerHeader>
        {studio.composerOpen && data && (
          <>
            <div className="min-h-0 flex-1 overflow-y-auto p-4">
              {issue && (
                <Alert variant="destructive" className="mb-4">
                  <AlertDescription>{issue}</AlertDescription>
                </Alert>
              )}
              {!data.products.length && !data.collections.length ? (
                <Empty>
                  <EmptyHeader>
                    <EmptyTitle>Belum ada produk</EmptyTitle>
                    <EmptyDescription>
                      Tambahkan produk atau koleksi untuk menyusun dokumen.
                    </EmptyDescription>
                  </EmptyHeader>
                  <Button
                    variant="outline"
                    onClick={() => {
                      studio.setComposerOpen(false);
                      studio.setSidebarMode("content");
                    }}
                  >
                    Buka produk
                  </Button>
                </Empty>
              ) : (
                <>
                  <FieldGroup>
                    {(["cover", "product"] as const).map((role) => {
                      const templates = BANNER_TEMPLATES.filter(
                        (t) => t.role === role,
                      ).map((t) => ({ value: t.id, label: t.name }));
                      return (
                        <Field key={role}>
                          <FieldLabel htmlFor={`forma-plan-${role}`}>
                            {role === "cover"
                              ? "Template sampul"
                              : "Template produk"}
                          </FieldLabel>
                          <Select
                            items={templates}
                            value={
                              role === "cover"
                                ? plan.coverTemplateId
                                : plan.productTemplateId
                            }
                            onValueChange={(value) => {
                              if (value)
                                setPlan({
                                  ...plan,
                                  [role === "cover"
                                    ? "coverTemplateId"
                                    : "productTemplateId"]: value,
                                });
                            }}
                          >
                            <SelectTrigger
                              id={`forma-plan-${role}`}
                              className="w-full min-h-11"
                            >
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectGroup>
                                {templates.map((t) => (
                                  <SelectItem key={t.value} value={t.value}>
                                    {t.label}
                                  </SelectItem>
                                ))}
                              </SelectGroup>
                            </SelectContent>
                          </Select>
                        </Field>
                      );
                    })}
                  </FieldGroup>
                  <div className="mt-6 flex items-center justify-between gap-3">
                    <h3 className="text-sm font-semibold">Urutan halaman</h3>
                    <span
                      role="status"
                      className="text-xs text-muted-foreground"
                    >
                      {plan.entries.length} halaman
                    </span>
                  </div>
                  {plan.entries.length <
                    data.products.length + data.collections.length && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="mt-2"
                      onClick={() => {
                        const full = planFromSources(
                          data,
                          librarySources(data),
                          plan,
                        );
                        const keys = new Set(
                          plan.entries.map(
                            (entry) => entry.type + ":" + entry.id,
                          ),
                        );
                        setPlan({
                          ...full,
                          libraryMode: "all",
                          entries: [
                            ...plan.entries,
                            ...full.entries.filter(
                              (entry) => !keys.has(entry.type + ":" + entry.id),
                            ),
                          ],
                        });
                      }}
                    >
                      Pulihkan halaman yang dikeluarkan
                    </Button>
                  )}
                  <ol
                    className="mt-3 flex flex-col gap-2"
                    aria-label="Urutan halaman dokumen"
                  >
                    {plan.entries.map((entry, index) => {
                      const product =
                        entry.type === "product"
                          ? data.products.find((p) => p.id === entry.id)
                          : undefined;
                      const collection =
                        entry.type === "cover"
                          ? data.collections.find((c) => c.id === entry.id)
                          : undefined;
                      const name =
                          product?.name ??
                          collection?.title ??
                          "Sumber tidak tersedia",
                        image = product?.image ?? collection?.image;
                      return (
                        <li
                          key={entry.type + entry.id}
                          className="flex items-center gap-2 rounded-lg border border-border p-2"
                        >
                          <span className="w-5 shrink-0 text-center text-xs text-muted-foreground">
                            {index + 1}
                          </span>
                          {image && (
                            <img
                              src={image}
                              alt=""
                              className="size-10 shrink-0 rounded-md object-cover"
                            />
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium">
                              {name}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {entry.type === "cover"
                                ? "Sampul koleksi"
                                : "Produk"}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="min-h-11 min-w-11"
                              disabled={!index}
                              aria-label={`Naikkan ${name}`}
                              onClick={() => move(index, -1)}
                            >
                              <ArrowUp />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="min-h-11 min-w-11"
                              disabled={index === plan.entries.length - 1}
                              aria-label={`Turunkan ${name}`}
                              onClick={() => move(index, 1)}
                            >
                              <ArrowDown />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="min-h-11 min-w-11"
                              aria-label={`Hapus halaman ${name}`}
                              onClick={() =>
                                setPlan({
                                  ...plan,
                                  entries: plan.entries.filter(
                                    (_, i) => i !== index,
                                  ),
                                })
                              }
                            >
                              <Trash2 />
                            </Button>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                  {!plan.entries.length && (
                    <p className="py-4 text-sm text-muted-foreground">
                      Semua halaman dikeluarkan dari susunan.
                    </p>
                  )}
                  <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
                    Halaman baru ditambahkan ke dokumen. Desain yang sudah
                    diedit tetap dipertahankan.
                  </p>
                </>
              )}
            </div>
            <DrawerFooter>
              <span className="text-xs text-muted-foreground">
                {plan.entries.length} halaman baru
              </span>
              <Button
                disabled={!plan.entries.length || plan.entries.length > 100}
                onClick={studio.applyComposition}
              >
                Buat & buka editor
              </Button>
              <DrawerClose render={<Button variant="outline" aria-label="Tutup susun dokumen" />}>Batal</DrawerClose>
            </DrawerFooter>
          </>
        )}
      </DrawerContent>
    </Drawer>
  );
}
