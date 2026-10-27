import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { EvetryCatalogPanel } from "./evetry-catalog";

describe("inline Evetry import", () => {
  it("renders catalog controls in the product panel without an overlay", () => {
    const html = renderToStaticMarkup(
      <EvetryCatalogPanel projectId="test-project" onClose={() => {}} />,
    );
    expect(html).toContain("Impor Evetry");
    expect(html).toContain("Cari di Evetry");
    expect(html).toContain("Koleksi");
    expect(html).not.toContain('role="dialog"');
    expect(html).not.toContain('data-slot="dialog-content"');
    expect(html).not.toContain('data-slot="drawer-content"');
    const disabledButtons =
      html.match(/<button\b[^>]*disabled[^>]*>[\s\S]*?<\/button>/g) ?? [];
    expect(disabledButtons.some((button) => button.includes("Impor"))).toBe(
      true,
    );
    expect(html).not.toContain("Detail produk");
  });
});
