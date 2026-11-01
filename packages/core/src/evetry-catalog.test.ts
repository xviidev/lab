import "fake-indexeddb/auto";
import { saveLibraryProduct } from "./workspaces";
import { afterEach, describe, expect, it, vi } from "vitest";
import { searchEvetryProducts, loadCollectionProducts } from "./evetry-catalog";
import type { CatalogProduct } from "./evetry-catalog";
import { importCatalogItems } from "./evetry-import";
import { db, defaultSpark, defaultBanner, importProject } from "./projects";
import {
  readWorkspace,
  saveToolDraft,
  workspaceSchema,
  patchWorkspace,
} from "./workspaces";
import { formaDataFromWorkspace } from "./adapters/forma";
import {
  createPlannedPages,
  planFromSources,
} from "@evetry/forma/document-plan";
import { getOptimizedImageUrl } from "@evetry/ui/lib/utils";
const image = "data:image/png;base64,AA==";
const product = (id = "p1"): CatalogProduct => ({
  id,
  name: "Tas Evetry",
  slug: "tas",
  brandName: "Evetry",
  brandVerified: true,
  image: "https://storage.evetry.com/" + id + ".webp",
  rating: null,
  reviewsCount: 0,
  tags: [],
  minPrice: 125000,
  maxPrice: 125000,
  marketplaces: [
    {
      marketplaceId: "shopee",
      marketplaceName: "Shopee",
      url: "https://shopee.co.id/tas",
      shopName: "Evetry",
      price: 125000,
      isOfficial: true,
    },
  ],
  status: "PUBLISHED",
  createdAt: "2026-10-24",
});
const page = (items: CatalogProduct[], offset = 0, hasMore = false) => ({
  items,
  pagination: {
    limit: 24,
    offset,
    hasMore,
    nextOffset: hasMore ? offset + 24 : null,
  },
});
async function project() {
  const p = {
    id: crypto.randomUUID(),
    app: "spark" as const,
    name: "QA Evetry",
    updatedAt: 1,
    data: defaultSpark,
  };
  await db.projects.put(p);
  return p;
}
afterEach(async () => {
  vi.unstubAllGlobals();
  await Promise.all(db.tables.map((table) => table.clear()));
});
describe("Evetry catalog integration", () => {
  it("refreshes category icons on reimport while preserving local photos, drafts and existing designs", async () => {
    const p = await project();
    const options = { imageLoader: vi.fn(async () => image) };
    const collection = {
      id: "c1",
      title: "Koleksi",
      slug: "koleksi",
      description: null,
      featuredImage: null,
      productCount: 1,
    };
    await importCatalogItems(p.id, [product()], collection, options);
    const before = await readWorkspace(p.id);
    await saveLibraryProduct(p.id, {
      ...before.products[0],
      description: "Detail lokal",
      attributeJson: '{"material":"cotton"}',
      photos: [{ id: "main", label: "Utama", image }],
    });
    const data = formaDataFromWorkspace(before);
    const pages = createPlannedPages(
      data,
      planFromSources(data, [{ type: "product", id: "evetry:p1" }]),
    );
    const studio = {
      version: 1 as const,
      selection: null,
      templateId: pages[0].templateId,
      activePageId: pages[0].id,
      pages,
    };
    await patchWorkspace(p.id, { studio });
    await saveToolDraft(p.id, "mix-match", { text: "Edit saya" });
    options.imageLoader.mockClear();
    const categoryIcon = "data:image/svg+xml;base64,PHN2Zy8+";
    const updated = await importCatalogItems(
      p.id,
      [{ ...product(), categoryIcon }],
      undefined,
      options,
    );
    expect(updated.workspace.products[0].categoryIcon).toBe(categoryIcon);
    expect(updated.workspace.collections[0].products[0].categoryIcon).toBe(
      categoryIcon,
    );
    expect(
      workspaceSchema.parse(updated.workspace).products[0].categoryIcon,
    ).toBe(categoryIcon);
    expect(updated.workspace.products[0].image).toBe(image);
    expect(updated.workspace.products[0].description).toBe("Detail lokal");
    expect(updated.workspace.products[0].attributeJson).toBe(
      '{"material":"cotton"}',
    );
    expect(updated.workspace.products[0].photos).toHaveLength(1);
    expect(updated.workspace.studio).toEqual(studio);
    expect(
      updated.workspace.studio?.pages[0].product?.categoryIcon,
    ).toBeUndefined();
    expect(updated.workspace.drafts["mix-match"]).toEqual({
      text: "Edit saya",
    });
    expect(options.imageLoader).not.toHaveBeenCalled();
    const legacy = await importCatalogItems(
      p.id,
      [product()],
      undefined,
      options,
    );
    expect(legacy.workspace.products[0].categoryIcon).toBe(categoryIcon);
    const cleared = await importCatalogItems(
      p.id,
      [{ ...product(), categoryIcon: null }],
      undefined,
      options,
    );
    expect(cleared.workspace.products[0].categoryIcon).toBeNull();
  });
  it("accepts embedded category SVGs and rejects remote icon URLs", async () => {
    vi.stubGlobal("fetch", async () =>
      Response.json(
        page([
          { ...product(), categoryIcon: "data:image/svg+xml;base64,PHN2Zy8+" },
        ]),
      ),
    );
    expect((await searchEvetryProducts()).items[0].categoryIcon).toBe(
      "data:image/svg+xml;base64,PHN2Zy8+",
    );
    vi.stubGlobal("fetch", async () =>
      Response.json(
        page([{ ...product(), categoryIcon: "https://icon.test/a.svg" }]),
      ),
    );
    await expect(searchEvetryProducts()).rejects.toThrow("Format katalog");
  });
  it("embeds shortcode targets in the project namespace and refreshes known metadata", async () => {
    const p = await project();
    const coded = {
      ...product(),
      shortCodes: [
        {
          id: "s1",
          code: 0,
          year: 2026,
          targetType: "product" as const,
          target: "p1",
        },
      ],
    };
    const options = { imageLoader: async () => image };
    const imported = await importCatalogItems(
      p.id,
      [coded],
      undefined,
      options,
    );
    expect(imported.workspace.shortCodes?.[0]).toMatchObject({
      code: 0,
      target: "evetry:p1",
    });
    expect(workspaceSchema.parse(imported.workspace).shortCodes[0].code).toBe(
      0,
    );
    const legacy = await importCatalogItems(
      p.id,
      [product()],
      undefined,
      options,
    );
    expect(legacy.workspace.shortCodes).toHaveLength(1);
    const cleared = await importCatalogItems(
      p.id,
      [{ ...product(), shortCodes: [] }],
      undefined,
      options,
    );
    expect(cleared.workspace.shortCodes).toEqual([]);
  });
  it("rejects shortcode metadata belonging to a different catalog target", async () => {
    vi.stubGlobal("fetch", async () =>
      Response.json(
        page([
          {
            ...product(),
            shortCodes: [
              { code: 4, year: 2026, targetType: "product", target: "other" },
            ],
          },
        ]),
      ),
    );
    await expect(searchEvetryProducts()).rejects.toThrow("shortcode");
  });
  it("uses credential-free production queries and validates their shape", async () => {
    const fetcher = vi.fn(async () => Response.json(page([product()])));
    vi.stubGlobal("fetch", fetcher);
    const result = await searchEvetryProducts({
      search: " tas ",
      collectionId: "c1",
    });
    expect(result.items[0].name).toBe("Tas Evetry");
    const [url, options] = fetcher.mock.calls[0] as unknown as [
      URL,
      RequestInit,
    ];
    expect(url.origin).toBe("https://evetry.com");
    expect(url.searchParams.get("q")).toBe("tas");
    expect(url.searchParams.get("collectionId")).toBe("c1");
    expect(options.credentials).toBe("omit");
  });
  it("rejects malformed and unpublished responses", async () => {
    vi.stubGlobal("fetch", async () =>
      Response.json(
        page([{ ...product(), status: "DRAFT" } as unknown as CatalogProduct]),
      ),
    );
    await expect(searchEvetryProducts()).rejects.toThrow("Format katalog");
  });
  it("rejects non-advancing pagination rather than looping forever", async () => {
    vi.stubGlobal("fetch", async () =>
      Response.json({
        ...page([product()], 0, true),
        pagination: { limit: 24, offset: 0, hasMore: true, nextOffset: 0 },
      }),
    );
    await expect(loadCollectionProducts("c1")).rejects.toThrow("Paginasi");
  });
  it("loads all pages for a selected collection without discarding membership", async () => {
    const fetcher = vi.fn(async (url: URL) =>
      Response.json(
        url.searchParams.get("offset") === "0"
          ? page(
              Array.from({ length: 24 }, (_, i) => product("p" + i)),
              0,
              true,
            )
          : page([product("p24")], 24),
      ),
    );
    vi.stubGlobal("fetch", fetcher);
    expect(await loadCollectionProducts("c1")).toHaveLength(25);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
  it("uses wsrv for public photos while leaving embedded assets and model references local", () => {
    const proxy = new URL(
      getOptimizedImageUrl(product().image, { width: 400 }),
    );
    expect(proxy.origin).toBe("https://wsrv.nl");
    expect(proxy.searchParams.get("url")).toBe(product().image);
    expect(proxy.searchParams.get("w")).toBe("400");
    expect(proxy.searchParams.get("fit")).toBe("inside");
    expect(getOptimizedImageUrl(image)).toBe(image);
    expect(getOptimizedImageUrl("/models/wanita.png")).toBe(
      "/models/wanita.png",
    );
  });
  it("imports embedded photos, preserves draft writes, and does not duplicate existing products", async () => {
    const p = await project();
    const loader = vi.fn(async () => {
      await saveToolDraft(p.id, "mix:settings", { ratio: "4:5" });
      return image;
    });
    await importCatalogItems(p.id, [product()], undefined, {
      imageLoader: loader,
    });
    const next = await importCatalogItems(
      p.id,
      [product(), product()],
      undefined,
      { imageLoader: loader },
    );
    expect(loader).toHaveBeenCalledTimes(1);
    expect(next.workspace.products).toHaveLength(1);
    expect(next.products[0].image).toBe(image);
    expect(next.products[0].id).toBe("evetry:p1");
    expect(next.workspace.drafts["mix:settings"]).toEqual({ ratio: "4:5" });
  });
  it("retries a multi-product selection without leaving partial imports", async () => {
    const p = await project();
    const items = [product("p1"), product("p2")];
    await expect(
      importCatalogItems(p.id, items, undefined, {
        imageLoader: async (url) => {
          if (url.endsWith("p2.webp")) throw Error("Photo unavailable");
          return image;
        },
      }),
    ).rejects.toThrow("Photo unavailable");
    expect((await readWorkspace(p.id)).products).toHaveLength(0);
    const result = await importCatalogItems(p.id, items, undefined, {
      imageLoader: async () => image,
    });
    expect(result.products.map((item) => item.id)).toEqual([
      "evetry:p1",
      "evetry:p2",
    ]);
    expect((await readWorkspace(p.id)).products).toHaveLength(2);
  });
  it("leaves the library unchanged when any collection photo fails", async () => {
    const p = await project();
    let count = 0;
    await expect(
      importCatalogItems(
        p.id,
        [product("p1"), product("p2")],
        {
          id: "c1",
          title: "Koleksi",
          slug: "koleksi",
          description: null,
          featuredImage: null,
          productCount: 2,
        },
        {
          imageLoader: async () => {
            if (++count === 2) throw Error("Photo unavailable");
            return image;
          },
        },
      ),
    ).rejects.toThrow("Photo unavailable");
    const saved = await readWorkspace(p.id);
    expect(saved.products).toHaveLength(0);
    expect(saved.collections).toHaveLength(0);
  });
  it("keeps imported collections and affiliate metadata portable in project backups", async () => {
    const p = await project();
    const result = await importCatalogItems(
      p.id,
      [product()],
      {
        id: "c1",
        title: "Koleksi",
        slug: "koleksi",
        description: null,
        featuredImage: "https://storage.evetry.com/cover.jpg",
        productCount: 1,
      },
      { imageLoader: async () => image },
    );
    expect(
      workspaceSchema.parse(result.workspace).collections[0].featuredImage,
    ).toBe(image);
    const restored = await importProject(
      new File(
        [
          JSON.stringify({
            version: 1,
            project: p,
            image: null,
            workspace: result.workspace,
            videoBackups: [],
          }),
        ],
        "backup.json",
      ),
    );
    const saved = await readWorkspace(restored.id);
    expect(saved.collections[0].products[0].image).toBe(image);
    expect(saved.products[0].marketplaces[0].url).toBe(
      "https://shopee.co.id/tas",
    );
    expect((await readWorkspace(p.id)).products).toHaveLength(1);
  });
  it("rejects remote images in durable snapshots and respects project isolation", async () => {
    const one = await project(),
      two = await project();
    await expect(
      importCatalogItems(one.id, [product()], undefined, {
        imageLoader: async () => product().image,
      }),
    ).rejects.toThrow();
    await importCatalogItems(one.id, [product()], undefined, {
      imageLoader: async () => image,
    });
    expect((await readWorkspace(two.id)).products).toHaveLength(0);
  });
});

it("Spark imports own a persistent category while Forma retains provider categories independently", async () => {
  const spark = await project();
  const forma = {
    ...spark,
    id: crypto.randomUUID(),
    app: "forma" as const,
    data: defaultBanner,
  };
  await db.projects.put(forma);
  const source = {
    ...product(),
    name: "Powerbank USB-C",
    categoryName: "Elektronik Evetry",
    categorySlug: "electronics",
    categoryId: "source-category",
  };
  const options = { imageLoader: async () => image };
  const imported = await importCatalogItems(
    spark.id,
    [source],
    undefined,
    options,
  );
  expect(imported.products[0].sparkCategory).toBe("powerbank");
  expect(imported.products[0].categoryName).toBe(source.categoryName);
  await saveLibraryProduct(spark.id, {
    ...imported.products[0],
    sparkCategory: "charger",
  });
  const reimported = await importCatalogItems(
    spark.id,
    [source],
    undefined,
    options,
  );
  expect(reimported.products[0].sparkCategory).toBe("charger");
  expect(reimported.products[0].categoryId).toBe("source-category");
  const separate = await importCatalogItems(
    forma.id,
    [source],
    undefined,
    options,
  );
  expect(separate.products[0].sparkCategory).toBeUndefined();
  expect(
    formaDataFromWorkspace(separate.workspace).products[0].category?.name,
  ).toBe(source.categoryName);
});
