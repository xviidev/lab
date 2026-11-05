import { expect, test } from "vitest";
import { proxyDimensions } from "./proxy-conversion";

test("proxy dimensions preserve orientation and fit the bounded even-sized encoder canvas", () => {
  expect(proxyDimensions(3840, 2160)).toEqual({ width: 960, height: 540 });
  expect(proxyDimensions(2160, 3840)).toEqual({ width: 540, height: 960 });
  expect(proxyDimensions(320, 180)).toEqual({ width: 320, height: 180 });
  expect(proxyDimensions(8192, 1)).toEqual({ width: 960, height: 2 });
});
