import type {
  BannerPage,
  BannerProduct,
  StudioCollectionInput,
  PageDraft as BannerPageDraft,
} from "../studio-types";

/** Explicit library fill changes source fields together, leaving the composed design alone. */
export function createLibraryFillDraft(
  page: BannerPage,
  source: string,
  item: BannerProduct | StudioCollectionInput,
  code?: string | number,
): BannerPageDraft {
  return createPageDraft(page, {
    [source]: item,
    ...(page.templateId === 'product-cover' ? {} : { "page.title": "title" in item ? item.title : item.name }),
    "page.image": "title" in item ? (item.featuredImage ?? "") : item.image,
    "page.code": code === undefined ? "" : String(code),
  });
}

export function readSource(sourceRoot: unknown, source: string): unknown {
  const normalized = source.startsWith("page.") ? source.slice(5) : source;
  return normalized.split(".").reduce<unknown>((value, key) => {
    if (!value || typeof value !== "object") return undefined;
    return (value as Record<string, unknown>)[key];
  }, sourceRoot);
}

export function createPageDraft(
  page: BannerPage,
  updates: Record<string, unknown>,
): BannerPageDraft {
  const next = { ...page } as unknown as Record<string, unknown>;
  const changedRoots = new Set<string>();
  Object.entries(updates).forEach(([source, value]) => {
    const parts = source.startsWith("page.")
      ? source.slice(5).split(".")
      : source.split(".");
    if (!parts.length) return;
    const root = parts[0];
    changedRoots.add(root);
    next[root] = writeNestedValue(next[root], parts.slice(1), value);
  });
  return Object.fromEntries(
    [...changedRoots].map((root) => [root, next[root]]),
  );
}

function writeNestedValue(
  current: unknown,
  path: string[],
  value: unknown,
): unknown {
  if (path.length === 0) return value;
  const [head, ...tail] = path;
  const object =
    current && typeof current === "object"
      ? (current as Record<string, unknown>)
      : {};
  return {
    ...object,
    [head]: writeNestedValue(object[head], tail, value),
  };
}
