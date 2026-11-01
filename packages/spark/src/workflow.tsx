import { useEffect, useRef, type ReactNode, type CSSProperties } from "react";
import { ArrowLeft, ArrowRight, Check, LoaderCircle } from "lucide-react";
import { Button } from "@evetry/ui/components/ui/button";
import { cn } from "@evetry/ui/lib/utils";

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
  return (
    <div
      ref={root}
      className="workflow-progress"
      tabIndex={-1}
      aria-label={`${name}, langkah ${value + 1} dari ${steps.length}: ${steps[value]?.label}`}
    >
      <div className="workflow-progress-caption">
        <span>
          Langkah {value + 1} dari {steps.length}
        </span>
        {status && (
          <span role="status" className="workflow-save-status" title={status}>
            <Check aria-hidden="true" />
            <span className="sr-only">{status}</span>
          </span>
        )}
      </div>
      <nav aria-label={"Langkah " + name}>
        <ol
          className={cn(
            "workflow-step-list",
            steps.length > 4 && "workflow-step-list-many",
            steps.length > 6 && "workflow-step-list-long",
          )}
          style={
            {
              "--workflow-step-count": steps.length,
            } as CSSProperties
          }
        >
          {steps.map((step, index) => (
            <li
              key={step.label}
              data-state={
                index === value
                  ? "active"
                  : index < value
                    ? "complete"
                    : "upcoming"
              }
            >
              <Button
                variant={index === value ? "default" : "ghost"}
                className="workflow-step-button"
                aria-current={index === value ? "step" : undefined}
                disabled={index > maxStep}
                onClick={() => onChange(index)}
              >
                <span className="workflow-step-dot">
                  {index < value ? (
                    <Check />
                  ) : (
                    String(index + 1).padStart(2, "0")
                  )}
                </span>
                <span>{step.label}</span>
              </Button>
            </li>
          ))}
        </ol>
      </nav>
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
        ) : (
          <span className="workflow-footer-note">{status}</span>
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
