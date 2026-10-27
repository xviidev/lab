/** Browser SDK boundary. Queries contain icon search terms only; selections become embedded SVGs. */
import type { Icon } from "@evetry/icon";
let client: Promise<Icon> | undefined;
export type IconSearchResult = {
  items: Array<{ set: string; name: string; url: string }>;
  collections: Array<{ id: string; name: string; total: number }>;
};
const searches = new Map<string, IconSearchResult>();
const pendingSearches = new Map<string, Promise<IconSearchResult>>();
const rawSvgs = new Map<string, Promise<string>>();
const coloredSvgs = new Map<string, string>();
let indexReady = false;
function remember<T>(
  cache: Map<string, T>,
  key: string,
  value: T,
  limit = 100,
) {
  cache.delete(key);
  cache.set(key, value);
  if (cache.size > limit) cache.delete(cache.keys().next().value!);
  return value;
}
const searchKey = (query: string, set?: string) =>
  JSON.stringify([
    query.trim().toLowerCase(),
    set === "all" ? "" : (set ?? "").toLowerCase(),
  ]);
export function cachedIconSearch(query: string, set?: string) {
  return searches.get(searchKey(query, set));
}
export function iconIndexReady() {
  return indexReady;
}
export function cachedIconSvg(identity: string, color: string) {
  return coloredSvgs.get(identity + ":" + color.toLowerCase());
}
export async function recolorEmbeddedIcon(svgData: string, color: string) {
  if (
    !svgData.startsWith("data:image/svg+xml") ||
    !/^#[a-f0-9]{6}$/i.test(color)
  )
    throw new Error("Data ikon tidak valid.");
  const raw = svgData.startsWith("data:image/svg+xml;base64,")
    ? atob(svgData.slice(svgData.indexOf(",") + 1))
    : decodeURIComponent(svgData.slice(svgData.indexOf(",") + 1));
  if (!raw.trimStart().startsWith("<svg"))
    throw new Error("Data ikon tidak valid.");
  const api = await sdk();
  const result = api.processSvg(raw, { fill: color, stroke: color }).toUri();
  if (result.length > 24000) throw new Error("Ukuran ikon terlalu besar.");
  return result;
}
async function sdk() {
  client ??= import("@evetry/icon").then(
    ({ Icon }) =>
      new Icon({
        fetch: (url, options) =>
          fetch(url, {
            ...options,
            credentials: "omit",
            signal: AbortSignal.timeout(20000),
          }),
      }),
  );
  return client;
}
export function searchEvetryIcons(
  query: string,
  set?: string,
): Promise<IconSearchResult> {
  const key = searchKey(query, set);
  const cached = searches.get(key);
  if (cached) return Promise.resolve(remember(searches, key, cached));
  const pending = pendingSearches.get(key);
  if (pending) return pending;
  const request = (async () => {
    try {
      const api = await sdk();
      const items = await api.search(query.trim().toLowerCase(), {
        set: set === "all" ? undefined : set,
        limit: 60,
      });
      indexReady = true;
      return remember(searches, key, {
        items: items.map((item) => ({
          set: item.set,
          name: item.name,
          url: item.url,
        })),
        collections: api.availableCollections,
      });
    } catch {
      client = undefined;
      indexReady = false;
      throw new Error(
        "Ikon belum dapat dimuat. Periksa koneksi lalu coba lagi.",
      );
    } finally {
      pendingSearches.delete(key);
    }
  })();
  pendingSearches.set(key, request);
  return request;
}
export async function evetryIconDataUrl(identity: string, color: string) {
  if (
    !/^[a-z0-9_-]+:[a-z0-9_-]+$/i.test(identity) ||
    !/^#[a-f0-9]{6}$/i.test(color)
  )
    throw new Error("Pilihan ikon tidak valid.");
  const [set, name] = identity.split(":");
  color = color.toLowerCase();
  const key = identity + ":" + color;
  const cached = coloredSvgs.get(key);
  if (cached) return remember(coloredSvgs, key, cached, 128);
  const api = await sdk();
  let raw = rawSvgs.get(identity);
  if (!raw) {
    raw = api
      .getSvg(set, name)
      .then(String)
      .catch((error) => {
        rawSvgs.delete(identity);
        throw error;
      });
    remember(rawSvgs, identity, raw, 128);
  }
  let svg = String(
    api.processSvg(await raw, { size: 48, fill: color, stroke: color }),
  );
  if (!svg.trimStart().startsWith("<svg"))
    throw new Error("Data ikon tidak valid.");
  svg = svg
    .replace(/\sdata-icon=(?:"[^"]*"|'[^']*')/g, "")
    .replace("<svg", `<svg data-icon="${identity}"`);
  const result = api.toUri(svg);
  if (result.length > 24000) throw new Error("Ukuran ikon terlalu besar.");
  return remember(coloredSvgs, key, result, 128);
}
export function storedIconIdentity(svgData?: string) {
  if (!svgData?.startsWith("data:image/svg+xml")) return undefined;
  try {
    const body = svgData.startsWith("data:image/svg+xml;base64,")
      ? atob(svgData.split(",")[1])
      : decodeURIComponent(svgData.slice(svgData.indexOf(",") + 1));
    return body.match(/data-icon=["']([a-z0-9_-]+:[a-z0-9_-]+)["']/i)?.[1];
  } catch {
    return undefined;
  }
}
