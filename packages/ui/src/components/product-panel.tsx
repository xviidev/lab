import { ImageIcon } from "lucide-react";
import { useId, type ReactNode } from "react";
import { SearchField } from "./search-field";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Checkbox } from "./ui/checkbox";
import { Empty, EmptyHeader, EmptyTitle } from "./ui/empty";
import { Field, FieldLabel } from "./ui/field";
import { PanelHeading } from "./workspace-panel";

export function ProductPanel({
  count,
  actions,
  filters,
  query,
  onQueryChange,
  searchLabel = "Cari produk",
  children,
  empty = false,
  emptyLabel = "Belum ada produk",
  showHeading = true,
}: {
  count: number;
  actions?: ReactNode;
  filters?: ReactNode;
  query: string;
  onQueryChange: (value: string) => void;
  searchLabel?: string;
  children: ReactNode;
  empty?: boolean;
  emptyLabel?: string;
  showHeading?: boolean;
}) {
  return (
    <section className="flex min-w-0 flex-col gap-4" aria-label="Produk">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {showHeading && <PanelHeading>Produk</PanelHeading>}
          <Badge variant="secondary">
            {showHeading ? count : `${count} produk`}
          </Badge>
        </div>
        <div className="flex flex-wrap gap-2">{actions}</div>
      </div>
      {filters}
      <SearchField
        label={searchLabel}
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
      />
      {children}
      {empty && (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>{query ? "Tidak ditemukan" : emptyLabel}</EmptyTitle>
          </EmptyHeader>
        </Empty>
      )}
    </section>
  );
}

export function ProductRow({
  name,
  image,
  description,
  price,
  children,
  onOpen,
  actionLabel,
  selection,
}: {
  name: string;
  image?: string | null;
  description?: string;
  price?: string;
  children?: ReactNode;
  onOpen?: () => void;
  actionLabel?: string;
  selection?: {
    checked: boolean;
    onCheckedChange: (checked: boolean) => void;
    disabled?: boolean;
  };
}) {
  const id = useId();
  const content = (
    <>
      {image ? (
        <img
          src={image}
          alt=""
          loading="lazy"
          className="size-12 shrink-0 rounded-lg object-contain"
        />
      ) : (
        <span className="grid size-12 shrink-0 place-items-center bg-muted text-muted-foreground">
          <ImageIcon className="size-5" />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 text-sm font-medium leading-snug break-words">
          {name}
        </span>
        {description && (
          <span className="mt-1 block truncate text-xs text-muted-foreground">
            {description}
          </span>
        )}
        {price && (
          <span className="mt-1 block text-sm font-medium tabular-nums">
            {price}
          </span>
        )}
        {children && (
          <span className="mt-2 flex flex-wrap gap-1">{children}</span>
        )}
      </span>
    </>
  );
  if (selection)
    return (
      <FieldLabel htmlFor={id} className="min-w-0">
        <Field
          orientation="horizontal"
          className="min-w-0 gap-3"
          data-disabled={selection.disabled}
        >
          <Checkbox
            id={id}
            checked={selection.checked}
            onCheckedChange={selection.onCheckedChange}
            disabled={selection.disabled}
            aria-label={"Pilih " + name}
          />
          {content}
        </Field>
      </FieldLabel>
    );
  return onOpen ? (
    <Button
      variant="outline"
      className="h-auto w-full min-w-0 justify-start gap-3 p-3 text-left whitespace-normal"
      onClick={onOpen}
      aria-label={actionLabel ?? "Edit " + name}
    >
      {content}
    </Button>
  ) : (
    <div className="flex min-w-0 items-center gap-3 rounded-2xl border border-border bg-background p-3">
      {content}
    </div>
  );
}
