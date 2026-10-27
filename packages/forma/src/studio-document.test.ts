import assert from "node:assert/strict";
import { test } from "vitest";
import {
  applyStudioPageDraft,
  formatProductPageCounter,
  getDesignTextFontStyle,
  numberStudioPages,
} from "./studio-document";
import type { BannerPage, BannerDesignObject } from "./studio-types";
import {
  createPageDraft,
  createLibraryFillDraft,
  readSource,
} from "./panels/template-input-values";

const page = (
  id: string,
  type: BannerPage["type"] = "product",
): BannerPage => ({
  id,
  type,
  templateId: "starter-product-page",
  label: "Original",
  title: "Original",
  image: "/photo.png",
  code: "",
  pageNumber: 1,
  totalPages: 1,
  backgroundColor: "#ffffff",
  highlightColor: "#171717",
  zoom: 1,
  offsetX: 0,
  offsetY: 0,
});

test("product numbering counts products independently of covers and document order", () => {
  const pages = numberStudioPages([
    page("a"),
    page("cover", "cover"),
    page("b"),
    page("second-cover", "cover"),
    page("c"),
  ]);
  assert.deepEqual(
    pages.map((item) => item.pageNumber),
    [1, 2, 3, 4, 5],
  );
  assert.deepEqual(
    pages.map((item) => item.productPageNumber),
    [1, undefined, 2, undefined, 3],
  );
  assert.equal(formatProductPageCounter(pages[0]), "PRODUK 01 / 03");
  assert.equal(formatProductPageCounter(pages[4]), "PRODUK 03 / 03");
  assert.equal(
    formatProductPageCounter(numberStudioPages([page("only")])[0]),
    "PRODUK 01 / 01",
  );
  assert.equal(
    formatProductPageCounter(numberStudioPages([page("c"), page("a")])[0]),
    "PRODUK 01 / 02",
  );
});

test("clearing a title or photo stays cleared instead of restoring the old value", () => {
  const original = {
    ...page("a"),
    product: {
      id: "product",
      name: "Original",
      image: "/photo.png",
      minPrice: 1,
      maxPrice: 1,
    },
  };
  const updated = applyStudioPageDraft(original, { title: "", image: "" });
  assert.equal(updated.title, "");
  assert.equal(updated.image, "");
  assert.ok(updated.product);
  assert.equal(updated.product.name, "Original");
  assert.equal(updated.product.image, "/photo.png");
  assert.equal(updated.label, "Original");
  assert.equal(original.title, "Original");
});

test("local photos take priority while absent edits preserve document values", () => {
  assert.equal(
    applyStudioPageDraft(page("a"), { image: "/draft.png" }, "blob:local")
      .image,
    "blob:local",
  );
  assert.equal(applyStudioPageDraft(page("a"), {}).image, "/photo.png");
  assert.equal(applyStudioPageDraft(page("a"), {}).title, "Original");
});

test("template data slots can combine collections and products without changing page content", () => {
  const product = {
    id: "p",
    name: "Produk",
    image: "/product.png",
    minPrice: 100,
    maxPrice: 100,
  };
  const collection = { id: "c", title: "Koleksi", products: [product] };
  const original = { ...page("a", "cover"), data: { primary: product } };
  const draft = createPageDraft(original, {
    "page.data.collection": collection,
    "page.data.products": [product],
  });
  const updated = applyStudioPageDraft(original, draft);
  assert.equal(readSource(updated, "page.data.primary"), product);
  assert.equal(readSource(updated, "data.collection"), collection);
  assert.deepEqual(readSource(updated, "data.products"), [product]);
  assert.equal(updated.title, original.title);
  assert.equal(updated.image, original.image);
  assert.equal(readSource(original, "data.collection"), undefined);
  const cleared = applyStudioPageDraft(
    updated,
    createPageDraft(updated, { "page.data.products": [] }),
  );
  assert.deepEqual(readSource(cleared, "data.products"), []);
  assert.equal(readSource(cleared, "data.collection"), collection);
});

test("normal, bold, numeric weights and italics are combined without discarding font weight", () => {
  const object: BannerDesignObject = {
    id: "text",
    name: "Text",
    type: "text",
    x: 0,
    y: 0,
    width: 100,
    height: 100,
  };
  assert.equal(getDesignTextFontStyle(object), "600");
  assert.equal(
    getDesignTextFontStyle({ ...object, fontWeight: "normal" }),
    "normal",
  );
  assert.equal(
    getDesignTextFontStyle({
      ...object,
      fontWeight: "bold",
      fontStyle: "normal",
    }),
    "bold",
  );
  assert.equal(
    getDesignTextFontStyle({
      ...object,
      fontWeight: "bold",
      fontStyle: "italic",
    }),
    "italic bold",
  );
  assert.equal(
    getDesignTextFontStyle({
      ...object,
      fontWeight: "500",
      fontStyle: "italic",
    }),
    "italic 500",
  );
});

test("library fill preserves layout and curated products, including leading zero codes", () => {
  const original = {
    ...page("cover", "cover"),
    code: "old",
    templateValues: { coverSectionTitle: "Pilihan saya", coverProducts: [] },
  };
  const collection = {
    id: "collection",
    title: "Koleksi baru",
    featuredImage: "/new.png",
    products: [],
  };
  const updated = applyStudioPageDraft(
    original,
    createLibraryFillDraft(original, "page.collection", collection, "0012"),
  );
  assert.equal(updated.title, collection.title);
  assert.equal(updated.image, collection.featuredImage);
  assert.equal(updated.code, "0012");
  assert.deepEqual(updated.collection, collection);
  assert.deepEqual(updated.templateValues, original.templateValues);
  assert.equal(updated.templateId, original.templateId);
  assert.equal(original.title, "Original");
  assert.equal(original.code, "old");
});

test("library fill preserves zero codes and clears stale codes when absent", () => {
  const original = { ...page("product"), code: "old" };
  const product = {
    id: "p",
    name: "Produk baru",
    image: "/new.png",
    minPrice: 100,
    maxPrice: 200,
  };
  const withCode = applyStudioPageDraft(
    original,
    createLibraryFillDraft(original, "page.product", product, 0),
  );
  assert.equal(withCode.code, "0");
  assert.equal(withCode.title, product.name);
  assert.equal(withCode.image, product.image);
  assert.deepEqual(withCode.product, product);
  const withoutCode = applyStudioPageDraft(
    withCode,
    createLibraryFillDraft(withCode, "page.product", product),
  );
  assert.equal(withoutCode.code, "");
});
