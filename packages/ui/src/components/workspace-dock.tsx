import type { ComponentType } from "react";
import { Button } from "./ui/button";
import { cn } from "../lib/utils";

export function WorkspaceDock({
  label,
  items,
  value,
  onValueChange,
  className,
}: {
  label: string;
  items: Array<{
    id: string;
    label: string;
    icon: ComponentType<{ className?: string }>;
  }>;
  value: string;
  onValueChange: (value: string) => void;
  className?: string;
}) {
  return (
    <nav
      aria-label={label}
      className={cn(
        "workspace-dock order-last flex shrink-0 items-stretch justify-start gap-1 overflow-x-auto border-b border-border bg-card px-2 py-1.5 lg:order-first lg:w-[4.25rem] lg:flex-col lg:overflow-visible lg:border-r lg:border-b-0 lg:px-1.5 lg:py-3",
        className,
      )}
    >
      {items.map((item) => (
        <Button
          key={item.id}
          variant={value === item.id ? "default" : "ghost"}
          aria-current={value === item.id ? "page" : undefined}
          onClick={() => onValueChange(item.id)}
          className="flex min-w-11 flex-1 flex-col items-center justify-center gap-1 px-2 py-2 text-[10px] font-medium lg:min-w-0 lg:flex-none"
        >
          <item.icon />
          <span>{item.label}</span>
        </Button>
      ))}
    </nav>
  );
}
