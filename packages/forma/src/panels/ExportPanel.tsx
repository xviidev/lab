import { PanelHeading } from "@evetry/ui/components/workspace-panel";
import * as React from "react";
import {
  DownloadIcon,
  FileTextIcon,
  ImageIcon,
} from "lucide-react";
import { Button } from "@evetry/ui/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@evetry/ui/components/ui/toggle-group";
import { FieldSet, FieldLegend } from "@evetry/ui/components/ui/field";
import { BannerPageThumbnail } from "../canvas/BannerPageThumbnail";
import { useStudio } from "../studio-context";
import {
  downloadPageAsPng,
  downloadAllPagesAsPng,
  downloadPagesAsPdf,
} from "../engine/export-service";
import type { ExportScale } from "../engine/export-service";

export function ExportPanel() {
  const { activePage, pages, selection } = useStudio();
  const [scale, setScale] = React.useState<ExportScale>(2);
  const [isExporting, setIsExporting] = React.useState(false);
  const [progressText, setProgressText] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const documentTitle = selection?.id
    ? `evetry-${selection.type}-${selection.id}`
    : "evetry-lookbook";

  const handleExportCurrent = async () => {
    setIsExporting(true);
    setError(null);
    try {
      await downloadPageAsPng(activePage, scale);
    } catch {
      setError("Gagal mengekspor halaman.");
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportAllPng = async () => {
    if (!pages.length) return;
    setIsExporting(true);
    setError(null);
    try {
      await downloadAllPagesAsPng(pages, scale, (current, total) => {
        setProgressText(`Mengekspor ${current}/${total}…`);
      });
    } catch {
      setError("Gagal mengekspor beberapa halaman.");
    } finally {
      setIsExporting(false);
      setProgressText(null);
    }
  };

  const handleExportPdf = async () => {
    if (!pages.length) return;
    setIsExporting(true);
    setError(null);
    try {
      await downloadPagesAsPdf(
        pages,
        scale,
        documentTitle,
        (current, total) => {
          setProgressText(`Merender PDF ${current}/${total}…`);
        },
      );
    } catch {
      setError("Gagal membuat dokumen PDF.");
    } finally {
      setIsExporting(false);
      setProgressText(null);
    }
  };

  return (
    <aside
      aria-label="Ekspor banner"
      className="flex h-72 min-w-0 flex-col overflow-y-auto border-r border-border bg-card p-4 sm:p-5 lg:h-full"
    >
      <PanelHeading>Ekspor Banner & Katalog</PanelHeading>
      <p className="mt-1 text-xs text-muted-foreground">PNG per halaman atau PDF seluruh dokumen.</p>

      <FieldSet className="mt-5 gap-3">
        <FieldLegend variant="label">Resolusi</FieldLegend>
        <ToggleGroup variant="outline" value={[String(scale)]} onValueChange={values => { if (values[0]) setScale(Number(values[0]) as ExportScale); }} className="grid w-full grid-cols-2">
          <ToggleGroupItem value="1" className="h-auto flex-col items-start gap-1 p-3"><span>1× Standar</span><span className="text-xs text-muted-foreground">1080 × 1350 px</span></ToggleGroupItem>
          <ToggleGroupItem value="2" className="h-auto flex-col items-start gap-1 p-3"><span>2× HD</span><span className="text-xs text-muted-foreground">2160 × 2700 px</span></ToggleGroupItem>
        </ToggleGroup>
      </FieldSet>

      {/* Preview Card */}
      <div className="mt-4 flex items-center gap-3 rounded-xl border border-border bg-muted/40 p-3">
        <div className="grid h-20 w-16 shrink-0 place-items-center overflow-hidden rounded-md border border-border bg-background shadow-xs">
          <BannerPageThumbnail page={activePage} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{activePage.label}</p>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            {activePage.title || "Tanpa judul"}
          </p>
          <p className="mt-1 text-[11px] font-medium text-muted-foreground">
            {scale === 2 ? "2160 × 2700 px (Ultra HD)" : "1080 × 1350 px"} · 4:5
          </p>
        </div>
      </div>

      {/* Export Actions */}
      <div className="mt-5 flex flex-col gap-2">
        <Button
          variant="default"
          className="w-full"
          onClick={() => void handleExportCurrent()}
          disabled={isExporting}
        >
          <ImageIcon data-icon="inline-start" />
          {isExporting
            ? (progressText ?? "Memproses…")
            : "Unduh halaman ini (PNG)"}
        </Button>

        <Button
          variant="outline"
          className="w-full"
          onClick={() => void handleExportAllPng()}
          disabled={!pages.length || isExporting}
        >
          <DownloadIcon data-icon="inline-start" />
          Unduh semua halaman ({pages.length} PNG)
        </Button>

        <Button
          variant="outline"
          className="w-full border-primary/20 hover:border-primary/40"
          onClick={() => void handleExportPdf()}
          disabled={!pages.length || isExporting}
        >
          <FileTextIcon data-icon="inline-start" className="text-primary" />
          Unduh sebagai PDF Lookbook ({pages.length} Hlm)
        </Button>
      </div>

      {error && (
        <p role="alert" className="mt-3 text-center text-xs text-destructive">
          {error}
        </p>
      )}
    </aside>
  );
}
