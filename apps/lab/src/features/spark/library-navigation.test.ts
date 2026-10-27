import { expect, test } from "vitest";
import {
  shouldBlockProductNavigation,
  sparkReturnPath,
  sparkWorkspacePath,
} from "./library-navigation";

test("only Spark workflow routes can be used as the library return destination", () => {
  expect(sparkReturnPath("/spark/mix-match/")).toBe("/spark/mix-match");
  expect(sparkReturnPath("/spark")).toBe("/spark");
  for (const value of [
    "https://example.com",
    "//example.com",
    "/forma",
    "/spark/pustaka/baru",
    "/spark/video-afiliasi",
    "/spark/prompt-bebas",
    null,
  ])
    expect(sparkReturnPath(value)).toBeUndefined();
});

test("library and project panels preserve the active workflow and reject invalid background routes", () => {
  expect(
    sparkWorkspacePath("/spark/pustaka/p1", "/spark/mix-match", "/spark"),
  ).toBe("/spark/mix-match");
  expect(
    sparkWorkspacePath("/spark/proyek", undefined, "/spark/foto-produk"),
  ).toBe("/spark/foto-produk");
  expect(
    sparkWorkspacePath("/spark/pustaka", undefined, "/spark/atribut-json"),
  ).toBe("/spark/atribut-json");
  expect(
    sparkWorkspacePath(
      "/spark/pustaka/baru",
      "https://example.com",
      "/spark/pustaka",
    ),
  ).toBe("/spark");
  expect(
    sparkWorkspacePath("/spark/storyboard", "/spark/mix-match", "/spark"),
  ).toBe("/spark/storyboard");
});

test("leaving a dirty product editor is guarded while first-save URL updates remain safe", () => {
  const editor = { pathname: "/spark/pustaka/baru", project: "one" };
  const list = { pathname: "/spark/pustaka", project: "one" };
  expect(shouldBlockProductNavigation(true, editor, list)).toBe(true);
  expect(shouldBlockProductNavigation(false, editor, list)).toBe(false);
  expect(
    shouldBlockProductNavigation(true, editor, { ...editor, project: "two" }),
  ).toBe(true);
  expect(
    shouldBlockProductNavigation(true, { pathname: editor.pathname }, editor),
  ).toBe(false);
  expect(shouldBlockProductNavigation(true, editor, editor)).toBe(false);
});
