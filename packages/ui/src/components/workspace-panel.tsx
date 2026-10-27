import type { ComponentProps, ReactNode } from "react";
import { cva } from "class-variance-authority";
import { Button } from "./ui/button";
import { cn } from "../lib/utils";

/** Shared editor chrome. Never apply these styles to rendered artwork. */
export function PanelHeading({ children, className, ...props }: ComponentProps<"h2">) {
  return <h2 data-slot="panel-heading" className={cn("font-heading text-base font-medium leading-normal", className)} {...props}>{children}</h2>;
}

const choiceVariants = cva(
  "h-auto w-full justify-start whitespace-normal text-left aria-pressed:border-primary aria-pressed:bg-primary/5 aria-pressed:text-foreground",
  { variants: { layout: { row: "gap-3 p-3", tile: "flex-col gap-2 p-3" } }, defaultVariants: { layout: "row" } },
);

export function SelectionCard({ selected, layout = "row", className, ...props }: ComponentProps<typeof Button> & { selected: boolean; layout?: "row" | "tile" }) {
  return <Button variant="outline" aria-pressed={selected} data-slot="selection-card" className={cn(choiceVariants({ layout }), className)} {...props} />;
}

export function PanelSection({ title, children }: { title: string; children: ReactNode }) {
  return <section className="flex min-w-0 flex-col gap-3"><h3 className="font-heading text-sm font-medium">{title}</h3>{children}</section>;
}
