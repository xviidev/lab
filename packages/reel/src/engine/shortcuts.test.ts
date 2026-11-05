import { expect, test } from "vitest";
import { reelShortcut } from "./shortcuts";
const event = {
  key: "s",
  ctrlKey: false,
  metaKey: false,
  shiftKey: false,
  altKey: false,
};
test("shortcuts distinguish edit actions from browser and platform modifiers", () => {
  expect(reelShortcut(event)).toBe("split");
  expect(reelShortcut({ ...event, key: " " })).toBe("play");
  expect(reelShortcut({ ...event, key: "ArrowRight" })).toBe("next");
  expect(reelShortcut({ ...event, key: "z", metaKey: true })).toBe("undo");
  expect(
    reelShortcut({ ...event, key: "Z", ctrlKey: true, shiftKey: true }),
  ).toBe("redo");
  expect(reelShortcut({ ...event, ctrlKey: true })).toBeNull();
  expect(reelShortcut({ ...event, altKey: true })).toBeNull();
});
