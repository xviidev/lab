import { useId } from "react";
import {
  PRODUCT_PHOTO_VIEWS,
  type ProductPresentation,
} from "@evetry/core/product-presentation";
import { Checkbox } from "@evetry/ui/components/ui/checkbox";
import {
  Field,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@evetry/ui/components/ui/field";
import {
  selectedReferencePhotos,
  type SourcePhoto,
} from "./product-reference-photos";

export function ProductPhotoControls({
  photos,
  value,
  onChange,
}: {
  photos: SourcePhoto[];
  value?: ProductPresentation["referencePhotos"];
  onChange: (
    selection: NonNullable<ProductPresentation["referencePhotos"]>,
  ) => void;
}) {
  const id = useId();
  const selected = selectedReferencePhotos(photos, value);
  const selection = selected.map((photo) => ({
    photoId: photo.id,
  }));
  return (
    <FieldSet>
      <FieldLegend>Foto yang ditampilkan</FieldLegend>
      <FieldGroup>
        {photos.map((photo, index) => {
          const current = selection.find((item) => item.photoId === photo.id);
          const fieldId = `${id}-${index}`;
          return (
            <div key={photo.id} className="flex min-w-0 items-start gap-3">
              <img
                src={photo.src}
                alt={photo.label}
                className="size-16 shrink-0 object-contain"
              />
              <FieldGroup className="min-w-0 flex-1 gap-2">
                <Field orientation="horizontal">
                  <Checkbox
                    id={fieldId}
                    checked={!!current}
                    disabled={!!current && selection.length === 1}
                    onCheckedChange={(checked) =>
                      onChange(
                        checked
                          ? [
                              ...selection,
                              {
                                photoId: photo.id,
                              },
                            ]
                          : selection.filter(
                              (item) => item.photoId !== photo.id,
                            ),
                      )
                    }
                  />
                  <FieldLabel htmlFor={fieldId}>
                    {index === 0
                      ? "Foto utama"
                      : photo.label || `Foto ${index + 1}`}
                  </FieldLabel>
                </Field>
                <p className="text-sm text-muted-foreground">
                  {
                    PRODUCT_PHOTO_VIEWS.find(
                      (view) =>
                        view.value ===
                        (photo.view ??
                          selected.find((item) => item.id === photo.id)?.view ??
                          (index === 0 ? "primary" : "reference")),
                    )?.label
                  }
                </p>
              </FieldGroup>
            </div>
          );
        })}
      </FieldGroup>
    </FieldSet>
  );
}
