import { PanelHeading, SelectionCard } from "@evetry/ui/components/workspace-panel";
import * as React from "react";
import { CheckIcon } from "lucide-react";
import { Button } from "@evetry/ui/components/ui/button";
import { Badge } from "@evetry/ui/components/ui/badge";
import { Field, FieldLabel } from "@evetry/ui/components/ui/field";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectGroup, SelectItem } from "@evetry/ui/components/ui/select";
import { PAGE_KINDS, pageKind, templatesForKind, templatePageKind } from "../page-kinds";
import type { BannerPage } from "../studio-types";
import { BannerPageThumbnail } from "../canvas/BannerPageThumbnail";
import {
  BANNER_TEMPLATES,
  getBannerTemplateInputDefaults,
} from "../templates/banner-templates";
import { useStudio } from "../studio-context";

function TemplateOptionButton({
  template,
  activePage,
  selected,
  onApply,
}: {
  template: (typeof BANNER_TEMPLATES)[number];
  activePage: BannerPage;
  selected: boolean;
  onApply: () => void;
}) {
  const previewPage = React.useMemo(() => {
    const inputDefaults = getBannerTemplateInputDefaults(template);
    return {
      ...activePage,
      templateId: template.id,
      type: template.pageLayouts.includes(activePage.type)
        ? activePage.type
        : template.pageLayouts[0],
      templateValues: {
        ...inputDefaults.templateValues,
        ...activePage.templateValues,
      },
    };
  }, [activePage, template]);

  return (
    <SelectionCard selected={selected} onClick={onApply}>
      <span className="grid h-16 w-12 shrink-0 place-items-center overflow-hidden rounded-md border border-border bg-background">
        <BannerPageThumbnail page={previewPage} />
      </span>
      <span className="min-w-0 flex-1">
        <Badge variant="secondary" className="mb-1">
          {PAGE_KINDS.find(item => item.value === templatePageKind(template))?.label}
        </Badge>
        <span className="block truncate text-xs font-semibold">
          {template.name}
        </span>
        <span className="mt-1 block text-[11px] leading-snug text-muted-foreground">
          {template.description}
        </span>
      </span>
      {selected && <CheckIcon className="size-4 shrink-0 text-primary" />}
    </SelectionCard>
  );
}

export function TemplatesPanel() {
  const { activePage, applyTemplate, setSidebarMode } = useStudio();
  const kindId = React.useId();
  const kind = pageKind(activePage);
  const templates = templatesForKind(kind);

  return (
    <aside
      aria-label="Desain halaman"
      className="flex h-72 min-w-0 flex-col overflow-hidden border-r border-border bg-card lg:h-full"
    >
      <div className="shrink-0 border-b border-border p-4 sm:p-5">
        <PanelHeading>Desain</PanelHeading>
        <Field className="mt-3">
          <FieldLabel htmlFor={kindId}>Jenis halaman</FieldLabel>
          <Select items={PAGE_KINDS} value={kind} onValueChange={value => {
            const next = PAGE_KINDS.find(item => item.value === value);
            const template = next && templatesForKind(next.value)[0];
            if (template && value !== kind) {
              applyTemplate(template.id);
              setSidebarMode('templates');
            }
          }}>
            <SelectTrigger id={kindId} className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent><SelectGroup>
              {PAGE_KINDS.map(item => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}
            </SelectGroup></SelectContent>
          </Select>
        </Field>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-3 [scrollbar-gutter:stable]">
        <div className="flex flex-col gap-2">
          {templates.map((template) => (
            <TemplateOptionButton
              key={template.id}
              template={template}
              activePage={activePage}
              selected={activePage.templateId === template.id}
              onApply={() => applyTemplate(template.id)}
            />
          ))}
        </div>
        <Button
          type="button"
          variant="outline"
          className="mt-4 w-full"
          onClick={() => applyTemplate(activePage.templateId, true)}
        >
          Terapkan ke semua halaman sejenis
        </Button>
      </div>
    </aside>
  );
}
