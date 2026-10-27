import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { createMemoryHistory } from "@tanstack/react-router";
import { router } from "../../router";
import { sparkTools, sparkToolForPath } from "./tool-catalog";
router.update({ history: createMemoryHistory({ initialEntries: ["/spark"] }) });
describe("Spark tool routes", () => {
  it("opens library editors and local projects without losing the owning project", () => {
    for (const path of [
      "/spark/pustaka",
      "/spark/pustaka/baru",
      "/spark/pustaka/p1",
      "/spark/proyek",
    ]) {
      const matches = router.matchRoutes(path, {
        project: "local-project",
        returnTo: "/spark/mix-match",
      });
      expect(matches.at(-1)?.search).toMatchObject({
        project: "local-project",
        returnTo: "/spark/mix-match",
      });
      expect(matches.at(-1)?.routeId).not.toBe("/spark");
    }
  });
  it("matches every tool directly and preserves the owning project", () => {
    for (const tool of sparkTools) {
      const target = router.buildLocation({
        to: tool.path,
        search: { project: "local-project" },
      });
      const matches = router.matchRoutes(target.pathname, target.search);
      expect(matches.at(-1)?.routeId).toBe(tool.path);
      expect(matches.at(-1)?.search).toMatchObject({
        project: "local-project",
      });
      expect(sparkToolForPath(target.pathname)?.id).toBe(tool.id);
    }
  });
  it("opens the hub independently of the previous active tool and retires basic Photo Studio", () => {
    expect(sparkToolForPath("/spark")).toBeUndefined();
    expect(sparkToolForPath("/spark/foto-produk")?.id).toBe("clean");
    expect(sparkToolForPath("/spark/foto-produk/")?.id).toBe("clean");
    expect(sparkTools.some((tool) => (tool.id as string) === "photo")).toBe(
      false,
    );
    expect(new Set(sparkTools.map((tool) => tool.path)).size).toBe(
      sparkTools.length,
    );
  });
});
