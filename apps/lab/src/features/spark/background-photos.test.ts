import { storyboardRoomHeightSchema } from "@evetry/core/storyboard";
import { existsSync } from "node:fs";
import { expect, test } from "vitest";
import { SPARK_BACKGROUND_PHOTOS } from "./background-photos";

test("all selectable app backgrounds have unique IDs, valid room heights, and existing public files", () => {
  expect(new Set(SPARK_BACKGROUND_PHOTOS.map((photo) => photo.id)).size).toBe(
    SPARK_BACKGROUND_PHOTOS.length,
  );
  for (const photo of SPARK_BACKGROUND_PHOTOS) {
    expect(photo.src).toMatch(/^\/bg\/[\w.-]+\.(?:jpe?g|png|webp)$/);
    expect(storyboardRoomHeightSchema.safeParse(photo.roomHeight).success).toBe(
      true,
    );
    expect(
      existsSync(new URL(`../../../public${photo.src}`, import.meta.url)),
    ).toBe(true);
  }
});
