import assert from "node:assert/strict";
import { test } from "node:test";
import type { WeaverseNextLoaderData } from "@weaverse/hydrogen/next";
import { createWeaverseNextServerClient } from "@weaverse/hydrogen/next/server";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { WeaversePage } from "../src/lib/weaverse/page";
import { SECTION_SCHEMAS } from "../src/lib/weaverse/section-schemas";
import {
  highlightBenefitSchema,
  schema,
} from "../src/sections/highlight/schema";

async function fixture() {
  let data = await createWeaverseNextServerClient({
    components: SECTION_SCHEMAS.map((schema) => ({
      schema,
      default: () => null,
    })),
    projectId: "highlight-test",
    requestContext: {
      searchParams: new URLSearchParams({
        isPreviewMode: "true",
        sectionType: "highlight",
      }),
    },
    fetch: async () => {
      throw new Error("Highlight preview should use local presets");
    },
  }).loadPage();
  assert.ok(data);
  let section = data.page.items.find(({ type }) => type === "highlight");
  assert.ok(section);
  let blocks = (section.children ?? []).map(({ id }) => {
    let block = data.page.items.find((item) => item.id === id);
    assert.ok(block);
    return block;
  });
  return { data, section, blocks };
}

function render(data: WeaverseNextLoaderData, preview = false) {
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
        projectId: "highlight-test",
        data: {
          ...data,
          page: {
            ...data.page,
            id: preview ? data.page.id : "saved-highlight-page",
          },
          configs: { ...data.configs, isPreviewMode: preview },
        },
      }),
    ),
  );
}

test("Highlight native preset renders independently authored blocks in order across layout changes", async () => {
  let { data, section, blocks } = await fixture();
  let [heading, label, ...cards] = blocks;
  let technology = cards.slice(0, 8);
  let benefits = cards.slice(8);
  assert.equal(section.data?.useContentBlocks, true);
  assert.equal(section.data?.layout, "technology-grid");
  assert.equal(heading.type, "highlight--heading");
  assert.equal(label.type, "highlight--label");
  assert.equal(heading.data?.headingLevel, "design-default");
  assert.ok(technology.every(({ type }) => type === "highlight-technology"));
  assert.ok(benefits.every(({ type }) => type === "highlight-benefit"));
  assert.deepEqual(
    technology.map(({ data }) => data?.logo),
    [
      "dolby-vision",
      "hdr10-plus",
      "heos",
      "8k",
      "8k",
      "heos",
      "hdr10-plus",
      "dolby-vision",
    ],
  );
  assert.deepEqual(
    benefits.map(({ data }) => data?.heading),
    ["Free Shipping", "1-Year Warranty", "Easy Returns", "24/7 Tech Support"],
  );
  assert.equal(new Set(blocks.map(({ id }) => id)).size, blocks.length);

  for (let layout of ["technology-grid", "benefit-cards"]) {
    section.data = { ...section.data, layout };
    let html = render(data, true);
    let layoutAttribute =
      layout === "benefit-cards" ? "benefits" : "technology";
    assert.ok(html.includes(`data-highlight-layout="${layoutAttribute}"`));
    assert.ok(html.includes(`<h2 data-wv-id="${heading.id}"`));
    assert.ok(html.includes(`<p data-wv-id="${label.id}"`));
    assert.match(
      html,
      /soundx-highlight-heading-default[^>]*>Our technologies<\/h2>/,
    );
    assert.match(html, /soundx-highlight-eyebrow[^>]*>Why Choose Us<\/p>/);
    let itemIds = [
      ...html.matchAll(/data-wv-id="([^"]+)"[^>]*data-highlight-item=/g),
    ];
    assert.deepEqual(
      itemIds.map(([, id]) => id),
      cards.map(({ id }) => id),
    );
  }
});

test("Highlight preserves legacy text and an explicit clear without restoring content or cards", async () => {
  let { data, section, blocks } = await fixture();
  let [heading, label, ...cards] = blocks;
  let benefits = cards.slice(8);
  section.children = benefits.map(({ id }) => ({ id }));
  section.data = {
    layout: "benefit-cards",
    heading: "Legacy title",
    eyebrow: "Legacy label",
  };
  let html = render(data);
  assert.match(html, />Legacy title<\/h2>/);
  assert.match(html, />Legacy label<\/p>/);
  assert.doesNotMatch(html, /data-highlight-item="technology"/);

  section.childIds = benefits.map(({ id }) => id);
  delete section.children;
  html = render(data);
  assert.match(html, /data-highlight-item="benefit"/);
  assert.doesNotMatch(html, /data-highlight-item="technology"/);

  section.data = { ...section.data, heading: "", eyebrow: "" };
  assert.doesNotMatch(
    render(data),
    /soundx-highlight-header|Our technologies|Why Choose Us/,
  );

  section.children = [
    { id: heading.id },
    { id: label.id },
    ...benefits.map(({ id }) => ({ id })),
  ];
  section.data = { ...section.data, useContentBlocks: true };
  heading.data = { ...heading.data, headingLevel: "h5" };
  html = render(data);
  assert.match(html, /<h5[^>]*text-heading-h5[^>]*>Our technologies<\/h5>/);
  assert.doesNotMatch(html, /soundx-highlight-heading-default/);
  assert.match(html, /Why Choose Us/);

  section.data = { ...section.data, useContentBlocks: false };
  assert.doesNotMatch(render(data), /Our technologies|Why Choose Us/);
  section.data = { ...section.data, useContentBlocks: true };
  section.childIds = section.children.map(({ id }) => id);
  section.children = [];
  assert.doesNotMatch(
    render(data),
    /Our technologies|Why Choose Us|data-highlight-item=/,
  );
});

function cardMarkup(html: string, id: string) {
  let start = html.indexOf(`<div data-wv-id="${id}"`);
  assert.ok(start >= 0);
  return html.slice(start, html.indexOf("</div>", start));
}

test("Highlight keeps legacy description edits and resolves two instances of the same logo independently", async () => {
  let { data, blocks } = await fixture();
  let first = blocks[2];
  let last = blocks[9];

  first.data = { ...first.data, description: "Legacy first tile" };
  last.data = {
    ...last.data,
    description: "Older last tile",
    dolbyVisionDescription: "Edited last tile",
  };
  let html = render(data);
  let firstCard = cardMarkup(html, first.id);
  let lastCard = cardMarkup(html, last.id);
  assert.match(firstCard, /Legacy first tile/);
  assert.match(lastCard, /Edited last tile/);
  assert.doesNotMatch(lastCard, /Older last tile/);
  let firstPanel = firstCard.match(/aria-controls="([^"]+)"/)?.[1];
  let lastPanel = lastCard.match(/aria-controls="([^"]+)"/)?.[1];
  assert.ok(firstPanel && lastPanel);
  assert.notEqual(firstPanel, lastPanel);

  first.data = { ...first.data, dolbyVisionDescription: "" };
  html = render(data);
  assert.doesNotMatch(
    cardMarkup(html, first.id),
    /<button|Legacy first tile|Enjoy Dolby/,
  );
  assert.match(cardMarkup(html, last.id), /Edited last tile/);

  first.data = { logo: "dolby-vision", description: "" };
  last.data = { logo: "dolby-vision" };
  html = render(data);
  assert.doesNotMatch(cardMarkup(html, first.id), /<button|Enjoy Dolby/);
  assert.match(
    cardMarkup(html, last.id),
    /Enjoy Dolby Vision content from a compatible source device and TV\./,
  );
});

test("Highlight keeps one preset and scopes marker controls to the Benefit", () => {
  assert.equal(highlightBenefitSchema.limit, 4);
  assert.equal(schema.presets?.layout, "technology-grid");
  assert.equal(schema.presets?.children?.length, 14);
  let inputs = highlightBenefitSchema.settings?.flatMap(
    (group) => group.inputs,
  );
  function visible(name: string, data?: Record<string, unknown>) {
    let condition = inputs?.find((input) => input.name === name)?.condition;
    assert.ok(typeof condition === "function");
    return condition(data);
  }
  assert.equal(
    inputs?.find((input) => input.name === "markerType")?.defaultValue,
    "icon",
  );
  assert.equal(visible("icon"), true);
  assert.equal(visible("cardLabel"), false);
  for (let markerType of ["icon", "text"]) {
    let settings = { markerType, icon: "custom" };
    assert.equal(visible("icon", settings), markerType === "icon");
    assert.equal(visible("customIcon", settings), markerType === "icon");
    assert.equal(visible("cardLabel", settings), markerType === "text");
    assert.equal(visible("clockHeading", { markerType, icon: "clock" }), true);
  }
});

function expectPrinciples(html: string, ids: string[]) {
  assert.match(html, /data-highlight-layout="principles"/);
  assert.doesNotMatch(
    html,
    /soundx-highlight-eyebrow|data-highlight-item="technology"/,
  );
  let cards = [...html.matchAll(/<article data-wv-id="([^"]+)"/g)];
  assert.deepEqual(
    cards.map(([, id]) => id),
    ids,
  );
  if (ids.length) {
    assert.ok(html.includes(`data-highlight-count="${ids.length}"`));
  } else {
    assert.doesNotMatch(html, /soundx-highlight-grid|data-highlight-count/);
  }
}

test("Principles follow visible IDs through reorder, removal, clear and insertion", async () => {
  let { data, section, blocks } = await fixture();
  let [heading, label, technology] = blocks;
  let [first, second, third, fourth] = blocks.slice(-4);
  section.data = { ...section.data, layout: "principle-cards" };
  first.data = { ...first.data, markerType: "text", cardLabel: "001" };
  third.data = { ...third.data, markerType: "text", cardLabel: "03" };
  let links = [
    heading,
    third,
    label,
    first,
    technology,
    first,
    { id: "missing" },
    fourth,
    second,
  ].map(({ id }) => ({ id }));
  section.children = links;
  section.childIds = [second.id, first.id];
  let html = render(data);
  expectPrinciples(html, [third.id, first.id, fourth.id, second.id]);
  assert.match(html, />03<\/span>[\s\S]*>001<\/span>/);
  assert.doesNotMatch(html, /Item instance missing/);

  second.data = { ...second.data, __hidden: true };
  expectPrinciples(render(data), [third.id, first.id, fourth.id]);
  fourth.deletedAt = "2026-12-15T00:00:00Z";
  expectPrinciples(render(data), [third.id, first.id]);
  first.data = { ...first.data, deleted: true };
  expectPrinciples(render(data), [third.id]);
  third.__hidden = true;
  expectPrinciples(render(data), []);

  third.__hidden = false;
  section.childIds = [third.id];
  links.splice(0);
  expectPrinciples(render(data), []);
  delete section.children;
  expectPrinciples(render(data), [third.id]);
  section.children = links;
  let added = { id: "new-benefit", type: "highlight-benefit", data: {} };
  data.page.items.push(added);
  links.push({ id: added.id });
  html = render(data);
  expectPrinciples(html, [added.id]);
  assert.match(html, /\/icons\/highlight\/package.svg/);
  assert.doesNotMatch(html, /soundx-highlight-card-label/);
  links.unshift({ id: third.id });
  expectPrinciples(render(data), [third.id, added.id]);
  expectPrinciples(render(JSON.parse(JSON.stringify(data))), [
    third.id,
    added.id,
  ]);
});

test("Highlight aligns native headings and keeps Principle design typography separate", async () => {
  let { data, section, blocks } = await fixture();
  let [heading] = blocks;
  heading.data = { heading: "What guides us", headingLevel: "design-default" };
  section.data = {
    layout: "principle-cards",
    useContentBlocks: true,
    headingAlignment: "left",
  };
  let cards = blocks.slice(-4, -1);
  let copy = [
    {
      cardLabel: "01",
      heading: "Start with how you listen",
      description:
        "A pair for the commute and a speaker for the living room do different jobs. Start with where and when you’ll listen.",
    },
    {
      cardLabel: "02",
      heading: "Make the specs useful",
      description:
        "We explain what details like fit, battery life, and connectivity mean for the way you’ll use your gear.",
    },
    {
      cardLabel: "03",
      heading: "Help after checkout",
      description:
        "If you have a question about your order or setting up your gear, you can reach us through our contact form.",
    },
  ];
  for (let [index, card] of cards.entries()) {
    card.data = {
      ...copy[index],
      icon: "package",
      markerType: "text",
      subheading: "",
    };
  }
  section.children = [heading, ...cards].map(({ id }) => ({ id }));
  let html = render(data);
  expectPrinciples(
    html,
    cards.map(({ id }) => id),
  );
  assert.doesNotMatch(html, /soundx-highlight-subheading|<img/);
  for (let { cardLabel, heading, description } of copy) {
    assert.ok(html.includes(`>${cardLabel}</span>`));
    assert.ok(html.includes(`<h3>${heading}</h3><p>${description}</p>`));
  }
  assert.match(html, /<header[^>]*style="text-align:left"/);
  assert.ok(html.includes(`<h2 data-wv-id="${heading.id}"`));
  assert.match(
    html,
    /soundx-highlight-heading-default[^>]*>What guides us<\/h2>/,
  );
  heading.data.headingLevel = "h6";
  section.data.headingAlignment = "right";
  html = render(data);
  assert.match(html, /<header[^>]*style="text-align:right"/);
  assert.match(html, /<h6[^>]*text-heading-h6[^>]*>What guides us<\/h6>/);
  assert.doesNotMatch(html, /soundx-highlight-heading-default/);
});

test("Highlight aligns legacy inline headings without overriding layout defaults", async () => {
  let { data, section } = await fixture();
  for (let layout of ["technology-grid", "benefit-cards", "principle-cards"]) {
    section.data = { layout, heading: "Legacy", eyebrow: "Old label" };
    let html = render(data);
    assert.match(html, /<header class="soundx-highlight-header">/);
    assert.match(html, />Legacy<\/h2>/);
    if (layout === "principle-cards") assert.doesNotMatch(html, /Old label/);
    section.data.headingAlignment = "center";
    section.data.headingLevel = "h1";
    html = render(data);
    assert.match(html, /<header[^>]*style="text-align:center"/);
    assert.match(html, /<h1[^>]*text-heading-h1[^>]*>Legacy<\/h1>/);
  }
});

test("Benefit marker changes preserve custom images, copy and empty overrides", async () => {
  let { data, section, blocks } = await fixture();
  let card = blocks.at(-1);
  assert.ok(card);
  section.children = [{ id: card.id }];
  for (let layout of ["benefit-cards", "principle-cards"]) {
    section.data = { layout, useContentBlocks: true };
    let saved = {
      icon: "custom",
      customIcon: { url: "/icons/custom.svg" },
      cardLabel: "001",
      heading: "Saved title",
      subheading: "",
      description: "Saved description",
    };
    for (let markerType of ["icon", "text", "icon", "text"]) {
      card.data = { ...saved, markerType };
      let html = render(data);
      assert.match(html, /<h3>Saved title<\/h3><p>Saved description<\/p>/);
      assert.equal(html.includes(">001</span>"), markerType === "text");
      assert.equal(html.includes("/icons/custom.svg"), markerType === "icon");
      assert.deepEqual(card.data, { ...saved, markerType });
    }
    for (let markerType of ["text", "icon"]) {
      card.data = {
        ...saved,
        markerType,
        cardLabel: "   ",
        icon: "clock",
        clockHeading: "",
        clockSubheading: "Edited subtitle",
      };
      let html = render(data);
      assert.doesNotMatch(html, /<h3|soundx-highlight-card-label|custom.svg/);
      assert.match(html, /Edited subtitle/);
      assert.match(html, /Saved description/);
      assert.equal(html.includes("clock.svg"), markerType === "icon");
    }
  }
});
