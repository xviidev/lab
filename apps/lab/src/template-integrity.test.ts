import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import originals from "./template-integrity.json";
import { formatCurrency, formatPriceRange } from "@evetry/ui/lib/utils";
describe("Evetry template fidelity", () => {
  it("retains the original artwork, prompt engines, reference sheet, and model assets", () => {
    for (const [file, expected] of Object.entries(originals)) {
      const actual = createHash("sha256")
        .update(readFileSync(file))
        .digest("hex");
      expect(actual, file).toBe(expected);
    }
  });
  it("bundles every exact family name requested by the template manifests", () => {
    const css = readFileSync("packages/forma/src/template-fonts.css", "utf8");
    for (const family of ["Figtree", "Space Grotesk", "Oswald"])
      expect(css).toContain("font-family: '" + family + "'");
    expect(css).toContain("@fontsource/mrs-saint-delafield/400.css");
    expect(
      readFileSync(
        createRequire(resolve("packages/forma/package.json")).resolve(
          "@fontsource/mrs-saint-delafield/400.css",
        ),
        "utf8",
      ),
    ).toContain("font-family: 'Mrs Saint Delafield'");
  });
  it("keeps original price labels and punctuation inside artwork", () => {
    expect(formatCurrency(0)).toBe("Rp 0");
    expect(formatCurrency(NaN)).toBe("Rp 0");
    expect(formatPriceRange(0, 0)).toBe("Hubungi Toko");
    expect(formatPriceRange(10000, 20000)).toBe(
      formatCurrency(10000) + " - " + formatCurrency(20000),
    );
  });
});
