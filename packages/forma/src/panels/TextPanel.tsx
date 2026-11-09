import { useId } from "react";
import { AiTextSuggestion } from "@evetry/ui/components/ai-text-suggestion";
import {
  Field,
  FieldGroup,
  FieldLabel,
  FieldSet,
  FieldLegend,
} from "@evetry/ui/components/ui/field";
import { Toggle } from "@evetry/ui/components/ui/toggle";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@evetry/ui/components/ui/toggle-group";
import { Separator } from "@evetry/ui/components/ui/separator";
import { PanelHeading } from "@evetry/ui/components/workspace-panel";
import { Slider } from "@evetry/ui/components/ui/slider";
import {
  AlignCenterIcon,
  AlignLeftIcon,
  AlignRightIcon,
  BoldIcon,
} from "lucide-react";
import { Button } from "@evetry/ui/components/ui/button";
import { Input } from "@evetry/ui/components/ui/input";
import { ColorPicker } from "@evetry/ui/components/color-picker";
import { useStudio } from "../studio-context";

export function TextPanel() {
  const fieldId = useId();
  const {
    activePage,
    selectedDesignObject,
    addDesignObject,
    updateDesignObject,
  } = useStudio();

  return (
    <aside
      aria-label="Alat teks"
      className="flex h-72 min-w-0 flex-col overflow-hidden border-r border-border bg-card lg:h-full"
    >
      <div className="shrink-0 border-b border-border p-4 sm:p-5">
        <PanelHeading>Teks</PanelHeading>
        <p className="mt-1 text-xs text-muted-foreground">
          Tambahkan teks, lalu edit isi dan tampilannya.
        </p>
      </div>
      <div className="min-h-0 flex-1 flex flex-col gap-2 overflow-y-auto p-3 [scrollbar-gutter:stable]">
        <Button
          type="button"
          variant="outline"
          className="h-auto w-full justify-start px-3 py-3 text-left"
          onClick={() =>
            addDesignObject("text", undefined, {
              name: "Judul",
              text: "Tambahkan judul",
              fontSize: 76,
              width: 760,
              height: 110,
            })
          }
          disabled={!activePage}
        >
          <span className="text-xl font-bold">Judul</span>
        </Button>
        <Button
          type="button"
          variant="outline"
          className="h-auto w-full justify-start px-3 py-3 text-left"
          onClick={() =>
            addDesignObject("text", undefined, {
              name: "Subjudul",
              text: "Tambahkan subjudul",
              fontSize: 48,
              width: 700,
              height: 80,
            })
          }
          disabled={!activePage}
        >
          <span className="text-base font-semibold">Subjudul</span>
        </Button>
        <Button
          type="button"
          variant="outline"
          className="h-auto w-full justify-start px-3 py-3 text-left"
          onClick={() =>
            addDesignObject("text", undefined, {
              name: "Teks isi",
              text: "Tambahkan sedikit teks isi",
              fontSize: 32,
              width: 640,
              height: 100,
            })
          }
          disabled={!activePage}
        >
          <span className="text-xs">Teks isi</span>
        </Button>
        {selectedDesignObject?.type === "text" && (
          <FieldSet className="mt-5">
            <FieldLegend variant="label">Edit teks</FieldLegend>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor={fieldId + "-text"}>Isi teks</FieldLabel>
                <Input
                  id={fieldId + "-text"}
                  value={selectedDesignObject.text ?? ""}
                  onChange={(event) =>
                    updateDesignObject(selectedDesignObject.id, {
                      text: event.target.value,
                    })
                  }
                />
                <AiTextSuggestion
                  key={selectedDesignObject.id}
                  kind="artwork"
                  text={selectedDesignObject.text ?? ""}
                  onApply={(text) => updateDesignObject(selectedDesignObject.id, { text })}
                />
              </Field>
              <FieldSet>
                <FieldLegend variant="label">Format</FieldLegend>
                <div className="flex items-center gap-3">
                  <Toggle
                    variant="outline"
                    aria-label="Tebal"
                    pressed={selectedDesignObject.fontWeight === "bold"}
                    onPressedChange={(pressed) =>
                      updateDesignObject(selectedDesignObject.id, {
                        fontWeight: pressed ? "bold" : "normal",
                      })
                    }
                  >
                    <BoldIcon />
                  </Toggle>
                  <Separator orientation="vertical" className="h-6" />
                  <ToggleGroup
                    variant="outline"
                    aria-label="Perataan teks"
                    value={[selectedDesignObject.textAlign ?? "left"]}
                    onValueChange={(values) => {
                      const value = values[0];
                      if (
                        value === "left" ||
                        value === "center" ||
                        value === "right"
                      )
                        updateDesignObject(selectedDesignObject.id, {
                          textAlign: value,
                        });
                    }}
                  >
                    <ToggleGroupItem value="left" aria-label="Rata kiri">
                      <AlignLeftIcon />
                    </ToggleGroupItem>
                    <ToggleGroupItem value="center" aria-label="Rata tengah">
                      <AlignCenterIcon />
                    </ToggleGroupItem>
                    <ToggleGroupItem value="right" aria-label="Rata kanan">
                      <AlignRightIcon />
                    </ToggleGroupItem>
                  </ToggleGroup>
                </div>
              </FieldSet>
              <Field>
                <FieldLabel htmlFor={fieldId + "-size"}>Ukuran</FieldLabel>
                <Input
                  id={fieldId + "-size"}
                  type="number"
                  min={12}
                  max={240}
                  value={selectedDesignObject.fontSize ?? 64}
                  onChange={(event) =>
                    updateDesignObject(selectedDesignObject.id, {
                      fontSize: Number(event.target.value),
                    })
                  }
                />
              </Field>
              <Field>
                <FieldLabel htmlFor={fieldId + "-color"}>Warna</FieldLabel>
                <ColorPicker
                  id={fieldId + "-color"}
                  label="Warna teks"
                  value={selectedDesignObject.fill ?? "#171717"}
                  onChange={(color) =>
                    updateDesignObject(selectedDesignObject.id, {
                      fill: color,
                    })
                  }
                />
              </Field>
              <Field>
                <div className="flex items-center justify-between gap-3">
                  <FieldLabel htmlFor={fieldId + "-opacity"}>
                    Opasitas teks
                  </FieldLabel>
                  <output htmlFor={fieldId + "-opacity"}>
                    {Math.round((selectedDesignObject.opacity ?? 1) * 100)}%
                  </output>
                </div>
                <Slider
                  id={fieldId + "-opacity"}
                  aria-label="Opasitas teks"
                  min={0}
                  max={100}
                  value={Math.round((selectedDesignObject.opacity ?? 1) * 100)}
                  onValueChange={(value) =>
                    updateDesignObject(selectedDesignObject.id, {
                      opacity: (value as number) / 100,
                    })
                  }
                />
              </Field>
            </FieldGroup>
          </FieldSet>
        )}
      </div>
    </aside>
  );
}
