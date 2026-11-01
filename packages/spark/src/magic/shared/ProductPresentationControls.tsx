import {
  productDirectionType,
  normalizeProductPresentation,
  presentationCapabilities,
  presentationOptions,
  usageOptions,
  detailOptions,
  PRODUCT_DISPLAY_FIELDS,
  productLayoutOptions,
  type ProductPresentation,
  type PresentationProduct,
} from "@evetry/core/product-presentation";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@evetry/ui/components/ui/collapsible";
import { FieldGroup } from "@evetry/ui/components/ui/field";
import { ProductPhotoControls } from "./ProductPhotoControls";
import type { SourcePhoto } from "./product-reference-photos";
import {
  SparkChoice,
  SparkCounter,
  SparkOptions,
  SparkTextField,
} from "@evetry/ui/mobile";

export function ProductPresentationControls({
  product,
  value: savedValue,
  onChange: commit,
  standalone = false,
  detailsCollapsible = false,
  referencePhotos,
}: {
  product: PresentationProduct;
  value: ProductPresentation;
  onChange: (patch: Partial<ProductPresentation>) => void;
  standalone?: boolean;
  detailsCollapsible?: boolean;
  referencePhotos?: SourcePhoto[];
}) {
  const mode = standalone ? "standalone" : "scene";
  const value = normalizeProductPresentation(savedValue, product, mode);
  const type = productDirectionType(product, value.productType);
  const capabilities = presentationCapabilities(type, value.presentation, mode);
  const onChange = (patch: Partial<ProductPresentation>) =>
    commit(normalizeProductPresentation({ ...value, ...patch }, product, mode));
  const details = (
    <>
      <SparkChoice
        label="Sudut tampilan produk"
        value={value.orientation}
        options={[
          { value: "as_reference", label: "Sesuai referensi" },
          { value: "front", label: "Depan" },
          { value: "three_quarter", label: "Sudut 3/4" },
          { value: "side", label: "Samping" },
          { value: "back", label: "Belakang" },
          { value: "top", label: "Atas" },
          { value: "bottom", label: "Bawah" },
        ]}
        onChange={(next) =>
          onChange({
            orientation: next as ProductPresentation["orientation"],
          })
        }
      />
      <SparkCounter
        label="Jumlah unit produk"
        value={value.quantity}
        min={1}
        max={6}
        onChange={(quantity) => onChange({ quantity: Math.round(quantity) })}
      />
      {capabilities.grouping && value.quantity > 1 && (
        <>
          <SparkChoice
            label="Susunan beberapa unit"
            value={value.layout}
            options={productLayoutOptions(type)}
            onChange={(next) =>
              onChange({ layout: next as ProductPresentation["layout"] })
            }
          />
          <SparkOptions
            label="Jarak antarproduk"
            value={value.spacing}
            options={[
              { value: "balanced", label: "Seimbang" },
              { value: "close", label: "Rapat" },
              { value: "separated", label: "Terpisah jelas" },
            ]}
            onChange={(next) =>
              onChange({ spacing: next as ProductPresentation["spacing"] })
            }
          />
        </>
      )}
      {PRODUCT_DISPLAY_FIELDS.filter((field) => capabilities[field.key]).map(
        (field) => (
          <SparkChoice
            key={field.key}
            label={field.label}
            value={value[field.key]}
            options={[...field.options]}
            onChange={(next) => onChange({ [field.key]: next })}
          />
        ),
      )}
      {capabilities.sleeves && (
        <SparkOptions
          label="Posisi lengan"
          value={value.sleeves}
          options={[
            { value: "as_reference", label: "Sesuai foto" },
            { value: "down", label: "Dibiarkan turun" },
            { value: "rolled", label: "Digulung" },
          ]}
          onChange={(next) =>
            onChange({ sleeves: next as ProductPresentation["sleeves"] })
          }
        />
      )}
      {capabilities.fastening && (
        <SparkOptions
          label="Bukaan kancing / pengait"
          value={value.fastening}
          options={[
            { value: "as_reference", label: "Sesuai foto" },
            { value: "open", label: "Terbuka" },
            { value: "closed", label: "Tertutup" },
          ]}
          onChange={(next) =>
            onChange({
              fastening: next as ProductPresentation["fastening"],
            })
          }
        />
      )}
      {capabilities.connection && (
        <>
          {capabilities.deviceState && (
            <SparkOptions
              label="Kondisi perangkat"
              value={value.deviceState}
              options={[
                { value: "as_reference", label: "Sesuai referensi" },
                { value: "off", label: "Mati" },
                { value: "on", label: "Menyala" },
                { value: "charging", label: "Mengisi daya" },
              ]}
              onChange={(next) =>
                onChange({
                  deviceState: next as ProductPresentation["deviceState"],
                })
              }
            />
          )}
          <SparkOptions
            label="Koneksi perangkat"
            value={value.connection}
            options={[
              { value: "as_reference", label: "Sesuai referensi" },
              { value: "connected", label: "Terhubung" },
              { value: "disconnected", label: "Tidak terhubung" },
            ]}
            onChange={(next) =>
              onChange({
                connection: next as ProductPresentation["connection"],
              })
            }
          />
        </>
      )}
      {capabilities.lidState && (
        <SparkOptions
          label="Kondisi tutup"
          value={value.lidState}
          options={[
            { value: "as_reference", label: "Sesuai referensi" },
            { value: "open", label: "Terbuka" },
            { value: "closed", label: "Tertutup" },
            { value: "detached", label: "Dilepas di samping" },
          ]}
          onChange={(next) =>
            onChange({ lidState: next as ProductPresentation["lidState"] })
          }
        />
      )}
      {capabilities.contentState && (
        <SparkOptions
          label="Isi produk"
          value={value.contentState}
          options={[
            { value: "as_reference", label: "Sesuai referensi" },
            { value: "empty", label: "Kosong" },
            { value: "filled", label: "Berisi" },
          ]}
          onChange={(next) =>
            onChange({
              contentState: next as ProductPresentation["contentState"],
            })
          }
        />
      )}
      <SparkOptions
        label="Detail yang ditonjolkan"
        multiple
        values={value.visibleDetails}
        options={detailOptions(type)}
        onValuesChange={(next) =>
          onChange({
            visibleDetails: next as ProductPresentation["visibleDetails"],
          })
        }
      />
      <SparkTextField
        label="Catatan penataan dan penggunaan"
        value={value.note}
        maxLength={1500}
        multiline
        onChange={(note) => onChange({ note })}
      />
    </>
  );
  return (
    <FieldGroup>
      {!!referencePhotos?.length && (
        <ProductPhotoControls
          photos={referencePhotos}
          value={value.referencePhotos}
          onChange={(referencePhotos) => onChange({ referencePhotos })}
        />
      )}
      {!standalone && (
        <SparkOptions
          label="Produk dalam frame"
          value={value.inFrame ? "yes" : "no"}
          options={[
            { value: "yes", label: "Terlihat" },
            { value: "no", label: "Di luar frame" },
          ]}
          onChange={(next) => onChange({ inFrame: next === "yes" })}
        />
      )}
      {value.inFrame && (
        <>
          <SparkChoice
            label="Penyajian produk"
            value={value.presentation}
            options={presentationOptions(
              type,
              standalone ? "standalone" : "scene",
            )}
            onChange={(next) =>
              onChange({
                presentation: next as ProductPresentation["presentation"],
              })
            }
          />
          {capabilities.usage && (
            <SparkChoice
              label="Cara penggunaan / interaksi"
              value={value.wearing}
              options={[
                { value: "", label: "Sesuai referensi" },
                ...usageOptions(type, value.presentation),
              ]}
              onChange={(wearing) => onChange({ wearing })}
            />
          )}
          {detailsCollapsible ? (
            <Collapsible>
              <CollapsibleTrigger>Detail penataan</CollapsibleTrigger>
              <CollapsibleContent>
                <FieldGroup className="pt-3">{details}</FieldGroup>
              </CollapsibleContent>
            </Collapsible>
          ) : (
            details
          )}
        </>
      )}
    </FieldGroup>
  );
}
