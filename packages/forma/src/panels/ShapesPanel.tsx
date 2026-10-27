import { useId } from "react";
import {
  Field,
  FieldGroup,
  FieldLabel,
  FieldSet,
  FieldLegend,
} from "@evetry/ui/components/ui/field";
import { PanelHeading } from "@evetry/ui/components/workspace-panel";
import { Slider } from "@evetry/ui/components/ui/slider";
import { CircleIcon, SquareIcon } from "lucide-react";
import { Button } from "@evetry/ui/components/ui/button";
import { Input } from "@evetry/ui/components/ui/input";
import { useStudio } from "../studio-context";

export function ShapesPanel() {
  const fieldId = useId();
  const {
    activePage,
    selectedDesignObject,
    addDesignObject,
    updateDesignObject,
  } = useStudio();

  return (
    <aside
      aria-label="Pustaka bentuk"
      className="flex h-72 min-w-0 flex-col overflow-hidden border-r border-border bg-card lg:h-full"
    >
      <div className="shrink-0 border-b border-border p-4 sm:p-5">
        <PanelHeading>Bentuk</PanelHeading>
        <p className="mt-1 text-xs text-muted-foreground">
          Tambahkan bentuk ke halaman.
        </p>
      </div>
      <div className="min-h-0 flex-1 flex flex-col gap-2 overflow-y-auto p-3 [scrollbar-gutter:stable]">
        <Button
          type="button"
          variant="outline"
          className="h-auto w-full justify-start gap-3 px-3 py-3"
          onClick={() => addDesignObject("rect")}
          disabled={!activePage}
        >
          <span className="grid size-9 place-items-center rounded-md bg-muted">
            <SquareIcon className="size-5" />
          </span>
          <span className="text-xs font-medium">Persegi panjang</span>
        </Button>
        <Button
          type="button"
          variant="outline"
          className="h-auto w-full justify-start gap-3 px-3 py-3"
          onClick={() => addDesignObject("ellipse")}
          disabled={!activePage}
        >
          <span className="grid size-9 place-items-center rounded-md bg-muted">
            <CircleIcon className="size-5" />
          </span>
          <span className="text-xs font-medium">Lingkaran</span>
        </Button>
        {selectedDesignObject &&
          ["rect", "ellipse"].includes(selectedDesignObject.type) && (
            <FieldSet className="mt-5">
              <FieldLegend variant="label">Gaya bentuk</FieldLegend>
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor={fieldId + "-1"}>Warna Isi</FieldLabel>
                  <Input
                    id={fieldId + "-1"}
                    type="color"
                    value={selectedDesignObject.fill ?? "#d6d3d1"}
                    onChange={(event) =>
                      updateDesignObject(selectedDesignObject.id, {
                        fill: event.target.value,
                      })
                    }
                    className="h-9 w-16 p-1"
                  />
                </Field>

                <Field>
                  <FieldLabel htmlFor={fieldId + "-opacity"}>
                    Opasitas bentuk
                  </FieldLabel>
                  <div className="flex items-center gap-2">
                    <Slider
                      id={fieldId + "-opacity"}
                      aria-label="Opasitas bentuk"
                      min={0}
                      max={100}
                      value={Math.round(
                        (selectedDesignObject.opacity ?? 1) * 100,
                      )}
                      onValueChange={(value) =>
                        updateDesignObject(selectedDesignObject.id, {
                          opacity: (value as number) / 100,
                        })
                      }
                      className="min-h-11 min-w-24"
                    />
                    <span className="w-8 text-right font-mono text-[11px] text-muted-foreground">
                      {Math.round((selectedDesignObject.opacity ?? 1) * 100)}%
                    </span>
                  </div>
                </Field>

                <Field>
                  <FieldLabel htmlFor={fieldId + "-2"}>Garis Tepi</FieldLabel>
                  <Input
                    id={fieldId + "-2"}
                    type="color"
                    value={selectedDesignObject.stroke ?? "#737373"}
                    onChange={(event) =>
                      updateDesignObject(selectedDesignObject.id, {
                        stroke: event.target.value,
                      })
                    }
                    className="h-9 w-16 p-1"
                  />
                </Field>

                <Field>
                  <FieldLabel htmlFor={fieldId + "-3"}>Tebal Garis</FieldLabel>
                  <Input
                    id={fieldId + "-3"}
                    type="number"
                    min={0}
                    max={40}
                    value={selectedDesignObject.strokeWidth ?? 0}
                    onChange={(event) =>
                      updateDesignObject(selectedDesignObject.id, {
                        strokeWidth: Math.max(0, Number(event.target.value)),
                      })
                    }
                    className="w-20"
                  />
                </Field>

                {selectedDesignObject.type === "rect" && (
                  <Field>
                    <FieldLabel htmlFor={fieldId + "-4"}>
                      Sudut Melengkung
                    </FieldLabel>
                    <Input
                      id={fieldId + "-4"}
                      type="number"
                      min={0}
                      max={100}
                      value={selectedDesignObject.cornerRadius ?? 0}
                      onChange={(event) =>
                        updateDesignObject(selectedDesignObject.id, {
                          cornerRadius: Math.max(0, Number(event.target.value)),
                        })
                      }
                      className="w-20"
                    />
                  </Field>
                )}
              </FieldGroup>
            </FieldSet>
          )}
      </div>
    </aside>
  );
}
