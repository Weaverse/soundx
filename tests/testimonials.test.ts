import assert from "node:assert/strict";
import { test } from "node:test";
import type {
  WeaverseNextComponentData,
  WeaverseNextLoaderData,
} from "@weaverse/hydrogen/next";
import { createWeaverseNextServerClient } from "@weaverse/hydrogen/next/server";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { WeaversePage } from "../src/lib/weaverse/page";
import { SECTION_SCHEMAS } from "../src/lib/weaverse/section-schemas";
import {
  resolveActiveTestimonial,
  resolveTestimonial,
} from "../src/sections/testimonials/content";
import {
  TESTIMONIAL_TYPES,
  testimonialsHeadingSchema,
} from "../src/sections/testimonials/schema";

async function preview() {
  let data = await createWeaverseNextServerClient({
    components: SECTION_SCHEMAS.map((schema) => ({
      schema,
      default: () => null,
    })),
    projectId: "testimonials-test",
    requestContext: {
      isPreviewMode: true,
      sectionType: TESTIMONIAL_TYPES.root,
    },
    fetch: async () => {
      throw new Error("Section previews use the registered preset");
    },
  }).loadPage();
  assert.ok(data);
  let root = data.page.items.find(
    ({ type }) => type === TESTIMONIAL_TYPES.root,
  );
  assert.ok(root);
  let blocks = (root.children ?? []).map(({ id }) => {
    let item = data.page.items.find((block) => block.id === id);
    assert.ok(item);
    return item;
  });
  let [heading, man, product, woman] = blocks;
  assert.ok(heading && man && product && woman);
  return { data, root, heading, man, product, woman };
}

function render(data: WeaverseNextLoaderData) {
  return renderToStaticMarkup(
    createElement(
      AppRouterContext.Provider,
      {
        value: {
          back() {},
          forward() {},
          refresh() {},
          push() {},
          replace() {},
          prefetch() {},
          bfcacheId: "test",
        },
      },
      createElement(WeaversePage, { data, projectId: "testimonials-test" }),
    ),
  );
}

function identity(block: WeaverseNextComponentData) {
  return `data-wv-id="${block.id}" data-wv-type="${block.type}"`;
}

function storefront(data: WeaverseNextLoaderData) {
  data.configs = {
    ...data.configs,
    isDesignMode: false,
    isPreviewMode: false,
    sectionType: "",
  };
  data.page.id = "saved-testimonials";
}

test("SDK preview materializes one flat preset and applies each layout's preview default", async () => {
  let { data, root, heading, man, product, woman } = await preview();
  assert.equal(testimonialsHeadingSchema.limit, 1);
  assert.equal(heading.type, TESTIMONIAL_TYPES.heading);
  assert.deepEqual(
    [man, product, woman].map(({ type, data }) => [type, data]),
    ["man", "product", "woman"].map((previewKey) => [
      TESTIMONIAL_TYPES.item,
      { previewKey },
    ]),
  );

  let html = render(data);
  assert.ok(html.includes(identity(root)));
  assert.ok(html.includes(identity(woman)));
  assert.ok(!html.includes(identity(heading)));
  assert.match(html, /accordion(?:\/|%2F)headphones\.png/);
  assert.match(html, /Headphones<\/figcaption>/);
  assert.match(html, /From recycled materials to replaceable ear cushions/);
  assert.match(html, /aria-label="5 out of 5 stars"/);
  assert.match(html, /disabled="" aria-label="Next testimonial"/);

  root.data = { layout: "carousel" };
  html = render(data);
  for (let block of [heading, man, product, woman]) {
    assert.ok(html.includes(identity(block)));
  }
  assert.match(html, /text-heading-h4[^>]*>Customer experiences<\/h2>/);
  assert.match(html, /--testimonial-offset:-1/);
  assert.ok(html.indexOf(identity(man)) < html.indexOf(identity(product)));
  assert.ok(html.indexOf(identity(product)) < html.indexOf(identity(woman)));
  assert.match(html, /image-with-text(?:\/|%2F)headphones-closeup\.png/);
  assert.match(html, /testimonials(?:\/|%2F)man-square\.png/);
  assert.match(html, /testimonials(?:\/|%2F)woman-square\.png/);
  assert.doesNotMatch(html, /disabled=""|Headphones<\/figcaption>/);

  storefront(data);
  assert.ok(!render(data).includes(identity(root)));
  data.configs = { ...data.configs, isDesignMode: true };
  assert.match(render(data), /Andrew Beaty/);
});

test("Contact responsive styling only applies to an opted-in split", async () => {
  let { data, root } = await preview();
  assert.doesNotMatch(render(data), /data-testimonials-profile/);
  root.data = { layout: "split", responsiveProfile: "contact" };
  assert.match(render(data), /data-testimonials-profile="contact"/);
  root.data = { layout: "carousel", responsiveProfile: "contact" };
  assert.doesNotMatch(render(data), /data-testimonials-profile/);
});

test("authored quote controls eligibility, with optional fields and selectable Studio drafts", async () => {
  let { data, root, heading, man, product, woman } = await preview();
  root.data = { layout: "carousel" };
  heading.data = { content: "Customer stories", headingLevel: "h3" };
  product.data = { ...product.data, quote: "  An authored quote.  " };
  man.data = { ...man.data, author: "Draft author" };
  woman.__hidden = true;
  let fresh = { id: "blank-testimonial", type: TESTIMONIAL_TYPES.item };
  data.page.items.push(fresh);
  root.children?.push({ id: fresh.id, type: fresh.type });

  let html = render(data);
  assert.ok(html.includes(identity(fresh)));
  assert.ok(html.includes(identity(man)));
  assert.ok(html.includes(identity(product)));
  assert.ok(!html.includes(identity(woman)));
  assert.match(html, /Add a quote to this testimonial/);
  assert.match(html, /text-heading-h3[^>]*>Customer stories<\/h3>/);
  assert.match(html, />An authored quote\.<\/blockquote>/);
  assert.doesNotMatch(
    html,
    /Draft author|Andrew Beaty|out of 5 stars|(?:testimonials|accordion|image-with-text)(?:\/|%2F)[^"]*\.png|Previous testimonial|Next testimonial/,
  );

  storefront(data);
  html = render(data);
  assert.ok(html.includes(identity(product)));
  assert.ok(!html.includes(identity(fresh)));
  assert.ok(!html.includes(identity(man)));
  assert.doesNotMatch(html, /Add a quote|Andrew Beaty/);
});

test("storefront honors authored order, hidden and missing links, and explicit empty children", async () => {
  let { data, root, heading, man, product, woman } = await preview();
  storefront(data);
  man.data = {
    quote: "First quote",
    image: { url: "/authored.png", altText: "Photo" },
  };
  product.data = { quote: "Second quote", author: "Customer", rating: 3 };
  woman.data = { quote: "Hidden quote" };
  woman.__hidden = true;
  root.children = [heading, { id: "missing-child" }, woman, product, man].map(
    ({ id }) => ({ id }),
  );

  let html = render(data);
  assert.ok(html.includes(identity(product)));
  assert.match(html, /Second quote|Customer/);
  assert.match(html, /aria-label="3 out of 5 stars"/);
  assert.match(html, /disabled="" aria-label="Previous testimonial"/);
  assert.doesNotMatch(html, /Hidden quote|missing-child|Customer experiences/);

  root.children = [heading, man, product].map(({ id }) => ({ id }));
  html = render(data);
  assert.ok(html.includes(identity(man)));
  assert.match(html, /alt="Photo"[^>]*src="[^"]*(?:\/|%2F)authored\.png/);
  assert.doesNotMatch(html, /Second quote|out of 5 stars/);

  root.childIds = [man.id, product.id];
  root.children = [{ id: heading.id }];
  assert.ok(!render(data).includes(identity(root)));

  root.children = [];
  assert.ok(!render(data).includes(identity(root)));
});

test("authored text equal to the fixture still has only its authored fields", () => {
  let fields = {
    id: "product",
    previewKey: "product",
    quote:
      "Designed to amplify your listening experience and tone down our environmental impact.",
  };
  let entry = resolveTestimonial(fields, "carousel", true);
  assert.ok(entry);
  assert.equal(entry.quote, fields.quote);
  assert.equal(entry.image, undefined);
  assert.equal(entry.author, "");
  assert.equal(entry.rating, 0);
  assert.equal(
    resolveTestimonial(
      { id: "product", previewKey: "product", imageLabelColor: "#123456" },
      "carousel",
      true,
    ),
    undefined,
  );
});

test("active ID follows keyed layout defaults until selected and falls back to the first eligible ID", () => {
  let ids = ["man", "product", "woman"];
  assert.equal(resolveActiveTestimonial(ids, undefined, "woman"), "woman");
  assert.equal(resolveActiveTestimonial(ids, undefined, "product"), "product");
  assert.equal(
    resolveActiveTestimonial(["woman", "product", "man"], "man", "product"),
    "man",
  );
  assert.equal(
    resolveActiveTestimonial(["woman", "product"], "man", "product"),
    "woman",
  );
  assert.equal(resolveActiveTestimonial([], "man", "product"), undefined);
  assert.equal(resolveActiveTestimonial(ids, null, "woman"), "man");
});
