import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ListOrdered,
  LoaderCircle,
  Lock,
} from "lucide-react";
import { Button } from "./ui/button";
import { WorkspaceOverlay } from "./workspace-overlay";
import { cn } from "../lib/utils";

export interface WorkflowStep {
  label: string;
  description?: string;
}
export function WorkflowSteps({
  name,
  steps,
  value,
  onChange,
  maxStep = steps.length - 1,
  status,
}: {
  name: string;
  steps: readonly WorkflowStep[];
  value: number;
  onChange: (value: number) => void;
  maxStep?: number;
  status?: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const previous = useRef(value);
  useEffect(() => {
    if (previous.current !== value) {
      previous.current = value;
      root.current?.focus({ preventScroll: true });
      root.current?.scrollIntoView({
        block: "start",
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
    }
  }, [value]);
  const active = steps[value];
  return (
    <div
      ref={root}
      className="workflow-progress"
      tabIndex={-1}
      aria-label={`${name}, tahap ${value + 1} dari ${steps.length}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">
            Tahap {value + 1} dari {steps.length}
          </p>
          <p className="font-heading text-lg font-medium">{active?.label}</p>
        </div>
        <Button
          variant="outline"
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
          aria-expanded={open}
        >
          <ListOrdered data-icon="inline-start" />
          Pilih tahap
        </Button>
      </div>
      <progress
        className="workflow-stage-progress"
        value={value + 1}
        max={steps.length}
        aria-label="Posisi tahap"
      />
      {status && (
        <span role="status" className="sr-only">
          {status}
        </span>
      )}
      <WorkspaceOverlay
        className="spark-sheet"
        open={open}
        onOpenChange={setOpen}
        title={`Tahap ${name}`}
      >
        <nav aria-label={`Langkah ${name}`}>
          <ol className="flex flex-col gap-1">
            {steps.map((step, index) => (
              <li key={step.label}>
                <Button
                  variant={index === value ? "secondary" : "ghost"}
                  className="h-auto min-h-11 w-full justify-start whitespace-normal text-left"
                  aria-current={index === value ? "step" : undefined}
                  disabled={index > maxStep}
                  onClick={() => {
                    setOpen(false);
                    onChange(index);
                  }}
                >
                  <span className="w-6 shrink-0 tabular-nums text-muted-foreground">
                    {index + 1}
                  </span>
                  <span className="flex-1">{step.label}</span>
                  {index === value && <Check data-icon="inline-end" />}
                  {index > maxStep && <Lock data-icon="inline-end" />}
                </Button>
              </li>
            ))}
          </ol>
        </nav>
      </WorkspaceOverlay>
    </div>
  );
}
export function WorkflowFooter({
  onBack,
  onNext,
  backDisabled = false,
  nextDisabled = false,
  busy = false,
  nextLabel = "Berikutnya",
  status,
  icon,
  children,
}: {
  onBack?: () => void;
  onNext?: () => void;
  backDisabled?: boolean;
  nextDisabled?: boolean;
  busy?: boolean;
  nextLabel?: string;
  status?: ReactNode;
  icon?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <footer className={cn("workflow-footer", busy && "workflow-busy")}>
      <div className="workflow-footer-inner">
        {onBack ? (
          <Button
            variant="outline"
            disabled={backDisabled || busy}
            onClick={onBack}
            aria-label="Langkah sebelumnya"
            className="workflow-back"
          >
            <ArrowLeft data-icon="inline-start" />
            <span className="workflow-button-label">Sebelumnya</span>
          </Button>
        ) : null}
        {status && status !== nextLabel && (
          <span className="workflow-footer-note" role="status">
            {status}
          </span>
        )}
        {onNext && (
          <Button
            disabled={nextDisabled || busy}
            onClick={onNext}
            className="workflow-primary"
            aria-label={busy ? "Menyiapkan…" : nextLabel}
            aria-busy={busy}
          >
            {busy ? (
              <LoaderCircle data-icon="inline-start" className="animate-spin" />
            ) : (
              icon
            )}
            <span className="workflow-primary-label workflow-button-label">
              {busy ? "Menyiapkan…" : nextLabel}
            </span>
            {!busy && !icon && <ArrowRight data-icon="inline-end" />}
          </Button>
        )}
        {children}
      </div>
    </footer>
  );
}
