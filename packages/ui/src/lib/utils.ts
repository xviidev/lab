export { cn } from "cn";

/** Public catalog photos use wsrv.nl; local and embedded project assets never leave the browser. */
export function getOptimizedImageUrl(
  source: string | null | undefined,
  options?: {
    width?: number;
    height?: number;
    quality?: number;
    format?: string;
  },
) {
  if (!source || !/^https:\/\//i.test(source)) return source ?? "";
  const url = new URL("https://wsrv.nl/");
  url.searchParams.set("url", source);
  url.searchParams.set("w", String(options?.width ?? 1600));
  if (options?.height) url.searchParams.set("h", String(options.height));
  url.searchParams.set("fit", "inside");
  url.searchParams.set("we", "1");
  url.searchParams.set("output", options?.format ?? "webp");
  url.searchParams.set("q", String(options?.quality ?? 90));
  return url.toString();
}
export function formatRupiah(value: number) {
  if (isNaN(value) || value === 0) return "Rp 0";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}
export const formatCurrency = formatRupiah;
export function formatPriceRange(min: number, max: number) {
  return !min && !max
    ? "Hubungi Toko"
    : !max || min === max
      ? formatRupiah(min)
      : `${formatRupiah(min)} - ${formatRupiah(max)}`;
}
