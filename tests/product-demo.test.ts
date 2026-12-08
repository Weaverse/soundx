import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { test } from "node:test";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { WEAVERSE_COMPONENTS } from "../src/lib/weaverse/components";
import { WeaversePage } from "../src/lib/weaverse/page";
import { SECTION_SCHEMAS } from "../src/lib/weaverse/section-schemas";
import type { ProductDataContext } from "../src/sections/main-product/context";
import { PRODUCT_DEMO_SCHEMAS } from "../src/sections/product-demo/schema";
import {
  createQuietformDemoPage,
  DEMO_FIXTURE_PROJECT,
  QUIETFORM_DEMO_CONTEXT,
} from "./fixtures/product-demo";

test("Product Demo uses the saved SDK tree, stable slots, and real storefront data", async () => {
  let data = await createQuietformDemoPage();
  let demo = data.page.items.find(({ type }) => type === "product-demo");
  let root = data.page.items.find(({ id }) => id === data.page.rootId);
  let strip = data.page.items.find(
    ({ type }) => type === "product-demo--specs-strip",
  );
  let [row1, row2] = data.page.items.filter(
    ({ type }) => type === "product-demo--editorial-row",
  );
  let features = data.page.items.find(
    ({ type }) => type === "product-demo--features",
  );
  let lifestyle = data.page.items.find(
    ({ type }) => type === "product-demo--lifestyle",
  );
  assert.ok(
    demo?.children &&
      root?.children &&
      strip?.children &&
      row1 &&
      row2 &&
      features &&
      lifestyle,
  );

  for (let schema of PRODUCT_DEMO_SCHEMAS) {
    assert.equal(
      SECTION_SCHEMAS.find(({ type }) => type === schema.type),
      schema,
    );
    assert.equal(
      WEAVERSE_COMPONENTS.find((entry) => entry.schema.type === schema.type)
        ?.schema,
      schema,
    );
  }
  let find = (id: string) => data.page.items.find((item) => item.id === id);
  assert.deepEqual(
    root.children.map(({ id }) => find(id)?.type),
    ["main-product", "product-demo"],
  );
  assert.deepEqual(
    demo.children.map(({ id }) => find(id)?.type),
    [
      "product-demo--hero",
      "product-demo--editorial-row",
      "product-demo--editorial-row",
      "product-demo--specs-strip",
      "product-demo--features",
      "product-demo--lifestyle",
    ],
  );
  assert.deepEqual(
    strip.children.map(({ id }) => find(id)?.data?.specKey),
    ["playtime", "driver_size", "microphone_count", "weight"],
  );
  let [playtime, driver, microphone, weight] = strip.children.map(({ id }) =>
    find(id),
  );
  assert.ok(playtime && driver && microphone && weight);

  function render(
    dataContext: ProductDataContext = QUIETFORM_DEMO_CONTEXT,
    editor: boolean | "preview" = false,
  ) {
    let saved = structuredClone(data);
    saved.configs = {
      ...saved.configs,
      isDesignMode: editor === true,
      isPreviewMode: editor === "preview",
    };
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
        createElement(WeaversePage, {
          data: saved,
          projectId: DEMO_FIXTURE_PROJECT,
          dataContext,
        }),
      ),
    );
  }
  let { product, specifications, demo: fixtureDemo } = QUIETFORM_DEMO_CONTEXT;
  assert.ok(fixtureDemo);
  let story = {
    ...fixtureDemo,
    featuresHeading: "Quietform features from Shopify",
    momentsHeading: "Quietform moments from Shopify",
  };
  delete lifestyle.data?.overlayOpacity;
  playtime.data = { ...playtime.data, label: "  " };
  let populated = render({ ...QUIETFORM_DEMO_CONTEXT, demo: story });
  assert.match(
    populated,
    new RegExp(
      `<section[^>]*data-wv-id="${demo.id}"[^>]*><div class="soundx-product-demo-inner">`,
    ),
  );
  assert.match(populated, /<h2[^>]*>Engineered for Silence/);
  assert.match(populated, /<h2[^>]*>Quietform features from Shopify<\/h2>/);
  assert.match(populated, /<h2[^>]*>Quietform moments from Shopify<\/h2>/);
  let leaf = (value: string, formatted = false) => ({
    type: "text" as const,
    value,
    bold: formatted,
    italic: formatted,
  });
  let rich = render({
    product,
    demo: {
      ...story,
      rows: {
        row1: {
          ...story.rows.row1,
          copy: [
            {
              type: "paragraph",
              children: [
                leaf("Listen <closely>", true),
                {
                  type: "link",
                  href: "/pages/about",
                  children: [leaf("Learn more")],
                },
              ],
            },
            { type: "heading", tag: "h4", children: [leaf("Listening tips")] },
            { type: "list", ordered: true, items: [[leaf("Tune in")]] },
          ],
        },
        row2: { title: "Heading without copy" },
      },
    },
  });
  assert.match(
    rich,
    /<p class="soundx-demo-copy"><strong><em>Listen &lt;closely&gt;<\/em><\/strong><a href="\/pages\/about">Learn more<\/a><\/p><h4[^>]*>Listening tips<\/h4><ol[^>]*><li>Tune in<\/li><\/ol>/,
  );
  assert.match(rich, /Heading without copy<\/h3><\/div>/);
  assert.match(
    populated,
    /data-slot="row1"[^>]*>\s*<div class="soundx-demo-editorial-media".*?Noise Cancellation Technology/,
  );
  assert.match(
    populated,
    /data-slot="row2"[^>]*>\s*<div class="soundx-demo-editorial-text".*?Sound Quality &amp; Hi-Res Audio.*?soundx-demo-editorial-media/,
  );
  assert.match(
    populated,
    /<dl>.*<dt>Battery life<\/dt><dd>44 hours<\/dd>.*<dd>42 mm<\/dd>.*248 g.*<\/dl>/,
  );
  assert.match(populated, /<dt>Microphone count<\/dt><dd>0<\/dd>/);
  assert.equal((populated.match(/object-position:/g) ?? []).length, 2);
  assert.match(
    populated,
    /data-slot="row1"[^>]*><div class="soundx-demo-editorial-media"><img[^>]*style="object-position:right top"/,
  );
  assert.match(
    populated,
    /data-slot="row2"[^>]*>.*?soundx-demo-editorial-media"><img[^>]*style="object-position:center"/,
  );
  assert.equal(
    (populated.match(/class="soundx-demo-feature"/g) ?? []).length,
    6,
  );
  assert.equal(
    (
      populated.match(
        /class="soundx-demo-scenario" data-vertical="bottom" data-horizontal="left" style="--demo-overlay-opacity:16%">/g,
      ) ?? []
    ).length,
    3,
  );
  assert.match(populated, /class="soundx-demo-strip"><dl>/);
  assert.match(populated, /class="soundx-demo-scenario-content">/);

  let specsMarkup = (markup: string) =>
    markup.match(/<dl>.*?<\/dl>/)?.[0] ?? "";
  let [group] = specifications ?? [];
  assert.ok(group);
  let micSpec = {
    id: "mic",
    key: "microphone_count",
    label: "Microphones",
    value: "2.5",
  };
  let savedSpecs = [{ ...group, items: [...group.items, micSpec] }];
  playtime.data = { ...playtime.data, label: "  Listening time  " };
  driver.data = { ...driver.data, label: "  " };
  microphone.data = { ...microphone.data, label: "Mics" };
  assert.match(
    specsMarkup(render({ product, specifications: savedSpecs })),
    /<dt>Listening time<\/dt><dd>44 hours<\/dd>.*<dt>Driver size<\/dt><dd>42 mm<\/dd>.*<dt>Mics<\/dt><dd>0<\/dd>/,
  );
  micSpec.value = "2";
  assert.match(
    specsMarkup(render({ product, specifications: savedSpecs })),
    /<dt>Mics<\/dt><dd>2<\/dd>/,
  );
  for (let [value, displayed] of [
    ["50 mm beryllium-coated", "50 mm"],
    ["45 mm full-range", "45 mm"],
    ["  42 MM  Dynamic  ", "42 mm"],
    ["40–50 mm dynamic"],
    ["40 mm / 50 mm dynamic"],
    ["50 mm × 2"],
    ["50 mm ＋ 1 in"],
    ["≥50 mm dynamic"],
    ["~50 mm dynamic"],
    ["50.5 mm dynamic"],
    ["50 mm dynamic 2"],
    ["50 mm planar"],
  ]) {
    let markup = render({
      product,
      specifications: [
        {
          ...group,
          items: group.items.map((item) =>
            item.key === "driver_size" ? { ...item, value } : item,
          ),
        },
      ],
    });
    assert.ok(
      specsMarkup(markup).includes(
        `<dt>Driver size</dt><dd>${displayed ?? value}</dd>`,
      ),
      `Specs Strip display for ${JSON.stringify(value)}`,
    );
    assert.ok(
      markup.includes(`<th scope="row">Driver size</th><td>${value}</td>`),
      `Main Product Specifications display for ${JSON.stringify(value)}`,
    );
  }
  for (let mode of [false, "preview", true] as const) {
    let noSpecs = specsMarkup(render({ product }, mode));
    assert.equal((noSpecs.match(/<dd>0<\/dd>/g) ?? []).length, 4);
    assert.match(noSpecs, /<dt>Listening time<\/dt><dd>0<\/dd>/);
    assert.match(noSpecs, /<dt>Driver size<\/dt><dd>0<\/dd>/);
  }

  let stripChildren = strip.children;
  strip.children = [...stripChildren].reverse();
  playtime.data.__hidden = true;
  driver.deletedAt = "2026-12-07T00:00:00.000Z";
  let remaining = specsMarkup(render({ product }));
  assert.match(
    remaining,
    /<dt>Weight<\/dt><dd>0<\/dd>.*<dt>Mics<\/dt><dd>0<\/dd>/,
  );
  assert.doesNotMatch(remaining, /Listening time|Driver size/);
  microphone.data.__hidden = true;
  weight.data = { ...weight.data, __hidden: true };
  assert.doesNotMatch(render(), /data-wv-type="product-demo--specs-strip"/);
  assert.match(
    render({ product }, true),
    /data-wv-type="product-demo--specs-strip"[^>]*><dl><\/dl><p class="soundx-demo-empty">Specs Strip/,
  );
  delete playtime.data.__hidden;
  delete driver.deletedAt;
  delete microphone.data.__hidden;
  delete weight.data.__hidden;
  strip.children = stripChildren;

  let renderHero = (context: ProductDataContext) =>
    render(context).match(
      /<header[^>]*soundx-demo-hero[^>]*>.*?<\/header>/,
    )?.[0] ?? "";
  assert.match(
    renderHero({ product, demo: { ...story, headline: undefined } }),
    /Sonic Quietform.*A closer look/,
  );
  assert.match(
    renderHero({ product, demo: { ...story, subheading: undefined } }),
    /Engineered for Silence.*Quietform editorial summary from Shopify/,
  );

  features.data = { ...features.data, heading: "Inside the Design" };
  lifestyle.data = { ...lifestyle.data, heading: "Saved lifestyle heading" };
  let withOverrides = () => render({ ...QUIETFORM_DEMO_CONTEXT, demo: story });
  assert.match(withOverrides(), /<h2[^>]*>Inside the Design<\/h2>/);
  assert.match(withOverrides(), /<h2[^>]*>Saved lifestyle heading<\/h2>/);

  strip.data = { ...strip.data, backgroundColor: "#ece5de" };
  delete features.data.enableRadius;
  features.data.cornerRadius = 100;
  lifestyle.data.enableRadius = true;
  lifestyle.data.cornerRadius = 21;
  lifestyle.data.textColor = "#f8debf";
  lifestyle.data.contentPosition = "top right";
  lifestyle.data.overlayOpacity = 84;
  let customized = withOverrides();
  assert.match(
    customized,
    /class="soundx-demo-strip" style="background-color:#ece5de"><dl>/,
  );
  assert.match(
    customized,
    /class="soundx-demo-feature" style="border-radius:40px"/,
  );
  assert.equal(
    (
      customized.match(
        /data-vertical="top" data-horizontal="right" style="border-radius:21px;--demo-overlay-opacity:84%"/g,
      ) ?? []
    ).length,
    3,
  );
  assert.match(
    customized,
    /Saved lifestyle heading<\/h2><ul[^>]*>.*class="soundx-demo-scenario-content" style="color:#f8debf"/,
  );

  features.data.enableRadius = false;
  lifestyle.data.enableRadius = false;
  lifestyle.data.overlayOpacity = 0;
  let square = withOverrides();
  assert.match(square, /class="soundx-demo-feature" style="border-radius:0"/);
  assert.match(
    square,
    /data-horizontal="right" style="border-radius:0;--demo-overlay-opacity:0%"/,
  );
  features.data.enableRadius = true;
  lifestyle.data.enableRadius = true;
  assert.match(
    withOverrides(),
    /class="soundx-demo-feature" style="border-radius:40px"/,
  );
  assert.match(
    withOverrides(),
    /data-horizontal="right" style="border-radius:21px;--demo-overlay-opacity:0%"/,
  );

  strip.data.backgroundColor = "";
  features.data.cornerRadius = 0;
  lifestyle.data.cornerRadius = 0;
  lifestyle.data.textColor = "";
  lifestyle.data.contentPosition = "unknown center";
  lifestyle.data.overlayOpacity = Number.POSITIVE_INFINITY;
  let clearedAppearance = withOverrides();
  assert.match(clearedAppearance, /class="soundx-demo-strip"><dl>/);
  assert.match(clearedAppearance, /class="soundx-demo-feature">/);
  assert.match(
    clearedAppearance,
    /data-vertical="bottom" data-horizontal="center" style="--demo-overlay-opacity:16%">/,
  );
  assert.match(clearedAppearance, /class="soundx-demo-scenario-content">/);
  lifestyle.data.contentPosition = "center unknown";
  assert.match(
    withOverrides(),
    /data-vertical="center" data-horizontal="left" style="--demo-overlay-opacity:16%">/,
  );

  features.data.heading = "  ";
  lifestyle.data.heading = "";
  assert.match(
    withOverrides(),
    /<h2[^>]*>Quietform features from Shopify<\/h2>/,
  );
  assert.match(
    withOverrides(),
    /<h2[^>]*>Quietform moments from Shopify<\/h2>/,
  );
  let defaultHeadings = render({
    product,
    demo: { ...story, featuresHeading: undefined, momentsHeading: undefined },
  });
  assert.match(defaultHeadings, /<h2[^>]*>Inside the Design<\/h2>/);
  assert.match(defaultHeadings, /<h2[^>]*>Designed for Every Moment<\/h2>/);

  let missing = render({ product, specifications });
  let hero = missing.match(
    /<header[^>]*soundx-demo-hero[^>]*>.*?<\/header>/,
  )?.[0];
  assert.match(hero ?? "", /Sonic Quietform/);
  assert.doesNotMatch(hero ?? "", /Generic|Engineered for Silence/);
  assert.doesNotMatch(
    missing,
    /data-wv-type="product-demo--(?:editorial-row|features|lifestyle)"/,
  );
  assert.match(missing, /44 hours/);
  assert.match(
    render({ product }, true),
    new RegExp(`data-wv-id="${features.id}"`),
  );
  assert.doesNotMatch(render({ product }, true), /Engineered for Silence/);

  demo.children.reverse();
  row1.data = { ...row1.data, imageOrder: "last" };
  row2.data = { ...row2.data, headingLevel: "h4" };
  features.data = { ...features.data, __hidden: true };
  assert.match(
    render(),
    /product-demo--lifestyle.*data-slot="row2".*<h4[^>]*>Sound Quality.*data-slot="row1"[^>]*><div class="soundx-demo-editorial-text"/,
  );
  assert.doesNotMatch(render(), /data-wv-type="product-demo--features"/);

  // An explicit clear supersedes legacy childIds. Unknown ids also stay gone.
  strip.childIds = strip.children.map(({ id }) => id);
  strip.children = [];
  assert.doesNotMatch(render(), /data-wv-type="product-demo--specs-strip"/);
  assert.match(
    render({ product }, true),
    /data-wv-type="product-demo--specs-strip"[^>]*><p class="soundx-demo-empty">Specs Strip/,
  );
  demo.childIds = demo.children.map(({ id }) => id);
  demo.children = [{ id: "deleted-item-no-longer-in-payload" }];
  assert.doesNotMatch(render(), /data-wv-type="product-demo(?:--[^"]*)?"/);
  demo.children = [];
  assert.doesNotMatch(render(), /data-wv-type="product-demo(?:--[^"]*)?"/);
  assert.match(
    render({ product }, true),
    /data-wv-type="product-demo"[^>]*><div class="soundx-product-demo-inner"><p class="soundx-demo-empty">Product Description &amp; Demo/,
  );
  delete demo.children;
  assert.match(render(), /data-wv-type="product-demo--editorial-row"/);
});

test("Product Demo Shopify query validates and shares one gated specification read", () => {
  execFileSync(
    process.execPath,
    [new URL("./fixtures/product-demo-reader.mjs", import.meta.url).pathname],
    { stdio: "pipe" },
  );
});
