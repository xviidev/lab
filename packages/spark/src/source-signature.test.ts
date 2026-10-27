import { expect, test } from "vitest";
import { sourceSignature } from "./source-signature";

test("source keys are stable across serialization and change with product data", () => {
  const source = {
    id: "p",
    photo: "data:image/png;base64," + "A".repeat(10000),
    json: '{"color":"blue"}',
  };
  expect(sourceSignature(source)).toBe(
    sourceSignature({ json: source.json, photo: source.photo, id: source.id }),
  );
  expect(sourceSignature(source).length).toBeLessThan(64);
  expect(sourceSignature(source)).not.toBe(
    sourceSignature({ ...source, json: "" }),
  );
  expect(sourceSignature(source)).not.toBe(
    sourceSignature({ ...source, photo: source.photo + "B" }),
  );
  expect(sourceSignature([1, "2"])).not.toBe(sourceSignature(["1", 2]));
});
