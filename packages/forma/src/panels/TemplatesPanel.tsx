import { PanelHeading, SelectionCard } from "@evetry/ui/components/workspace-panel";
import * as React from "react";
import { CheckIcon } from "lucide-react";
import { Button } from "@evetry/ui/components/ui/button";
import { Badge } from "@evetry/ui/components/ui/badge";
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
          {template.category}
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
  const { activePage, applyTemplate } = useStudio();

  return (
    <aside
      aria-label="Pilih template banner"
      className="flex h-72 min-w-0 flex-col overflow-hidden border-r border-border bg-card lg:h-full"
    >
      <div className="shrink-0 border-b border-border p-4 sm:p-5">
        <PanelHeading>Template</PanelHeading>
        <p className="mt-1 text-xs text-muted-foreground">
          Pilih susunan untuk halaman dokumen ini.
        </p>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-3 [scrollbar-gutter:stable]">
        <div className="flex flex-col gap-2">
          {BANNER_TEMPLATES.map((template) => (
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
