import { useEffect, useRef, useState } from "react";
import { Film, ImageIcon, Music, Plus } from "lucide-react";
import { Button } from "@evetry/ui/components/ui/button";
import { Empty, EmptyHeader, EmptyDescription } from "@evetry/ui/components/ui/empty";
import type { ReelProject } from "@evetry/core/reel-document";
import { loadReelAsset, loadReelCover, watchReelTimelines } from "@evetry/core/reel-storage";

type Asset = ReelProject["assets"][number];

function MediaCover({ projectId, asset }: { projectId: string; asset: Asset }) {
  const container = useRef<HTMLSpanElement>(null);
  const [visible, setVisible] = useState(false);
  const [source, setSource] = useState("");
  useEffect(() => {
    const node = container.current;
    if (!node || asset.kind === "audio") return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        setVisible(true);
        observer.disconnect();
      }
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [asset.kind]);
  useEffect(() => {
    if (!visible || asset.kind === "audio") return;
    let disposed = false;
    let url = "";
    let previous: Blob | undefined;
    const show = (blob?: Blob) => {
      if (disposed || blob === previous) return;
      previous = blob;
      const old = url;
      url = blob ? URL.createObjectURL(blob) : "";
      setSource(url);
      if (old) URL.revokeObjectURL(old);
    };
    let unsubscribe: (() => void) | undefined;
    void loadReelCover(asset.id).then(async (cover) => {
      if (disposed) return;
      if (cover) show(cover);
      else if (asset.kind === "image") show(await loadReelAsset(asset.id) ?? undefined);
      else unsubscribe = watchReelTimelines(projectId, [asset.id], values => show(values.get(asset.id)?.thumbnails[0]?.blob), () => {});
    }).catch(() => {});
    return () => {
      disposed = true;
      unsubscribe?.();
      if (url) URL.revokeObjectURL(url);
    };
  }, [visible, projectId, asset.id, asset.kind]);
  const Icon = asset.kind === "audio" ? Music : asset.kind === "image" ? ImageIcon : Film;
  return <span ref={container} className="relative flex aspect-video w-20 shrink-0 items-center justify-center overflow-hidden rounded-sm bg-muted text-muted-foreground" aria-hidden="true">
    {source ? <img src={source} alt="" className="absolute inset-0 size-full object-cover" /> : <Icon className="size-5" />}
  </span>;
}

export function MediaLibrary({ projectId, assets, disabled, query, onAdd }: {
  projectId: string; assets: Asset[]; disabled: boolean; query: string; onAdd: (asset: Asset) => void;
}) {
  if (!assets.length) return <Empty className="px-0 py-6"><EmptyHeader><EmptyDescription>{query ? "Media tidak ditemukan." : "Belum ada media."}</EmptyDescription></EmptyHeader></Empty>;
  return <ul className="flex min-w-0 flex-col gap-1" aria-label="Daftar media">
    {assets.map(asset => <li key={asset.id} className="min-w-0">
      <Button variant="ghost" disabled={disabled} className="h-auto w-full justify-start gap-3 px-2 py-2 text-left" title={asset.name} aria-label={`Tambahkan ${asset.name}`} onClick={() => onAdd(asset)}>
        <MediaCover projectId={projectId} asset={asset} />
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="truncate text-sm font-medium">{asset.name}</span>
          <span className="flex flex-wrap gap-x-1 text-xs font-normal text-muted-foreground">
            <span>{asset.kind === "audio" ? "Audio" : asset.kind === "image" ? "Gambar" : "Video"}</span>
            {asset.kind !== "image" && <span>· {asset.duration.toFixed(1)} dtk</span>}
            {!!asset.width && !!asset.height && <span>· {asset.width}×{asset.height}</span>}
          </span>
        </span>
        <Plus className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      </Button>
    </li>)}
  </ul>;
}
