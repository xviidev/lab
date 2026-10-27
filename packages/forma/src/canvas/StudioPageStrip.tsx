import { Copy, Plus, Trash2, Ellipsis } from "lucide-react";
import { Button } from "@evetry/ui/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
} from "@evetry/ui/components/ui/dropdown-menu";
import { useStudio } from "../studio-context";
import { BannerPageThumbnail } from "./BannerPageThumbnail";
import { cn } from "@evetry/ui/lib/utils";
export function StudioPageStrip() {
  const studio = useStudio();
  return (
    <div className="editor-filmstrip">
      <nav
        aria-label="Halaman dokumen"
        className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto p-1"
      >
        {studio.pages.map((page) => (
          <button
            key={page.id}
            type="button"
            aria-label={"Pilih halaman " + page.pageNumber + ": " + page.label}
            aria-current={studio.activePage.id === page.id ? "page" : undefined}
            onClick={() => studio.setActivePageId(page.id)}
            className={cn(
              "editor-page-thumbnail",
              studio.activePage.id === page.id && "ring-2 ring-ring",
            )}
          >
            <BannerPageThumbnail page={page} />
            <span className="editor-page-number">{page.pageNumber}</span>
          </button>
        ))}
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button variant="outline" size="icon" className="shrink-0" />
            }
            aria-label="Tambah halaman"
          >
            <Plus />
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuGroup>
              {(["blank", "content", "product", "cover"] as const).map(
                (type, index) => (
                  <DropdownMenuItem
                    key={type}
                    onClick={() => studio.addPage({ type })}
                  >
                    {
                      [
                        "Halaman kosong",
                        "Editorial",
                        "Produk",
                        "Sampul koleksi",
                      ][index]
                    }
                  </DropdownMenuItem>
                ),
              )}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </nav>
      <div className="flex shrink-0 flex-col items-center gap-1">
        <DropdownMenu>
          <DropdownMenuTrigger
            render={<Button variant="ghost" size="icon" />}
            aria-label="Opsi halaman"
          >
            <Ellipsis />
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuGroup>
              <DropdownMenuItem onClick={studio.duplicatePage}>
                <Copy />
                Duplikasi halaman
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={studio.pages.length < 2}
                onClick={studio.deletePage}
              >
                <Trash2 />
                Hapus halaman
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
        <span className="text-[10px] text-muted-foreground">
          {studio.activePage.pageNumber} / {studio.pages.length}
        </span>
      </div>
    </div>
  );
}
