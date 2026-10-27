import { afterEach, expect, it, vi } from "vitest";
afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});
it("deduplicates concurrent searches and returns normalized cached results immediately", async () => {
  const fetcher = vi.fn(async () =>
    Response.json({
      lucide: { name: "Lucide", total: 2, icons: ["shirt", "sparkles"] },
    }),
  );
  vi.stubGlobal("fetch", fetcher);
  const api = await import("./evetry-icons");
  const first = api.searchEvetryIcons(" Shirt ", "lucide");
  const second = api.searchEvetryIcons("shirt", "lucide");
  expect(first).toBe(second);
  const result = await first;
  expect(api.cachedIconSearch("SHIRT", "lucide")).toBe(result);
  expect(await api.searchEvetryIcons("shirt", "lucide")).toBe(result);
  expect(api.iconIndexReady()).toBe(true);
  expect(fetcher).toHaveBeenCalledTimes(1);
});
it("fetches raw SVG once across colors and recolors embedded icons without network access", async () => {
  const fetcher = vi.fn(
    async () =>
      new Response(
        '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" stroke="currentColor"><path d="M1 1h2"/></svg>',
      ),
  );
  vi.stubGlobal("fetch", fetcher);
  const api = await import("./evetry-icons");
  const [first, second] = await Promise.all([
    api.evetryIconDataUrl("lucide:shirt", "#111111"),
    api.evetryIconDataUrl("lucide:shirt", "#222222"),
  ]);
  expect(first).not.toBe(second);
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(api.cachedIconSvg("lucide:shirt", "#222222")).toBe(second);
  expect(await api.evetryIconDataUrl("lucide:shirt", "#222222")).toBe(second);
  vi.stubGlobal("fetch", () => {
    throw new Error("offline");
  });
  const embedded =
    "data:image/svg+xml;base64," +
    btoa(
      '<svg data-icon="lucide:shirt" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="#111111"><path d="M1 1h2"/></svg>',
    );
  const recolored = await api.recolorEmbeddedIcon(embedded, "#abcdef");
  expect(decodeURIComponent(recolored.split(",")[1])).toContain("#abcdef");
  expect(api.storedIconIdentity(recolored)).toBe("lucide:shirt");
});
it("uses the Evetry SDK search and embeds the selected SVG with its identity and color", async () => {
  const calls: Array<{ url: string; options?: RequestInit }> = [];
  vi.stubGlobal("fetch", async (url: string, options?: RequestInit) => {
    calls.push({ url: String(url), options });
    if (String(url).endsWith("search-index.json"))
      return Response.json({
        lucide: { name: "Lucide", total: 2, icons: ["shirt", "sparkles"] },
      });
    return new Response(
      '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M1 1h4v4z"/></svg>',
    );
  });
  const api = await import("./evetry-icons");
  const result = await api.searchEvetryIcons("shirt", "lucide");
  expect(result.items.map((item) => item.name)).toEqual(["shirt"]);
  const svgData = await api.evetryIconDataUrl("lucide:shirt", "#123456");
  expect(svgData).toMatch(/^data:image\/svg\+xml/);
  expect(api.storedIconIdentity(svgData)).toBe("lucide:shirt");
  expect(decodeURIComponent(svgData.split(",")[1])).toContain("#123456");
  expect(
    calls.every(
      (call) =>
        call.url.startsWith("https://icon.evetry.com/api/") &&
        call.options?.credentials === "omit",
    ),
  ).toBe(true);
});
it("allows a failed icon index to be retried and rejects invalid icon identities before fetching SVGs", async () => {
  let fail = true;
  vi.stubGlobal("fetch", async () =>
    fail
      ? new Response("", { status: 503 })
      : Response.json({
          lucide: { name: "Lucide", total: 1, icons: ["shirt"] },
        }),
  );
  const api = await import("./evetry-icons");
  await expect(api.searchEvetryIcons("shirt")).rejects.toThrow("Ikon belum");
  fail = false;
  expect((await api.searchEvetryIcons("shirt")).items).toHaveLength(1);
  await expect(
    api.evetryIconDataUrl("https://other.test/icon.svg", "#123456"),
  ).rejects.toThrow("tidak valid");
  expect(api.storedIconIdentity("data:image/svg+xml,%ZZ")).toBeUndefined();
});
it("bounds the session search cache instead of retaining every query", async () => {
  vi.stubGlobal("fetch", async () =>
    Response.json({ lucide: { name: "Lucide", total: 1, icons: ["shirt"] } }),
  );
  const api = await import("./evetry-icons");
  await api.searchEvetryIcons("shirt");
  for (let index = 0; index < 101; index++)
    await api.searchEvetryIcons("query" + index);
  expect(api.cachedIconSearch("shirt")).toBeUndefined();
  expect(api.cachedIconSearch("query100")).toBeDefined();
});
