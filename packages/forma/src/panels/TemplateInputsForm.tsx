import { PanelHeading } from "@evetry/ui/components/workspace-panel";
import * as React from "react";
import {
  CrosshairIcon,
  HighlighterIcon,
  ImageIcon,
  HashIcon,
} from "lucide-react";
import { Button } from "@evetry/ui/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldSet,
  FieldLegend,
} from "@evetry/ui/components/ui/field";
import { Input } from "@evetry/ui/components/ui/input";
import {
  InputGroup,
  InputGroupInput,
  InputGroupTextarea,
  InputGroupAddon,
  InputGroupButton,
  InputGroupText,
} from "@evetry/ui/components/ui/input-group";
import { Tabs, TabsList, TabsTrigger } from "@evetry/ui/components/ui/tabs";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@evetry/ui/components/ui/toggle-group";
import { Slider } from "@evetry/ui/components/ui/slider";
import { IconPicker } from "@evetry/ui/components/icon-picker";
import { TemplateDataInput } from "./TemplateDataInput";
import { createPageDraft, readSource } from "./template-input-values";
import type {
  BannerPage,
  BannerProduct,
  PageDraft as BannerPageDraft,
} from "../studio-types";
import type {
  BannerTemplateDefinition,
  BannerTemplateInput,
} from "../templates/banner-templates";

interface Props {
  page: BannerPage;
  onPageUpdate: (values: BannerPageDraft) => void;
  onOpenAssets: () => void;
  onHighlight: () => void;
  titleRef: React.RefObject<HTMLTextAreaElement | null>;
  template: BannerTemplateDefinition;
}

export function BannerSettingsPanel({
  page,
  onPageUpdate,
  onOpenAssets,
  onHighlight,
  titleRef,
  template,
}: Props) {
  const [view, setView] = React.useState<"data" | "appearance">("data");
  const sections = new Map<
    string,
    { label: string; inputs: BannerTemplateInput[] }
  >();
  const inputs = template.inputs.filter(
    (input) =>
      ["color", "color-presets", "range"].includes(input.type) ===
      (view === "appearance"),
  );
  const dataInputs = inputs.filter(
    (input) =>
      ["product", "collection"].includes(input.type) ||
      input.source === "page.code",
  );
  const productInputs = inputs.filter((input) => input.type === "product-list");
  const otherInputs = inputs.filter(
    (input) => !dataInputs.includes(input) && !productInputs.includes(input),
  );
  if (dataInputs.length)
    sections.set("data", { label: "Data halaman", inputs: dataInputs });
  otherInputs.forEach((input) => {
    const section = sections.get(input.section.id) ?? {
      label: input.section.label,
      inputs: [],
    };
    section.inputs.push(input);
    sections.set(input.section.id, section);
  });

  return (
    <aside
      aria-label="Konten halaman"
      className="flex h-[min(36rem,65dvh)] min-w-0 flex-col overflow-hidden border-r border-border bg-card lg:h-full"
    >
      <div className="shrink-0 border-b border-border p-4 pb-3">
        <div className="flex items-center justify-between gap-3">
          <PanelHeading>Konten</PanelHeading>
          <span className="text-[11px] text-muted-foreground">
            Halaman {page.pageNumber}
          </span>
        </div>
        <p className="mt-1 truncate text-xs text-muted-foreground">
          {template.name}
        </p>
        <Tabs
          value={view}
          onValueChange={(key) => {
            if (key === "data" || key === "appearance") setView(key);
          }}
          className="mt-3 gap-0"
        >
          <TabsList className="w-full">
            <TabsTrigger value="data">Data</TabsTrigger>
            <TabsTrigger value="appearance">Tampilan</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-5 scrollbar-gutter-stable">
        <FieldGroup className="gap-8">
          {[...sections.entries()].map(([sectionId, section]) => (
            <SettingsSection key={sectionId} title={section.label}>
              {section.inputs.map((input) => (
                <ManifestInput
                  input={input}
                  page={page}
                  onPageUpdate={onPageUpdate}
                  onOpenAssets={onOpenAssets}
                  onHighlight={onHighlight}
                  titleRef={titleRef}
                  key={input.id}
                />
              ))}
            </SettingsSection>
          ))}
          {productInputs.map((input) => (
            <ProductListInput
              key={input.id}
              input={input}
              page={page}
              onPageUpdate={onPageUpdate}
            />
          ))}
        </FieldGroup>
      </div>
    </aside>
  );
}

function ManifestInput({
  input,
  page,
  onPageUpdate,
  onOpenAssets,
  onHighlight,
  titleRef,
}: Omit<Props, "template"> & { input: BannerTemplateInput }) {
  const id = React.useId();
  const value = readSource(page, input.source) ?? input.defaultValue;
  const update = (nextValue: unknown) =>
    onPageUpdate(createPageDraft(page, { [input.source]: nextValue }));

  if (input.type === "product" || input.type === "collection")
    return (
      <TemplateDataInput
        input={input}
        page={page}
        onPageUpdate={onPageUpdate}
      />
    );

  if (input.type === "product-list")
    return (
      <ProductListInput input={input} page={page} onPageUpdate={onPageUpdate} />
    );

  if (input.type === "icon") {
    const iconValue = (value as
      { name: string; color?: string; svgData?: string } | undefined) ?? {
      name: "sparkles",
    };
    return (
      <IconPicker label={input.label} value={iconValue} onChange={update} />
    );
  }

  if (input.type === "color-presets")
    return (
      <FieldSet className="min-w-0 gap-3">
        <FieldLegend variant="label">{input.label}</FieldLegend>
        <ToggleGroup
          variant="outline"
          aria-label={input.label}
          className="grid w-full grid-cols-2 gap-2"
          value={(input.options ?? [])
            .filter((option) =>
              Object.entries(option.values).every(
                ([source, optionValue]) =>
                  readSource(page, source) === optionValue,
              ),
            )
            .map((option) => option.id)}
          onValueChange={(values) => {
            const option = input.options?.find(
              (option) => option.id === values[0],
            );
            if (option) onPageUpdate(createPageDraft(page, option.values));
          }}
        >
          {(input.options ?? []).map((option) => {
            const colors = Object.values(option.values);
            return (
              <ToggleGroupItem
                key={option.id}
                value={option.id}
                className="min-h-11 h-auto justify-start gap-2 px-2.5 py-2 text-xs"
              >
                <span aria-hidden="true" className="flex shrink-0 gap-1">
                  {colors.map((color, index) => (
                    <span
                      key={`${option.id}-${index}`}
                      className="size-4 rounded-full border border-border"
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </span>
                {option.label}
              </ToggleGroupItem>
            );
          })}
        </ToggleGroup>
      </FieldSet>
    );

  if (input.type === "image")
    return (
      <Field>
        <FieldLabel htmlFor={id}>{input.label}</FieldLabel>
        <InputGroup className="h-auto py-2">
          <InputGroupAddon>
            {typeof value === "string" && value ? (
              <img
                src={value}
                alt=""
                className="size-10 shrink-0 rounded-md object-cover"
              />
            ) : (
              <span className="grid size-10 shrink-0 place-items-center rounded-md bg-muted">
                <ImageIcon className="size-5" />
              </span>
            )}
          </InputGroupAddon>
          <InputGroupText className="min-w-0 flex-1 px-2">
            {value ? "Foto dipilih" : "Pustaka aset"}
          </InputGroupText>
          <InputGroupAddon align="inline-end">
            <InputGroupButton
              id={id}
              variant="outline"
              size="sm"
              onClick={onOpenAssets}
              aria-label={
                value
                  ? (input.selectedActionLabel ?? input.actionLabel)
                  : input.actionLabel
              }
            >
              {value ? "Ganti" : "Pilih"}
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
      </Field>
    );

  if (input.type === "range") {
    const current = Number(value ?? input.min ?? 0);
    return (
      <Field>
        <div className="flex items-center justify-between gap-3">
          <FieldLabel htmlFor={id}>{input.label}</FieldLabel>
          <output
            htmlFor={id}
            className="text-xs tabular-nums text-muted-foreground"
          >
            {Math.round(current * (input.displayMultiplier ?? 1))}
            {input.unit ?? ""}
          </output>
        </div>
        <Slider
          id={id}
          aria-label={input.label}
          min={input.min}
          max={input.max}
          step={input.step}
          value={current}
          onValueChange={(value) => update(value as number)}
          className="min-h-11 w-full"
        />
        {input.description && (
          <FieldDescription>{input.description}</FieldDescription>
        )}
        {input.reset && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              onPageUpdate(createPageDraft(page, input.reset!.values))
            }
            className="w-full"
          >
            <CrosshairIcon data-icon="inline-start" />
            {input.reset.label}
          </Button>
        )}
      </Field>
    );
  }

  if (input.type === "color")
    return (
      <Field>
        <FieldLabel htmlFor={id}>{input.label}</FieldLabel>
        <Input
          id={id}
          type="color"
          value={String(value ?? "#000000")}
          onChange={(event) => update(event.target.value)}
          className="h-11 w-full cursor-pointer p-1"
        />
      </Field>
    );

  if (input.type === "textarea")
    return (
      <Field>
        <FieldLabel htmlFor={id}>{input.label}</FieldLabel>
        <InputGroup>
          <InputGroupTextarea
            id={id}
            ref={input.actions?.includes("highlight") ? titleRef : undefined}
            value={String(value ?? "")}
            onChange={(event) => update(event.target.value)}
            rows={input.rows ?? 3}
            maxLength={input.maxLength}
            placeholder={input.placeholder}
          />
          {input.actions?.includes("highlight") && (
            <InputGroupAddon align="block-end">
              <InputGroupButton
                type="button"
                variant="ghost"
                size="xs"
                aria-label={input.actionLabels?.highlight ?? input.label}
                onMouseDown={(event) => event.preventDefault()}
                onClick={onHighlight}
              >
                <HighlighterIcon data-icon="inline-start" />
                Sorot teks
              </InputGroupButton>
            </InputGroupAddon>
          )}
        </InputGroup>
        {input.description && (
          <FieldDescription>
            {input.actions?.includes("highlight")
              ? "Pilih teks untuk memberi sorotan."
              : input.description}
          </FieldDescription>
        )}
      </Field>
    );

  return (
    <Field>
      <FieldLabel htmlFor={id}>{input.label}</FieldLabel>
      <InputGroup>
        <InputGroupInput
          id={id}
          value={String(value ?? "")}
          onChange={(event) => update(event.target.value)}
          maxLength={input.maxLength}
          placeholder={input.placeholder}
        />
      </InputGroup>
      {input.description && (
        <FieldDescription>{input.description}</FieldDescription>
      )}
    </Field>
  );
}

function ProductListInput({
  input,
  page,
  onPageUpdate,
}: {
  input: BannerTemplateInput;
  page: BannerPage;
  onPageUpdate: (values: BannerPageDraft) => void;
}) {
  const editorId = React.useId();
  const items =
    (readSource(page, input.source) as BannerProduct[] | undefined) ?? [];
  const maxVisible = input.maxVisible ?? items.length;
  const visibleCount =
    input.reserveOverflowSlot && items.length > maxVisible
      ? maxVisible - 1
      : maxVisible;
  return (
    <>
      <TemplateDataInput
        input={input}
        page={page}
        onPageUpdate={onPageUpdate}
        renderProductEditor={(item) => {
          const variables = { productId: item.id, name: item.name };
          const customIconSource = interpolate(
            input.icon?.source ?? "",
            variables,
          );
          const savedIcon = readSource(page, customIconSource) as
            { name?: string; color?: string; svgData?: string } | undefined;
          const fallbackIcon = input.icon?.fallbackSource
            ? (readSource(item, input.icon.fallbackSource) as
                string | undefined)
            : undefined;
          return (
            <div className="flex items-start gap-2">
              <FieldGroup className="min-w-0 flex-1 gap-4">
                {(input.fields ?? []).map((field) => {
                  const override = interpolate(field.override, variables);
                  const fieldId = `${editorId}-${encodeURIComponent(item.id)}-${field.id}`;
                  return (
                    <Field key={field.id}>
                      <FieldLabel htmlFor={fieldId}>{field.label}</FieldLabel>
                      <InputGroup>
                        <InputGroupInput
                          id={fieldId}
                          value={String(
                            readSource(page, override) ??
                              readSource(item, field.source) ??
                              "",
                          )}
                          maxLength={field.maxLength}
                          placeholder={field.placeholder}
                          onChange={(event) =>
                            onPageUpdate(
                              createPageDraft(page, {
                                [override]: event.target.value,
                              }),
                            )
                          }
                        />
        {input.source === "page.code" && (
          <InputGroupAddon>
            <HashIcon aria-hidden="true" />
          </InputGroupAddon>
        )}

                      </InputGroup>
                    </Field>
                  );
                })}
              </FieldGroup>
              {input.icon && (
                <IconPicker
                  iconOnly
                  label={interpolate(input.icon.label, variables)}
                  value={{
                    ...input.icon.defaultValue,
                    ...savedIcon,
                    svgData: savedIcon?.svgData || fallbackIcon || "",
                  }}
                  onChange={(icon) =>
                    onPageUpdate(
                      createPageDraft(page, { [customIconSource]: icon }),
                    )
                  }
                />
              )}
            </div>
          );
        }}
      />
      {input.overflowDescription && items.length > visibleCount && (
        <FieldDescription>
          {input.overflowDescription.replace(
            "{count}",
            String(items.length - visibleCount),
          )}
        </FieldDescription>
      )}
    </>
  );
}

function interpolate(template: string, values: Record<string, string>) {
  return template.replace(
    /\{([^}]+)\}/g,
    (_, key: string) => values[key] ?? "",
  );
}

function SettingsSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <FieldSet className="gap-0">
      <FieldLegend variant="label">{title}</FieldLegend>
      <FieldGroup className="gap-6">{children}</FieldGroup>
    </FieldSet>
  );
}
