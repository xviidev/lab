import { expect, test } from "vitest";
import {
  createStoryboard,
  createStoryboardDirection,
  createStoryboardProductStyle,
} from "@evetry/core/storyboard";
import { changeStoryboardProduct } from "./storyboard-products";

function draft() {
  const value = createStoryboard();
  value.productIds = ["a", "b"];
  value.primaryShot = {
    visual: "Foto depan",
    focusProductId: "a",
    direction: {
      ...createStoryboardDirection(),
      productStyles: [
        createStoryboardProductStyle("a"),
        { ...createStoryboardProductStyle("b"), quantity: 2 },
      ],
    },
  };
  value.frames[0].focusProductId = "a";
  value.frames[0].direction = structuredClone(value.primaryShot.direction);
  return value;
}

test("replacing a source keeps order and unrelated styling while resetting the changed product", () => {
  const original = draft();
  const change = changeStoryboardProduct(original, "a", "c");
  expect(change.productIds).toEqual(["c", "b"]);
  expect(change.primaryShot?.focusProductId).toBe("c");
  expect(change.primaryShot?.direction?.productStyles).toEqual([
    original.primaryShot!.direction!.productStyles[1],
  ]);
  expect(change.frames?.[0].focusProductId).toBe("c");
  expect(change.frames?.map((frame) => frame.motion)).toEqual(
    original.frames.map((frame) => frame.motion),
  );
  expect(original.productIds).toEqual(["a", "b"]);
});

test("removing a product clears dangling focus and styling references from photo and clips", () => {
  const change = changeStoryboardProduct(draft(), "a", null);
  expect(change.productIds).toEqual(["b"]);
  expect(change.primaryShot?.focusProductId).toBeNull();
  expect(change.frames?.[0].focusProductId).toBeNull();
  expect(
    change.frames?.[0].direction?.productStyles.map((style) => style.productId),
  ).toEqual(["b"]);
});

test("the same product retains styling and duplicates are rejected", () => {
  expect(changeStoryboardProduct(draft(), "a", "a")).toEqual({});
  expect(() => changeStoryboardProduct(draft(), "a", "b")).toThrow(
    "sudah dipilih",
  );
});
