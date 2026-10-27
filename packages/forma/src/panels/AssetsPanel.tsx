import { Empty, EmptyHeader, EmptyDescription } from "@evetry/ui/components/ui/empty";
import { PanelHeading } from "@evetry/ui/components/workspace-panel";
import { ImagePlusIcon, Trash2Icon, UploadIcon } from "lucide-react";
import { Button } from "@evetry/ui/components/ui/button";
import { useStudio } from "../studio-context";

export function AssetsPanel() {
  const {
    activePage,
    onlineAssets,
    localAssets,
    uploadRef,
    setPageDraft,
    setLocalAssets,
    addDesignObject,
  } = useStudio();

  return (
    <aside
      aria-label="Pustaka aset"
      className="flex h-72 min-w-0 flex-col overflow-hidden border-r border-border bg-card lg:h-full"
    >
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border p-4 sm:p-5">
        <div>
          <PanelHeading>Pustaka aset</PanelHeading>
          <p className="mt-1 text-xs text-muted-foreground">
            Aset dari konten terpilih dan simpanan lokal.
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          onClick={() => uploadRef.current?.click()}
          disabled={!activePage}
        >
          <UploadIcon data-icon="inline-start" />
          Unggah
        </Button>
      </div>
      <div className="min-h-0 flex-1 flex flex-col gap-5 overflow-y-auto p-3 [scrollbar-gutter:stable]">
        <section aria-label="Aset lokal">
          <h3 className="mb-2 text-xs font-semibold">Lokal</h3>
          {localAssets.length ? (
            <div className="flex flex-col gap-2">
              {localAssets.map((asset) => (
                <div
                  key={asset.id}
                  className="overflow-hidden rounded-lg border border-border"
                >
                  <div className="flex items-center gap-2 p-2">
                    <img
                      src={asset.image}
                      alt=""
                      className="size-10 shrink-0 rounded-md object-cover"
                    />
                    <span className="min-w-0 flex-1 truncate text-xs">
                      {asset.name}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Hapus aset ${asset.name}`}
                      onClick={() =>
                        setLocalAssets((previous) =>
                          previous.filter((item) => item.id !== asset.id),
                        )
                      }
                    >
                      <Trash2Icon />
                    </Button>
                  </div>
                  <div className="flex gap-1 border-t border-border p-1.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="min-w-0 flex-1 px-1 text-[10px]"
                      onClick={() => setPageDraft({ image: asset.image })}
                      disabled={!activePage}
                    >
                      Pakai sebagai foto
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Tambah ${asset.name} ke kanvas`}
                      onClick={() =>
                        addDesignObject("image", {
                          url: asset.image,
                          name: asset.name,
                        })
                      }
                      disabled={!activePage}
                    >
                      <ImagePlusIcon />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <Empty><EmptyHeader><EmptyDescription>
              Belum ada aset lokal.
            </EmptyDescription></EmptyHeader></Empty>
          )}
        </section>
        <section aria-label="Galeri media online">
          <h3 className="mb-2 text-xs font-semibold">
            Produk/koleksi terpilih
          </h3>
          {onlineAssets.length ? (
            <div className="flex flex-col gap-2">
              {onlineAssets.map((asset) => (
                <div
                  key={asset.id}
                  className="overflow-hidden rounded-lg border border-border"
                >
                  <div className="flex items-center gap-2 p-2">
                    <img
                      src={asset.url}
                      alt=""
                      className="size-10 shrink-0 rounded-md object-cover"
                    />
                    <span className="min-w-0 flex-1 truncate text-xs">
                      {asset.name}
                    </span>
                  </div>
                  <div className="flex gap-1 border-t border-border p-1.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="min-w-0 flex-1 px-1 text-[10px]"
                      onClick={() => setPageDraft({ image: asset.url })}
                      disabled={!activePage}
                    >
                      Pakai sebagai foto
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Tambah ${asset.name} ke kanvas`}
                      onClick={() => addDesignObject("image", asset)}
                      disabled={!activePage}
                    >
                      <ImagePlusIcon />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <Empty><EmptyHeader><EmptyDescription>
              Belum ada foto produk atau koleksi.
            </EmptyDescription></EmptyHeader></Empty>
          )}
        </section>
      </div>
    </aside>
  );
}
