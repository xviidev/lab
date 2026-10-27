import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { Button } from "@evetry/ui/components/ui/button";
import { cn } from "@evetry/ui/lib/utils";
import { sparkTools } from "../features/spark/tool-catalog";

export function SparkToolList({
  projectId,
  activePath,
  compact = false,
  onOpen,
}: {
  projectId: string;
  activePath?: string;
  compact?: boolean;
  onOpen?: (path: string) => void;
}) {
  return (
    <nav aria-label="Daftar alat Spark" className="flex min-w-0 flex-col gap-2">
      {sparkTools.map(({ id, path, name, detail, icon: Icon }) => (
        <Button
          key={id}
          variant={
            activePath === path ? "secondary" : compact ? "ghost" : "outline"
          }
          nativeButton={Boolean(onOpen)}
          render={
            onOpen ? undefined : (
              <Link to={path} search={{ project: projectId }} />
            )
          }
          onClick={onOpen ? () => onOpen(path) : undefined}
          aria-current={activePath === path ? "page" : undefined}
          className={cn(
            "h-auto w-full min-w-0 justify-start gap-3 text-left whitespace-normal",
            compact ? "px-2 py-3" : "p-4 sm:p-5",
          )}
        >
          <span className="spark-tool-symbol">
            <Icon />
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="font-medium">{name}</span>
            <span className="text-xs leading-relaxed text-muted-foreground">
              {detail}
            </span>
          </span>
          <ChevronRight data-icon="inline-end" />
        </Button>
      ))}
    </nav>
  );
}
