import type { ReactNode } from "react";
import type { FormaData } from "./data";
import type { DocumentPlan } from "./document-plan";
import type {
  BannerPageLayoutId,
  BannerTemplateId,
} from "./templates/banner-templates";

export interface BannerProduct {
  id: string;
  name: string;
  brandName?: string | null;
  image: string;
  categoryName?: string | null;
  categoryParentName?: string | null;
  categoryIcon?: string | null;
  minPrice: number;
  maxPrice: number;
  rating?: number | null;
  reviewsCount?: number;
}

export interface BannerDesignObject {
  id: string;
  type: "text" | "rect" | "ellipse" | "image";
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  text?: string;
  fontSize?: number;
  fill?: string;
  image?: string;
  rotation?: number;
  opacity?: number;
  fontWeight?: "normal" | "bold" | string;
  fontStyle?: "normal" | "italic";
  textAlign?: "left" | "center" | "right";
  stroke?: string;
  strokeWidth?: number;
  cornerRadius?: number;
}

export interface BannerDesignLayer {
  id: string;
  name: string;
  visible: boolean;
  locked: boolean;
  objects: BannerDesignObject[];
}

export interface BannerIconValue {
  name: string;
  color: string;
  svgData: string;
}

export interface BannerPage {
  id: string;
  templateId: BannerTemplateId;
  type: BannerPageLayoutId;
  label: string;
  image: string;
  title: string;
  categoryLabel?: string;
  product?: BannerProduct | null;
  collection?: StudioCollectionInput | null;
  data?: Record<string, unknown>;
  featuredProducts?: BannerProduct[];
  coverSectionTitle?: string;
  coverItemDetails?: Record<string, { name: string; brand: string }>;
  coverIcons?: Record<string, { name: string; color: string; svgData: string }>;
  templateValues?: Record<string, unknown>;
  code: string;
  pageNumber: number;
  totalPages: number;
  productPageNumber?: number;
  totalProductPages?: number;
  backgroundColor: string;
  highlightColor: string;
  zoom: number;
  offsetX: number;
  offsetY: number;
  hiddenLayers?: string[];
  designLayers?: BannerDesignLayer[];
}

export type PageDraft = Partial<
  Pick<
    BannerPage,
    | "image"
    | "product"
    | "collection"
    | "featuredProducts"
    | "data"
    | "code"
    | "title"
    | "categoryLabel"
    | "backgroundColor"
    | "highlightColor"
    | "coverSectionTitle"
    | "coverItemDetails"
    | "coverIcons"
    | "templateValues"
    | "zoom"
    | "offsetX"
    | "offsetY"
    | "hiddenLayers"
    | "designLayers"
  >
>;

export type { BannerTemplateId };

export interface StudioCategory {
  id: string;
  name: string;
  slug?: string;
  parentName?: string | null;
  iconSvg?: string | null;
}

export interface StudioShortCode {
  id?: string;
  code: string | number;
  year?: number;
  targetType: string;
  target: string;
}

export interface StudioProductInput extends BannerProduct {
  categoryId?: string | null;
}

export interface StudioCollectionInput {
  id: string;
  title: string;
  featuredImage?: string | null;
  products: StudioProductInput[];
}

export interface StudioAsset {
  id: string;
  name: string;
  url: string;
}

export type StudioSelection = {
  type: "product" | "collection";
  id: string;
} | null;

export type StudioSource = NonNullable<StudioSelection>;

export interface StudioSourceCatalog {
  products: Array<
    Pick<StudioProductInput, "id" | "name" | "image" | "brandName">
  >;
  collections: Array<
    Pick<StudioCollectionInput, "id" | "title" | "featuredImage"> & {
      productCount: number;
    }
  >;
}

export type StudioLoadedSource =
  | { type: "product"; item: StudioProductInput }
  | { type: "collection"; item: StudioCollectionInput };

export type AddPageType = "product" | "cover" | "content" | "blank";

export interface AddPageOptions {
  type?: AddPageType;
  productId?: string;
  title?: string;
  image?: string;
}

export type StudioSidebarMode =
  | "templates"
  | "content"
  | "design"
  | "text"
  | "shapes"
  | "export"
  | "assets"
  | "layers"
  | "projects";

export interface LocalBannerAsset {
  id: string;
  name: string;
  image: string;
}

export interface SavedStudio {
  composition?: DocumentPlan;
  version: 1;
  sources?: StudioSource[];
  selection: StudioSelection;
  templateId: BannerTemplateId;
  activePageId: string;
  pages: BannerPage[];
}

export interface HistorySnapshot {
  pages: BannerPage[];
  activePageId: string;
}

export interface StudioSourceRequest {
  id: string;
  data: FormaData;
  sources: StudioSource[];
}
export interface StudioProps {
  /** Preferred provider-neutral input. Validated before entering the editor. */
  data?: FormaData;
  /** A user-confirmed data import creates pages once; subsequent rerenders never repeat it. */
  sourceRequest?: StudioSourceRequest;
  replaceStarterOnDataImport?: boolean;
  /** Host-provided catalog controls; source engines remain independent of remote services. */
  sourceActions?: ReactNode;
  /** Host-provided inline importer, shown inside the product panel. */
  sourceImport?: ReactNode;
  /** Host-owned local product editor; persistence/provider metadata stay outside Forma. */
  renderProductLibrary?: (filters: ReactNode) => ReactNode;
  onBeforeLibraryLeave?: (proceed: () => void) => void;
  initialDocument?: SavedStudio;
  initiallyUnsaved?: boolean;
  initialAssets?: LocalBannerAsset[];
  onSave?: (document: SavedStudio, assets: LocalBannerAsset[]) => Promise<void>;

  /** Lightweight source choices. Full data is requested only after selection. */
  sourceCatalog?: StudioSourceCatalog;
  onLoadSource?: (source: StudioSource) => Promise<StudioLoadedSource>;
  /** @deprecated Compatibility for the original Studio. New integrations use data. */
  products?: StudioProductInput[];
  /** @deprecated Compatibility for the original Studio. New integrations use data. */
  collections?: StudioCollectionInput[];
  /** @deprecated Compatibility for the original Studio. Put shortcode on each data entity. */
  shortCodes?: StudioShortCode[];
  /** Optional categories for category parent and icon resolution */
  categories?: StudioCategory[];
  /** Initial source in the data library; does not generate pages. */
  initialSelection?: StudioSelection;
  /** Initial active template ID */
  initialTemplateId?: BannerTemplateId;
  /** LocalStorage key for document state (defaults to 'evetry-banner-studio-v1') */
  storageKey?: string;
  /** LocalStorage key for assets (defaults to 'evetry-banner-assets-v1') */
  assetsStorageKey?: string;
  /** Callback when user uploads an image file (e.g. to S3/R2 CDN). Returns the image URL. */
  onUploadAsset?: (file: File) => Promise<string>;
  /** Callback when an export action is completed */
  onExportPage?: (blob: Blob, page: BannerPage) => void;
  /** Optional custom CSS classes for the outer studio container */
  className?: string;
  /** Whether the studio is shown in fullscreen/embedded mode */
  embedded?: boolean;
}
