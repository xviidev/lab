import type { ReactNode } from "react";
import {
  createStoryboardDirection,
  createStoryboardProductStyle,
  type StoryboardPrimaryShot,
  type StoryboardDirection,
  type StoryboardProductStyle,
} from "@evetry/core/storyboard";
import type { CuratedProduct } from "@evetry/core/types";
import {
  Collapsible,
  CollapsibleTrigger,
  CollapsibleContent,
} from "@evetry/ui/components/ui/collapsible";
import { FieldGroup } from "@evetry/ui/components/ui/field";
import { SparkChoice, SparkOptions, SparkTextField } from "@evetry/ui/mobile";
import { Camera, Shirt, Focus, Sun, PersonStanding } from "lucide-react";
import {
  COMPOSITION_OPTIONS,
  POSE_OPTIONS,
  LIGHTING_OPTIONS,
} from "../visual-options";
import { ProductPresentationControls } from "../shared/ProductPresentationControls";

export function StoryboardVisualControls({
  shot,
  products,
  onChange,
  lockEnvironment = false,
  hasModel = true,
  productControls = true,
  referenceBackground = false,
  children,
}: {
  shot: StoryboardPrimaryShot;
  products: CuratedProduct[];
  onChange: (change: Partial<StoryboardPrimaryShot>) => void;
  lockEnvironment?: boolean;
  hasModel?: boolean;
  productControls?: boolean;
  referenceBackground?: boolean;
  children?: ReactNode;
}) {
  const direction = shot.direction ?? createStoryboardDirection();
  const changeDirection = (patch: Partial<StoryboardDirection>) =>
    onChange({ direction: { ...direction, ...patch } });
  const changeProduct = (
    productId: string,
    patch: Partial<StoryboardProductStyle>,
  ) => {
    const previous =
      direction.productStyles.find((style) => style.productId === productId) ??
      createStoryboardProductStyle(productId);
    changeDirection({
      productStyles: [
        ...direction.productStyles.filter(
          (style) => style.productId !== productId,
        ),
        { ...previous, ...patch },
      ],
    });
  };
  return (
    <FieldGroup>
      <div className="spark-row-group">
        <SparkChoice
          label="Komposisi"
          value={direction.shotType}
          options={[{ value: "", label: "Otomatis" }, ...COMPOSITION_OPTIONS]}
          icon={<Focus />}
          onChange={(shotType) => changeDirection({ shotType })}
        />
        {(hasModel || Boolean(direction.pose)) && (
          <SparkChoice
            label="Pose model"
            value={direction.pose}
            options={[
              { value: "", label: "Sesuai komposisi" },
              ...POSE_OPTIONS,
            ]}
            icon={<PersonStanding />}
            onChange={(pose) => changeDirection({ pose })}
          />
        )}
        {children}
      </div>
      <SparkOptions
        label="Gaya foto"
        value={direction.style}
        options={[
          { value: "catalogue", label: "Katalog" },
          { value: "editorial", label: "Editorial" },
          { value: "lifestyle", label: "Lifestyle" },
          { value: "macro", label: "Detail bahan" },
        ]}
        onChange={(value) =>
          changeDirection({
            style: value as StoryboardDirection["style"],
          })
        }
      />

      <Collapsible>
        <CollapsibleTrigger>Kamera dan fokus</CollapsibleTrigger>
        <CollapsibleContent>
          <FieldGroup className="pt-3">
            {(hasModel || direction.hideFace) && (
              <SparkOptions
                label="Visibilitas wajah"
                value={direction.hideFace ? "hidden" : "crop"}
                options={[
                  { value: "crop", label: "Sesuai framing" },
                  { value: "hidden", label: "Wajah di luar frame" },
                ]}
                onChange={(value) =>
                  changeDirection({ hideFace: value === "hidden" })
                }
              />
            )}
            <SparkChoice
              label="Sudut kamera"
              value={direction.angle}
              options={[
                { value: "eye_level", label: "Sejajar mata" },
                { value: "low", label: "Sudut rendah" },
                { value: "high", label: "Sudut tinggi" },
                { value: "overhead", label: "Dari atas / flat lay" },
                { value: "detail_level", label: "Sejajar detail produk" },
              ]}
              icon={<Camera />}
              onChange={(value) =>
                changeDirection({
                  angle: value as StoryboardDirection["angle"],
                })
              }
            />
            <SparkOptions
              label="Karakter lensa"
              value={direction.lens}
              options={[
                { value: "35mm", label: "35 mm" },
                { value: "50mm", label: "50 mm" },
                { value: "85mm", label: "85 mm" },
                { value: "100mm_macro", label: "100 mm macro" },
              ]}
              onChange={(value) =>
                changeDirection({ lens: value as StoryboardDirection["lens"] })
              }
            />
            <SparkOptions
              label="Kedalaman fokus"
              value={direction.depth}
              options={[
                { value: "sharp", label: "Seluruh produk tajam" },
                { value: "balanced", label: "Seimbang" },
                { value: "shallow", label: "Latar kabur" },
              ]}
              onChange={(value) =>
                changeDirection({
                  depth: value as StoryboardDirection["depth"],
                })
              }
            />
            {!lockEnvironment && !referenceBackground && (
              <SparkChoice
                label="Cahaya foto utama"
                value={direction.lighting}
                options={[
                  { value: "", label: "Ikuti pengaturan bersama" },
                  ...LIGHTING_OPTIONS,
                ]}
                icon={<Sun />}
                onChange={(lighting) => changeDirection({ lighting })}
              />
            )}
          </FieldGroup>
        </CollapsibleContent>
      </Collapsible>
      {productControls && products.length > 0 && (
        <Collapsible>
          <CollapsibleTrigger>Penataan produk</CollapsibleTrigger>
          <CollapsibleContent>
            <FieldGroup className="pt-3">
              <SparkChoice
                label="Fokus produk utama"
                value={shot.focusProductId ?? ""}
                options={[
                  { value: "", label: "Semua produk seimbang" },
                  ...products.map((product) => ({
                    value: product.id,
                    label: product.name,
                  })),
                ]}
                icon={<Shirt />}
                onChange={(value) =>
                  onChange({ focusProductId: value || null })
                }
              />
              {products.map((product) => {
                const style =
                  direction.productStyles.find(
                    (item) => item.productId === product.id,
                  ) ?? createStoryboardProductStyle(product.id);

                return (
                  <Collapsible
                    key={product.id}
                    defaultOpen={products.length === 1}
                  >
                    <CollapsibleTrigger>{product.name}</CollapsibleTrigger>
                    <CollapsibleContent>
                      <FieldGroup className="pt-3">
                        <ProductPresentationControls
                          detailsCollapsible
                          product={product}
                          value={style}
                          onChange={(change) =>
                            changeProduct(product.id, change)
                          }
                        />
                      </FieldGroup>
                    </CollapsibleContent>
                  </Collapsible>
                );
              })}
            </FieldGroup>
          </CollapsibleContent>
        </Collapsible>
      )}
      <Collapsible defaultOpen={direction.textMode === "english"}>
        <CollapsibleTrigger>Teks pada gambar</CollapsibleTrigger>
        <CollapsibleContent>
          <FieldGroup className="pt-3">
            <SparkOptions
              label="Teks tambahan"
              value={direction.textMode}
              options={[
                { value: "none", label: "Tanpa teks" },
                { value: "english", label: "Teks bahasa Inggris" },
              ]}
              onChange={(value) =>
                changeDirection({
                  textMode: value as StoryboardDirection["textMode"],
                })
              }
            />
            {direction.textMode === "english" && (
              <>
                <SparkTextField
                  label="Teks pada gambar (bahasa Inggris)"
                  placeholder="Everyday comfort"
                  value={direction.textContent}
                  maxLength={180}
                  onChange={(textContent) => changeDirection({ textContent })}
                />
                <SparkChoice
                  label="Posisi teks"
                  value={direction.textPosition}
                  options={[
                    { value: "empty_space", label: "Ruang kosong" },
                    { value: "top_left", label: "Kiri atas" },
                    { value: "top_right", label: "Kanan atas" },
                    { value: "bottom_left", label: "Kiri bawah" },
                    { value: "bottom_right", label: "Kanan bawah" },
                  ]}
                  onChange={(value) =>
                    changeDirection({
                      textPosition:
                        value as StoryboardDirection["textPosition"],
                    })
                  }
                />
                <SparkOptions
                  label="Tipografi"
                  value={direction.typography}
                  options={[
                    { value: "clean_sans", label: "Sans bersih" },
                    { value: "editorial_serif", label: "Serif editorial" },
                    { value: "minimal_bold", label: "Tebal minimal" },
                  ]}
                  onChange={(value) =>
                    changeDirection({
                      typography: value as StoryboardDirection["typography"],
                    })
                  }
                />
              </>
            )}
          </FieldGroup>
        </CollapsibleContent>
      </Collapsible>
      <Collapsible defaultOpen={!shot.visual.trim()}>
        <CollapsibleTrigger>Arahan tambahan</CollapsibleTrigger>
        <CollapsibleContent>
          <FieldGroup className="pt-3">
            <SparkTextField
              label={
                lockEnvironment
                  ? "Perubahan dari foto utama"
                  : "Komposisi foto utama"
              }
              value={shot.visual}
              maxLength={2000}
              multiline
              onChange={(visual) => onChange({ visual })}
            />
            <SparkTextField
              label="Hal yang dihindari"
              value={direction.negative}
              maxLength={1500}
              multiline
              onChange={(negative) => changeDirection({ negative })}
            />
          </FieldGroup>
        </CollapsibleContent>
      </Collapsible>
    </FieldGroup>
  );
}
