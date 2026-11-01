import type {
  SparkProductCategory,
  ProductPhotoView,
} from "../product-presentation";
export type MarketplaceName =
  "Tokopedia" | "Shopee" | "TikTok Shop" | "Blibli" | "Lazada" | "Zalora";

export interface MarketplacePartner {
  id: string;
  name: string;
  slug: string;
  domain?: string | null;
  logoUrl?: string | null;
  color?: string | null;
  affiliateParamKey?: string | null;
  isActive: boolean;
  sortOrder: number;
  totalClicks?: number;
  linksCount?: number;
}

export interface MarketplaceLink {
  id?: string;
  marketplaceId: string;
  marketplaceName: string;
  logoUrl?: string | null;
  url: string;
  shopName: string;
  price: number;
  isOfficial: boolean;
  clickCount?: number;
}

export interface CuratedCategory {
  id: string;
  name: string;
  slug: string;
  parentId?: string | null;
  parentName?: string | null;
  description?: string | null;
  iconSvg?: string | null;
  sortOrder: number;
  itemCount?: number;
}

export interface CuratedProduct {
  /** Local Spark classification; provider category metadata stays in categoryName/Id/Slug. */
  sparkCategory?: SparkProductCategory;
  id: string;
  userId?: string | null;
  name: string;
  slug: string;
  badge?: string | null;
  rating: number | null;
  reviewsCount: number;
  brandName: string;
  brandVerified: boolean;
  categoryId?: string | null;
  categoryName?: string | null;
  categoryIcon?: string | null;
  categorySlug?: string | null;
  image: string;
  /** Local enrichment belongs to Lab, independently of the catalog provider. */
  description?: string;
  notes?: string;
  attributeJson?: string;
  photos?: Array<{
    id: string;
    label: string;
    image: string;
    view?: ProductPhotoView;
  }>;
  tags: string[];
  marketplaces: MarketplaceLink[];
  minPrice: number;
  maxPrice: number;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  createdAt: string;
}

export interface CollectionHotspotPin {
  id: string;
  productId: string;
  xPosition: number;
  yPosition: number;
  label?: string | null;
  productName?: string | null;
  productImage?: string | null;
  productTags?: string[];
  product?: CuratedProduct | null;
}

export interface CuratedCollection {
  id: string;
  userId?: string | null;
  title: string;
  slug: string;
  description?: string | null;
  content?: string | null;
  featuredImage: string | null;
  badge: string | null;
  pins: CollectionHotspotPin[];
  products: CuratedProduct[];
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  createdAt: string;
}
