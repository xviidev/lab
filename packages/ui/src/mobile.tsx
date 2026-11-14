import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  ClipboardPaste,
  Ellipsis,
  FolderOpen,
  ImagePlus,
  Minus,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import {
  useId,
  useRef,
  useState,
  type ReactNode,
  type CSSProperties,
} from "react";
import { Badge } from "./components/ui/badge";
import { AiTextSuggestion } from "./components/ai-text-suggestion";
import { Button } from "./components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "./components/ui/card";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "./components/ui/empty";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle,
} from "./components/ui/field";
import { Input } from "./components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "./components/ui/input-group";
import { RadioGroup, RadioGroupItem } from "./components/ui/radio-group";
import { Textarea } from "./components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "./components/ui/toggle-group";
import { WorkspaceOverlay } from "./components/workspace-overlay";
import { cn } from "./lib/utils";
import {
  extractImageFilesFromClipboardEvent,
  extractImageFilesFromDataTransfer,
  readImageFilesFromClipboard,
} from "./lib/clipboard";

export interface SparkOption {
  value: string;
  label: string;
  description?: string;
  image?: string;
}
export function SparkPanel({
  title,
  description,
  actions,
  children,
  rows = false,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  rows?: boolean;
}) {
  const id = useId();
  return (
    <Card size="sm" className="spark-panel" role="region" aria-labelledby={id}>
      <CardHeader className="spark-panel-heading">
        <CardTitle>
          <h3 id={id}>{title}</h3>
        </CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
        {actions && <CardAction>{actions}</CardAction>}
      </CardHeader>
      <CardContent>
        <FieldGroup
          className={cn("spark-panel-body", rows && "spark-panel-rows")}
        >
          {children}
        </FieldGroup>
      </CardContent>
    </Card>
  );
}
export function SparkSheet({
  open,
  onOpenChange,
  title,
  description,
  children,
  toolbar,
  mode,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  toolbar?: ReactNode;
  title: string;
  description?: string;
  children: ReactNode;
  mode?: "adaptive" | "drawer";
}) {
  return (
    <WorkspaceOverlay
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      toolbar={toolbar}
      className="spark-sheet"
      mode={mode}
      backToParent
    >
      {children}
    </WorkspaceOverlay>
  );
}

/** Settings rows share one adaptive editor, without changing the page layout. */
export function SparkSettingsSection({
  title,
  summary,
  children,
}: {
  title: string;
  summary: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const preview = summary.length > 100 ? summary.slice(0, 100) + "…" : summary;
  return (
    <>
      <SparkActionRow
        label={title}
        value={preview}
        expanded={open}
        onClick={() => setOpen(true)}
      />
      <SparkSheet open={open} onOpenChange={setOpen} title={title}>
        <FieldGroup>{children}</FieldGroup>
      </SparkSheet>
    </>
  );
}
export function SparkActionRow({
  label,
  value,
  icon,
  onClick,
  disabled,
  description,
  expanded,
}: {
  label: string;
  value?: string;
  icon?: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  expanded?: boolean;
  description?: string;
}) {
  const id = useId();
  return (
    <Button
      variant="ghost"
      className={cn(
        "spark-action-row",
        value ? "spark-row-setting" : "spark-row-action",
      )}
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-describedby={value || description ? id : undefined}
      aria-haspopup={expanded !== undefined ? "dialog" : undefined}
      aria-expanded={expanded}
    >
      {icon && <span className="spark-row-icon">{icon}</span>}
      <span className="spark-row-copy">
        <span className="spark-row-label">{label}</span>
        {(value || description) && (
          <span id={id} className="spark-row-value">
            {value || description}
          </span>
        )}
      </span>
      <ChevronRight data-icon="inline-end" />
    </Button>
  );
}
export function SparkChoice({
  label,
  value,
  options,
  onChange,
  icon,
  description,
}: {
  label: string;
  value: string;
  options: readonly SparkOption[];
  onChange: (value: string) => void;
  icon?: ReactNode;
  description?: string;
}) {
  const [open, setOpen] = useState(false),
    [search, setSearch] = useState("");
  const searchId = useId();
  const current = options.find((option) => option.value === value);
  const filtered = options.filter((option) =>
    option.label
      .toLocaleLowerCase()
      .includes(search.trim().toLocaleLowerCase()),
  );
  return (
    <>
      <SparkActionRow
        label={label}
        value={current?.label ?? value}
        expanded={open}
        icon={icon}
        onClick={() => {
          setSearch("");
          setOpen(true);
        }}
      />
      <SparkSheet
        open={open}
        onOpenChange={setOpen}
        title={label}
        description={description}
        toolbar={
          options.length > 7 ? (
            <Field>
              <FieldLabel className="sr-only" htmlFor={searchId}>
                Cari pilihan
              </FieldLabel>
              <InputGroup>
                <InputGroupInput
                  id={searchId}
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Cari pilihan…"
                  autoComplete="off"
                  enterKeyHint="search"
                  onKeyDown={(event) => {
                    if (
                      event.key === "Enter" &&
                      !event.nativeEvent.isComposing &&
                      filtered.length === 1
                    ) {
                      event.preventDefault();
                      onChange(filtered[0].value);
                      setOpen(false);
                    }
                  }}
                />

                <InputGroupAddon>
                  <Search aria-hidden="true" />
                </InputGroupAddon>
                {search && (
                  <InputGroupAddon align="inline-end">
                    <InputGroupButton
                      size="icon-sm"
                      aria-label="Hapus pencarian"
                      onClick={() => {
                        setSearch("");
                        document.getElementById(searchId)?.focus();
                      }}
                    >
                      <X />
                    </InputGroupButton>
                  </InputGroupAddon>
                )}
              </InputGroup>
            </Field>
          ) : undefined
        }
      >
        <RadioGroup
          aria-label={label}
          value={value}
          onValueChange={(next) => {
            onChange(String(next));
            setOpen(false);
          }}
        >
          {filtered.map((option) => (
            <FieldLabel key={option.value}>
              <Field orientation="horizontal">
                {option.image && (
                  <img
                    src={option.image}
                    alt=""
                    className="h-12 w-10 shrink-0 object-cover"
                  />
                )}
                <FieldContent>
                  <FieldTitle>{option.label}</FieldTitle>
                  {option.description && (
                    <FieldDescription>{option.description}</FieldDescription>
                  )}
                </FieldContent>
                <RadioGroupItem
                  value={option.value}
                  aria-label={option.label}
                  onClick={() => setOpen(false)}
                />
              </Field>
            </FieldLabel>
          ))}
        </RadioGroup>
        {!filtered.length && (
          <Empty role="status">
            <EmptyHeader>
              <EmptyTitle>Tidak ada hasil</EmptyTitle>
            </EmptyHeader>
            <EmptyContent>
              <Button variant="outline" onClick={() => setSearch("")}>
                Tampilkan semua
              </Button>
            </EmptyContent>
          </Empty>
        )}
      </SparkSheet>
    </>
  );
}
export function SparkOptions({
  label,
  value,
  options,
  onChange,
  appearance = "chips",
  multiple = false,
  values,
  onValuesChange,
  photoAspectRatio,
}: {
  label: string;
  value?: string;
  options: readonly SparkOption[];
  onChange?: (value: string) => void;
  appearance?: "chips" | "ratios" | "swatches" | "photos";
  multiple?: boolean;
  values?: string[];
  onValuesChange?: (values: string[]) => void;
  photoAspectRatio?: string;
}) {
  return (
    <FieldSet className="spark-option-field">
      <FieldLegend variant="label">{label}</FieldLegend>
      <ToggleGroup
        variant="outline"
        multiple={multiple}
        aria-label={label}
        value={values ?? (value ? [value] : [])}
        onValueChange={(next) => {
          if (multiple) {
            onValuesChange?.(next);
          } else if (next[0] !== undefined) {
            onChange?.(next[0]);
          }
        }}
        className={cn("spark-options", "spark-options-" + appearance)}
        data-compact-options={options.length <= 4 || undefined}
        style={{ "--spark-option-count": options.length } as CSSProperties}
      >
        {options.map((option) => (
          <ToggleGroupItem
            key={option.value}
            value={option.value}
            className="spark-option"
          >
            {appearance === "ratios" && (
              <span className="spark-ratio-wrap" aria-hidden="true">
                <span
                  className="spark-ratio"
                  style={{
                    aspectRatio: option.value.replace(":", "/"),
                    width:
                      parseFloat(option.value.split(":")[0]) /
                        parseFloat(option.value.split(":")[1]) >
                      1
                        ? 26
                        : 19,
                  }}
                />
              </span>
            )}
            {appearance === "swatches" && (
              <span
                aria-hidden="true"
                className={cn(
                  "spark-swatch",
                  option.value === "transparent" && "spark-swatch-transparent",
                )}
              />
            )}
            {appearance === "photos" && option.image && (
              <span
                className="spark-option-photo"
                style={
                  photoAspectRatio
                    ? { aspectRatio: photoAspectRatio }
                    : undefined
                }
              >
                <img src={option.image} alt="" />
                <span className="spark-photo-selected">
                  <Check />
                </span>
              </span>
            )}
            <span className="spark-option-label">
              {option.label}
              {option.description && <small>{option.description}</small>}
            </span>
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </FieldSet>
  );
}
export function SparkTextField({
  label,
  value,
  onChange,
  placeholder,
  description,
  multiline = false,
  maxLength,
  rows = 3,
  aiKind,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  description?: string;
  multiline?: boolean;
  maxLength?: number;
  rows?: number;
  aiKind?: "description" | "notes";
}) {
  const id = useId();
  return (
    <Field className="spark-text-field">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {multiline ? (
        <Textarea
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          maxLength={maxLength}
          rows={rows}
        />
      ) : (
        <Input
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          maxLength={maxLength}
          enterKeyHint="done"
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.nativeEvent.isComposing) {
              event.preventDefault();
              event.currentTarget.blur();
            }
          }}
        />
      )}
      {description && <FieldDescription>{description}</FieldDescription>}
      {aiKind && <AiTextSuggestion kind={aiKind} text={value} maxLength={maxLength} onApply={onChange} />}
    </Field>
  );
}
export function SparkMediaTray({
  items,
  onPick,
  onUpload,
  onMove,
  onRemove,
  onError,
  busy = false,
  max = 12,
}: {
  items: readonly { id: string; src: string; label: string }[];
  onPick?: () => void;
  onUpload?: () => void;
  onMove: (index: number, direction: -1 | 1) => void;
  onRemove: (id: string) => void;
  onError: (id: string) => void;
  busy?: boolean;
  max?: number;
}) {
  const [adding, setAdding] = useState(false),
    [active, setActive] = useState<string | null>(null);
  const index = items.findIndex((item) => item.id === active),
    item = items[index];
  return (
    <div className="spark-media-tray">
      <div className="spark-section-caption">
        <span>Foto referensi</span>
        <span>
          {items.length} / {max}
        </span>
      </div>
      {items.length ? (
        <div className="spark-media-filmstrip">
          {items.map((image, i) => (
            <div className="spark-media-tile" key={image.id}>
              <Button
                variant="ghost"
                className="spark-media-image"
                aria-label={"Kelola referensi " + (i + 1)}
                onClick={() => setActive(image.id)}
              >
                <img
                  src={image.src}
                  alt={image.label}
                  onError={() => onError(image.id)}
                />
                <Badge variant="secondary">
                  {i === 0 ? "Utama" : String(i + 1).padStart(2, "0")}
                </Badge>
                <Ellipsis className="spark-media-more" />
              </Button>
              <span className="spark-media-label">{image.label}</span>
            </div>
          ))}
          {(onUpload || onPick) && (
            <Button
              variant="outline"
              className="spark-media-add"
              aria-label="Tambah foto referensi"
              disabled={busy || items.length >= max}
              onClick={() => (onUpload ? setAdding(true) : onPick?.())}
            >
              <Plus />
              <span>{onUpload ? "Tambah" : "Ganti produk"}</span>
            </Button>
          )}
        </div>
      ) : (
        <Empty className="spark-media-empty">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ImagePlus />
            </EmptyMedia>
            <EmptyTitle>Belum ada foto</EmptyTitle>
            <EmptyDescription>
              {onUpload
                ? "JPG, PNG, WEBP · Maks. 10 MB per foto"
                : "Pilih produk dari proyek."}
            </EmptyDescription>
          </EmptyHeader>
          {(onUpload || onPick) && (
            <EmptyContent>
              <Button
                onClick={() => (onUpload ? setAdding(true) : onPick?.())}
                disabled={busy}
              >
                {onUpload ? "Tambah foto" : "Pilih produk"}
                <Plus data-icon="inline-end" />
              </Button>
            </EmptyContent>
          )}
        </Empty>
      )}
      {items.length > 1 && (
        <p className="spark-help">Foto pertama menjadi acuan utama.</p>
      )}
      <SparkSheet
        open={adding}
        onOpenChange={setAdding}
        title="Tambahkan referensi"
        description="JPG, PNG, atau WEBP hingga 10 MB per foto."
      >
        <div className="spark-row-group">
          {onPick && (
            <SparkActionRow
              label="Pilih dari Produk"
              icon={<FolderOpen />}
              disabled={busy || items.length >= max}
              onClick={() => {
                setAdding(false);
                onPick?.();
              }}
            />
          )}
          {onUpload && (
            <SparkActionRow
              label="Unggah dari perangkat"
              icon={<ImagePlus />}
              disabled={busy || items.length >= max}
              onClick={() => {
                onUpload();
                setAdding(false);
              }}
            />
          )}
        </div>
      </SparkSheet>
      <SparkSheet
        open={!!item}
        onOpenChange={(open) => {
          if (!open) setActive(null);
        }}
        title={"Foto referensi " + (index + 1)}
        description={item?.label}
      >
        {item && (
          <>
            <img
              className="spark-media-inspector"
              src={item.src}
              alt={item.label}
            />
            <div className="spark-row-group">
              <SparkActionRow
                label="Geser ke kiri"
                icon={<ArrowLeft />}
                disabled={busy || index === 0}
                onClick={() => {
                  onMove(index, -1);
                  setActive(null);
                }}
              />
              <SparkActionRow
                label="Geser ke kanan"
                icon={<ArrowRight />}
                disabled={busy || index === items.length - 1}
                onClick={() => {
                  onMove(index, 1);
                  setActive(null);
                }}
              />
              <SparkActionRow
                label="Hapus referensi"
                icon={<Trash2 />}
                disabled={busy}
                onClick={() => {
                  onRemove(item.id);
                  setActive(null);
                }}
              />
            </div>
          </>
        )}
      </SparkSheet>
    </div>
  );
}

export function SparkCounter({
  label,
  value,
  onChange,
  min = 1,
  max = 60,
  description,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  description?: string;
}) {
  const id = useId();
  const commit = (next: number) => {
    if (Number.isFinite(next) && next >= min && next <= max) onChange(next);
  };
  return (
    <Field className="spark-counter-field">
      <div className="spark-counter-row">
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        <InputGroup className="w-auto">
          <InputGroupInput
            className="w-14 flex-none text-center [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
            id={id}
            type="number"
            inputMode="numeric"
            min={min}
            max={max}
            value={value}
            onChange={(event) => commit(Number(event.target.value))}
          />
          <InputGroupAddon>
            <InputGroupButton
              variant="ghost"
              size="icon-sm"
              aria-label={"Kurangi " + label}
              disabled={value <= min}
              onClick={() => commit(value - 1)}
            >
              <Minus />
            </InputGroupButton>
          </InputGroupAddon>

          <InputGroupAddon align="inline-end">
            <InputGroupButton
              variant="ghost"
              size="icon-sm"
              aria-label={"Tambah " + label}
              disabled={value >= max}
              onClick={() => commit(value + 1)}
            >
              <Plus />
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
      </div>
      {description && <FieldDescription>{description}</FieldDescription>}
    </Field>
  );
}
export function SparkDisclosure({
  label,
  value = "Opsional",
  description,
  icon,
  children,
}: {
  label: string;
  value?: string;
  description?: string;
  icon?: ReactNode;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <SparkActionRow
        label={label}
        value={value}
        icon={icon}
        onClick={() => setOpen(true)}
      />
      <SparkSheet
        open={open}
        onOpenChange={setOpen}
        title={label}
        description={description}
      >
        {children}
      </SparkSheet>
    </>
  );
}
export function SparkUpload({
  label,
  description,
  accept,
  multiple = true,
  busy = false,
  onFiles,
  icon,
  onError,
}: {
  label: string;
  description: string;
  accept: string;
  multiple?: boolean;
  busy?: boolean;
  onFiles: (files: File[]) => void;
  icon?: ReactNode;
  onError?: (message: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [pasteError, setPasteError] = useState("");

  const processFiles = (files: File[]) => {
    if (!files.length) return;
    setPasteError("");
    onFiles(multiple ? files : [files[0]]);
  };

  return (
    <div
      className={cn("spark-upload-field", isDragging && "spark-upload-dragging")}
      data-dragging={isDragging || undefined}
      tabIndex={0}
      role="region"
      aria-label={`${label}. Tekan Ctrl+V untuk menempel gambar.`}
      onDragOver={(event) => {
        if (!busy) {
          event.preventDefault();
          setIsDragging(true);
        }
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(event) => {
        event.preventDefault();
        setIsDragging(false);
        if (busy) return;
        const files = extractImageFilesFromDataTransfer(event.dataTransfer);
        if (files.length) {
          processFiles(files);
        }
      }}
      onPaste={async (event) => {
        if (busy) return;
        const files = await extractImageFilesFromClipboardEvent(event.nativeEvent);
        if (files.length) {
          event.preventDefault();
          event.stopPropagation();
          processFiles(files);
        }
      }}
    >
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <SparkActionRow
            label={label}
            description={busy ? "Menyiapkan aset…" : description}
            icon={icon ?? <ImagePlus />}
            disabled={busy}
            onClick={() => input.current?.click()}
          />
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="mr-1 shrink-0 gap-1.5"
          disabled={busy}
          title="Tempel gambar dari clipboard (Ctrl+V)"
          aria-label={`Tempel gambar untuk ${label}`}
          onClick={async () => {
            try {
              setPasteError("");
              const files = await readImageFilesFromClipboard();
              if (files.length) {
                processFiles(files);
              }
            } catch (cause) {
              const message =
                cause instanceof Error
                  ? cause.message
                  : "Gagal membaca gambar dari clipboard.";
              setPasteError(message);
              onError?.(message);
            }
          }}
        >
          <ClipboardPaste className="size-4" />
          <span className="hidden sm:inline">Tempel</span>
        </Button>
      </div>
      {pasteError && (
        <p role="alert" className="px-2 pb-2 text-xs text-destructive">
          {pasteError}
        </p>
      )}
      <input
        ref={input}
        type="file"
        accept={accept}
        multiple={multiple}
        disabled={busy}
        hidden
        aria-label={label}
        onChange={(event) => {
          const files = Array.from(event.target.files ?? []);
          event.target.value = "";
          if (files.length) processFiles(files);
        }}
      />
    </div>
  );
}
