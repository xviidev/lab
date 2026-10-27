/** Shared picker UI. SDK/index, result and SVG caches live outside individual picker instances. */
import { useEffect, useId, useRef, useState } from "react";
import { Sparkles, ChevronDown, Loader2, X } from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Field, FieldLabel } from "./ui/field";
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  ResponsiveDialogDescription,
} from "./responsive-dialog";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { Alert, AlertDescription } from "./ui/alert";
import { Empty, EmptyHeader, EmptyTitle } from "./ui/empty";
import { Skeleton } from "./ui/skeleton";
import {
  cachedIconSearch,
  cachedIconSvg,
  evetryIconDataUrl,
  iconIndexReady,
  recolorEmbeddedIcon,
  searchEvetryIcons,
  storedIconIdentity,
  type IconSearchResult,
} from "../lib/evetry-icons";

const readable = (name: string) => {
  const text = (name.split(":").at(-1) ?? name).replace(/[-_]/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
};
export function IconPicker({
  value,
  onChange,
  label = "Pilih ikon",
  fixedColor,
  collection,
  iconOnly = false,
}: {
  value: { name?: string; color?: string; svgData?: string };
  onChange: (value: { name: string; color: string; svgData: string }) => void;
  label?: string;
  iconOnly?: boolean;
  collection?: string;
  fixedColor?: string;
}) {
  const [open, setOpen] = useState(false),
    [query, setQuery] = useState("");
  const [set, setSet] = useState(collection ?? "all");
  const [result, setResult] = useState<IconSearchResult | undefined>(() =>
    cachedIconSearch("", collection),
  );
  const [loading, setLoading] = useState(false),
    [saving, setSaving] = useState(false),
    [previewing, setPreviewing] = useState(false);
  const [error, setError] = useState(""),
    [retry, setRetry] = useState(0);
  const [selected, setSelected] = useState("");
  const [color, setColor] = useState(fixedColor ?? value.color ?? "#57534e");
  const [preview, setPreview] = useState<{ key: string; svg: string }>();
  const heading = useRef<HTMLHeadingElement>(null),
    id = useId();
  const current =
    storedIconIdentity(value.svgData) ?? value.name ?? "lucide:sparkles";
  const previewKey = selected + ":" + color;
  const previewValue = preview?.key === previewKey ? preview.svg : undefined;
  useEffect(() => {
    setSet(collection ?? "all");
  }, [collection]);
  useEffect(() => {
    if (!open) return;
    setSelected(current.includes(":") ? current : "lucide:" + current);
    setColor(fixedColor ?? value.color ?? "#57534e");
    setError("");
  }, [open, current, fixedColor, value.color]);
  useEffect(() => {
    if (!open) return;
    const cached = cachedIconSearch(query, set);
    setError("");
    if (cached) {
      setResult(cached);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    const timer = window.setTimeout(
      () => {
        void searchEvetryIcons(query, set)
          .then((next) => {
            if (!cancelled) setResult(next);
          })
          .catch((cause) => {
            if (!cancelled)
              setError(
                cause instanceof Error
                  ? cause.message
                  : "Ikon belum dapat dimuat.",
              );
          })
          .finally(() => {
            if (!cancelled) setLoading(false);
          });
      },
      iconIndexReady() ? 90 : 0,
    );
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, query, set, retry]);
  useEffect(() => {
    if (!open || !selected) return;
    let cancelled = false;
    const original = selected === current ? value.svgData : undefined;
    const sameColor = color === (value.color ?? "#57534e");
    const cached =
      original && sameColor ? original : cachedIconSvg(selected, color);
    const key = selected + ":" + color;
    setPreview(cached ? { key, svg: cached } : undefined);
    setPreviewing(!cached);
    if (!cached) {
      const request = original
        ? recolorEmbeddedIcon(original, color)
        : evetryIconDataUrl(selected, color);
      void request
        .then((svg) => {
          if (!cancelled) setPreview({ key, svg });
        })
        .catch(() => {})
        .finally(() => {
          if (!cancelled) setPreviewing(false);
        });
    }
    return () => {
      cancelled = true;
    };
  }, [open, selected, color, current, value.svgData, value.color]);
  const warm = () => {
    void searchEvetryIcons(query, set).catch(() => {});
  };
  const commit = async () => {
    setSaving(true);
    setError("");
    try {
      if (collection && !selected.startsWith(collection + ":"))
        throw new Error("Pilih ikon dari koleksi ini.");
      const original = selected === current ? value.svgData : undefined;
      const svgData =
        previewValue ??
        (original
          ? await recolorEmbeddedIcon(original, color)
          : await evetryIconDataUrl(selected, color));
      onChange({ name: selected, color, svgData });
      setOpen(false);
    } catch {
      setError("Ikon gagal disimpan. Coba lagi.");
    } finally {
      setSaving(false);
    }
  };
  const items = result?.items ?? [];
  const selectedSet = selected.split(":")[0];
  const setLabel =
    result?.collections.find((item) => item.id === selectedSet)?.name ??
    selectedSet;
  const previewSrc =
    previewValue ??
    (selected === current
      ? value.svgData
      : items.find((item) => `${item.set}:${item.name}` === selected)?.url);
  const options = [
    { value: "all", label: "Semua koleksi" },
    ...(result?.collections ?? []).map((item) => ({
      value: item.id,
      label: item.name,
    })),
  ];
  return (
    <>
      <Button
        variant="outline"
        size={iconOnly ? "icon" : "default"}
        aria-label={label}
        onPointerEnter={warm}
        onFocus={warm}
        onClick={() => setOpen(true)}
      >
        {value.svgData ? (
          <img src={value.svgData} alt="" className="size-5 shrink-0" />
        ) : (
          <Sparkles data-icon="inline-start" />
        )}
        {!iconOnly && (
          <>
            <span className="truncate">{label}</span>
            <ChevronDown data-icon="inline-end" />
          </>
        )}
      </Button>
      <ResponsiveDialog
        open={open}
        onOpenChange={(next) => {
          if (!saving) setOpen(next);
        }}
      >
        <ResponsiveDialogContent
          initialFocus={heading}
        >
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle ref={heading} tabIndex={-1}>
              Pilih ikon
            </ResponsiveDialogTitle>
            {label !== "Pilih ikon" && (
              <ResponsiveDialogDescription className="truncate">
                {label.replace(/^Ganti ikon /i, "")}
              </ResponsiveDialogDescription>
            )}
          </ResponsiveDialogHeader>
          <div className="flex shrink-0 flex-col gap-3 border-b border-border px-4 pb-3">
            <Field>
              <FieldLabel htmlFor={id + "-search"} className="sr-only">
                Cari ikon
              </FieldLabel>
              <div className="flex gap-2">
                <Input
                  id={id + "-search"}
                  className="min-h-11 text-base"
                  placeholder="Cari nama ikon…"
                  maxLength={100}
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  autoComplete="off"
                />
                {query && (
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Hapus pencarian ikon"
                    onClick={() => setQuery("")}
                  >
                    <X />
                  </Button>
                )}
              </div>
            </Field>
            <div className="flex items-center justify-between gap-3">
              {!collection ? (
                <Select
                  items={options}
                  value={set}
                  onValueChange={(next) => {
                    if (next) setSet(next);
                  }}
                >
                  <SelectTrigger
                    aria-label="Koleksi ikon"
                    className="max-w-[75%] min-h-9"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {options.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              ) : (
                <span className="text-xs text-muted-foreground">
                  {collection}
                </span>
              )}
              <span
                className="flex items-center gap-2 text-xs text-muted-foreground"
                role="status"
              >
                {loading && !iconIndexReady() && (
                  <Loader2 className="size-3 animate-spin" />
                )}
                {items.length ? `${items.length} ikon` : ""}
              </span>
            </div>
          </div>
          <div
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3"
            aria-busy={loading}
          >
            {error && (
              <Alert variant="destructive" className="mb-3">
                <AlertDescription>{error}</AlertDescription>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setRetry((count) => count + 1)}
                >
                  Coba lagi
                </Button>
              </Alert>
            )}
            <div
              className="grid grid-cols-6 gap-1 sm:grid-cols-9"
              aria-label="Pilihan ikon"
            >
              {!result && loading
                ? Array.from({ length: 36 }, (_, index) => (
                    <Skeleton key={index} className="h-13 w-full rounded-lg" />
                  ))
                : items.map((item) => {
                    const identity = `${item.set}:${item.name}`;
                    return (
                      <Button
                        key={identity}
                        variant={selected === identity ? "secondary" : "ghost"}
                        aria-pressed={selected === identity}
                        aria-label={identity}
                        title={`${readable(item.name)} · ${item.set}`}
                        className="h-13 min-w-0 px-1 aria-pressed:ring-1 aria-pressed:ring-ring"
                        disabled={saving}
                        onClick={() => setSelected(identity)}
                      >
                        <img
                          src={item.url}
                          alt=""
                          loading="lazy"
                          crossOrigin="anonymous"
                          referrerPolicy="no-referrer"
                          className="size-6"
                        />
                      </Button>
                    );
                  })}
            </div>
            {!loading && !error && !items.length && (
              <Empty>
                <EmptyHeader>
                  <EmptyTitle>Ikon tidak ditemukan</EmptyTitle>
                </EmptyHeader>
              </Empty>
            )}
          </div>
          <footer className="flex shrink-0 items-center gap-3 border-t border-border bg-background px-4 py-3 pb-[max(.75rem,env(safe-area-inset-bottom))]">
            <div className="grid size-12 shrink-0 place-items-center rounded-xl bg-muted">
              {previewSrc ? (
                <img
                  src={previewSrc}
                  alt="Pratinjau ikon terpilih"
                  className="size-7"
                />
              ) : previewing ? (
                <Loader2 className="size-4 animate-spin text-muted-foreground" />
              ) : (
                <Sparkles className="size-5 text-muted-foreground" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">
                {readable(selected)}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {setLabel}
              </p>
            </div>
            {!fixedColor && (
              <Field className="w-10 shrink-0">
                <FieldLabel htmlFor={id + "-color"} className="sr-only">
                  Warna ikon
                </FieldLabel>
                <Input
                  id={id + "-color"}
                  type="color"
                  className="size-10 p-1"
                  value={color}
                  disabled={saving}
                  onChange={(event) => setColor(event.target.value)}
                />
              </Field>
            )}
            <Button
              disabled={!selected || saving}
              onClick={() => void commit()}
            >
              {saving && (
                <Loader2 data-icon="inline-start" className="animate-spin" />
              )}
              Pakai
            </Button>
          </footer>
        </ResponsiveDialogContent>
      </ResponsiveDialog>
    </>
  );
}
