import { mock } from "bun:test";
import assert from "node:assert/strict";
import { buildClientSchema, parse, validate } from "graphql";
import schema from "../../node_modules/@shopify/hydrogen/dist/storefront.schema.json";
import { createQuietformDemoPage, QUIETFORM_HANDLE } from "./product-demo";

let calls = [];
let queryErrors;
let missing = false;
let failDemo = false;
let product;
mock.module("server-only", () => ({}));
mock.module("../../src/lib/storefront/shopify/client", () => ({
  createShopifyReadClient: () => ({
    graphql: async (query, { variables }) => {
      assert.equal(variables.handle, QUIETFORM_HANDLE);
      if (query.includes("query SoundXProductDemo")) {
        calls.push(["demo"]);
        queryErrors = validate(
          buildClientSchema(schema, { assumeValid: true }),
          parse(query),
        );
        assert.match(
          query,
          /metafield\(namespace: "content", key: "product_story"\)/,
        );
        assert.match(query, /alt: field\(key: "alt_text"\)/);
        assert.match(
          query,
          /cropPosition: field\(key: "crop_position"\)\s*\{\s*type value\s*\}/,
        );
        assert.match(query, /icon: field\(key: "icon_key"\)/);
        assert.deepEqual(
          [...query.matchAll(/references\(first: (\d+)\)/g)].map(
            (match) => match[1],
          ),
          ["2", "9", "3"],
        );
        if (failDemo) throw new Error("Demo transport is unavailable");
        return {
          data: { product: missing ? { ...product, story: null } : product },
          errors: [{ message: "Fixture for partial Storefront errors" }],
        };
      }
      assert.match(query, /query FeaturedProductSpecifications\(/);
      calls.push(["specs", variables.includeIntro]);
      return {
        data: {
          product: {
            specifications: null,
            specificationsIntro: variables.includeIntro
              ? field(
                  "multi_line_text_field",
                  " Quietform technical specifications. ",
                )
              : undefined,
          },
        },
      };
    },
  }),
}));

let { loadProductDemoData } = await import(
  "../../src/lib/weaverse/product-demo-data"
);

function field(type, value) {
  return { type, value };
}
let single = (value) => field("single_line_text_field", value);
let multi = (value) => field("multi_line_text_field", value);
let metaobject = (type, fields) => ({
  __typename: "Metaobject",
  type,
  ...fields,
});
let ref = (reference) => ({ type: "metaobject_reference", reference });
let list = (...nodes) => ({
  type: "list.metaobject_reference",
  references: { nodes },
});
let image = (url, altText) => ({
  type: "file_reference",
  reference: { __typename: "MediaImage", image: { url, altText } },
});
let media = (url, altText, alt, cropPosition) =>
  ref(
    metaobject("soundx_media_asset", {
      alt,
      cropPosition,
      image: image(url, altText),
    }),
  );
let rich = (...children) =>
  field("rich_text_field", JSON.stringify({ type: "root", children }));
let text = (value, formatting = {}) => ({ type: "text", value, ...formatting });
let paragraph = (...children) => ({ type: "paragraph", children });
let link = (url, ...children) => ({ type: "link", url, children });

product = {
  summary: multi(" \r\n A real editorial summary. "),
  story: ref(
    metaobject("soundx_product_story", {
      headline: single(" Sound & Silence "),
      introduction: multi(" This <em>stays plain</em>.\r\nSecond line. "),
      featuresHeading: single(" Authored features "),
      momentsHeading: single(" Authored moments "),
      storyBlocks: list(
        null,
        metaobject("soundx_story_block", {
          heading: single(" Image right "),
          description: rich(
            paragraph(
              text("<em>literal</em>", { bold: true, italic: true }),
              link("javascript:alert(1)", text(" unsafe")),
              link("https://example.com/help", text("Learn more")),
              link("/\\example.com", text(" unsafe relative")),
            ),
            paragraph(text(" ")),
            { type: "heading", level: 4, children: [text("Heading")] },
            {
              type: "list",
              listType: "ordered",
              children: [{ type: "list-item", children: [text("Detail")] }],
            },
          ),
          highlightHeading: single(" A highlight "),
          highlightDescription: multi(" First line.\r\nSecond line. "),
          media: media(
            "https://cdn.shopify.com/s/files/1/example.png",
            "File alt",
            single("  Story alt  "),
            single("  RIGHT   top "),
          ),
        }),
      ),
      features: list(
        metaobject("soundx_story_feature", {
          id: "1",
          heading: single("Battery"),
          description: multi("Charge"),
          icon: single("battery"),
        }),
        metaobject("soundx_story_feature", {
          id: "2",
          heading: single("Sound"),
          description: multi("Listen"),
          icon: single("__proto__"),
        }),
        metaobject("soundx_story_feature", {
          id: "3",
          heading: single("Incomplete"),
          description: single("Wrong field type"),
        }),
      ),
      moments: list(
        metaobject("soundx_story_moment", {
          id: "1",
          heading: single("Commute"),
          description: multi(" Take music across town. "),
          media: media(
            "https://cdn.shopify.com/s/files/1/example.png",
            "Ignore file alt",
            single(""),
            single("top right"),
          ),
        }),
        metaobject("soundx_story_moment", {
          id: "2",
          heading: single("Invalid"),
          media: media("http://cdn.shopify.com/example.png", "Invalid"),
        }),
        metaobject("soundx_story_moment", {
          id: "3",
          heading: single("Desk"),
          media: media(
            "https://cdn.shopify.com/s/files/1/desk.png",
            "  File alt  ",
          ),
        }),
      ),
    }),
  ),
};

let data = await createQuietformDemoPage();
let mainSpecs = data.page.items.find(
  ({ type }) => type === "mp--specifications",
);
let strip = data.page.items.find(
  ({ type }) => type === "product-demo--specs-strip",
);
let demo = data.page.items.find(({ type }) => type === "product-demo");
assert.ok(mainSpecs && strip?.children && demo?.children);

let both = await loadProductDemoData(QUIETFORM_HANDLE, data);
assert.deepEqual(calls.splice(0), [["specs", true], ["demo"]]);
assert.deepEqual(queryErrors, []);
assert.equal(both.specificationsIntro, "Quietform technical specifications.");
assert.equal(both.demo.headline, "Sound & Silence");
assert.equal(both.demo.subheading, "This <em>stays plain</em>.\nSecond line.");
assert.equal(both.demo.summary, "A real editorial summary.");
assert.equal(both.demo.featuresHeading, "Authored features");
assert.equal(both.demo.momentsHeading, "Authored moments");
assert.equal(both.demo.rows.row1, undefined);
assert.equal(both.demo.rows.row2.title, "Image right");
assert.equal(both.demo.rows.row2.image.alt, "Story alt");
assert.equal(both.demo.rows.row2.image.cropPosition, "right top");
assert.equal(both.demo.rows.row2.insightTitle, "A highlight");
assert.equal(both.demo.rows.row2.insightBody, "First line.\nSecond line.");
assert.deepEqual(both.demo.rows.row2.copy, [
  {
    type: "paragraph",
    children: [
      { type: "text", value: "<em>literal</em>", bold: true, italic: true },
      { type: "text", value: " unsafe", bold: false, italic: false },
      {
        type: "link",
        href: "https://example.com/help",
        title: undefined,
        children: [
          { type: "text", value: "Learn more", bold: false, italic: false },
        ],
      },
      { type: "text", value: " unsafe relative", bold: false, italic: false },
    ],
  },
  {
    type: "heading",
    tag: "h4",
    children: [{ type: "text", value: "Heading", bold: false, italic: false }],
  },
  {
    type: "list",
    ordered: true,
    items: [[{ type: "text", value: "Detail", bold: false, italic: false }]],
  },
]);
assert.deepEqual(
  both.demo.features.map(({ icon }) => icon),
  ["battery-charging", undefined],
);
assert.deepEqual(
  both.demo.scenarios.map(({ title, image }) => [title, image.alt]),
  [
    ["Commute", ""],
    ["Desk", "File alt"],
  ],
);
assert.equal(both.demo.scenarios[0].caption, "Take music across town.");
assert.equal(both.demo.scenarios[0].image.cropPosition, undefined);

let editorialAsset =
  product.story.reference.storyBlocks.references.nodes[1].media.reference;
for (let [cropPosition, expected] of [
  [single("35% 62.5%"), "35% 62.5%"],
  [single("bottom left"), "bottom left"],
  [single("left right"), "center"],
  [single("125% 50%"), "center"],
  [single("center; display: none"), "center"],
  [multi("top left"), "center"],
  [undefined, "center"],
]) {
  editorialAsset.cropPosition = cropPosition;
  let result = await loadProductDemoData(QUIETFORM_HANDLE, data);
  assert.deepEqual(calls.splice(0), [["specs", true], ["demo"]]);
  assert.equal(result.demo.rows.row2.image.cropPosition, expected);
}

product.story.reference.storyBlocks.references.nodes[0] = metaobject(
  "soundx_story_block",
  {
    heading: single("Heading only"),
    description: field("rich_text_field", "{"),
    media: media("https://", "Invalid"),
  },
);
product.story.reference.storyBlocks.references.nodes[1].description = rich(
  paragraph(text("   ")),
);
let headingOnly = await loadProductDemoData(QUIETFORM_HANDLE, data);
assert.deepEqual(calls.splice(0), [["specs", true], ["demo"]]);
assert.equal(headingOnly.demo.rows.row1.title, "Heading only");
assert.equal(headingOnly.demo.rows.row1.copy, undefined);
assert.equal(headingOnly.demo.rows.row1.image, undefined);
assert.equal(headingOnly.demo.rows.row2.copy, undefined);

let blocks = product.story.reference.storyBlocks;
let secondRow = blocks.references.nodes[1];
secondRow.id = "gid://shopify/Metaobject/2";
blocks.value = JSON.stringify(["gid://shopify/Metaobject/1", secondRow.id]);
blocks.references.nodes = [secondRow];
let omittedRow = await loadProductDemoData(QUIETFORM_HANDLE, data);
assert.deepEqual(calls.splice(0), [["specs", true], ["demo"]]);
assert.equal(omittedRow.demo.rows.row1, undefined);
assert.equal(omittedRow.demo.rows.row2.title, "Image right");

mainSpecs.__hidden = true;
missing = true;
let stripOnly = await loadProductDemoData(QUIETFORM_HANDLE, data);
assert.deepEqual(calls.splice(0), [["specs", false], ["demo"]]);
assert.equal(stripOnly.specificationsIntro, undefined);
assert.equal(stripOnly.demo.headline, undefined);
assert.equal(stripOnly.demo.summary, "A real editorial summary.");
assert.deepEqual(stripOnly.demo.features, []);

strip.childIds = strip.children.map(({ id }) => id);
strip.children = [];
await loadProductDemoData(QUIETFORM_HANDLE, data);
assert.deepEqual(calls.splice(0), [["demo"]]);
strip.children = [{ id: "deleted-spec-item" }];
await loadProductDemoData(QUIETFORM_HANDLE, data);
assert.deepEqual(calls.splice(0), [["demo"]]);

demo.__hidden = true;
await loadProductDemoData(QUIETFORM_HANDLE, data);
assert.deepEqual(calls.splice(0), []);

mainSpecs.__hidden = false;
await loadProductDemoData(QUIETFORM_HANDLE, data);
assert.deepEqual(calls.splice(0), [["specs", true]]);

demo.__hidden = false;
failDemo = true;
let failure = await loadProductDemoData(QUIETFORM_HANDLE, data);
assert.deepEqual(calls.splice(0), [["specs", true], ["demo"]]);
assert.equal(failure.demo, undefined);
assert.equal(
  failure.specificationsIntro,
  "Quietform technical specifications.",
);
