import assert from "node:assert/strict";
import { test } from "node:test";
import type { WeaverseNextLoaderData } from "@weaverse/hydrogen/next";
import { createWeaverseNextServerClient } from "@weaverse/hydrogen/next/server";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { WeaversePage } from "../src/lib/weaverse/page";
import { SECTION_SCHEMAS } from "../src/lib/weaverse/section-schemas";

const PROJECT_ID = "map-preview-test";

async function preview() {
  let data = await createWeaverseNextServerClient({
    components: SECTION_SCHEMAS.map((schema) => ({
      schema,
      default: () => null,
    })),
    projectId: PROJECT_ID,
    requestContext: { isPreviewMode: true, sectionType: "map" },
    fetch: async () => {
      throw new Error("Map Section Preview should use SDK presets");
    },
  }).loadPage();
  assert.ok(data);
  let section = data.page.items.find(({ type }) => type === "map");
  assert.ok(section);
  let blocks = (section.children ?? []).map(({ id }) => {
    let block = data.page.items.find((item) => item.id === id);
    assert.ok(block);
    return block;
  });
  return { data, section, blocks };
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
      createElement(WeaversePage, { data, projectId: PROJECT_ID }),
    ),
  );
}

function renderedItems(html: string) {
  return Array.from(
    html.matchAll(
      /<\w+\b[^>]*\bdata-wv-id="([^"]+)"[^>]*\bdata-wv-type="(map(?:--[^"]+)?)"/g,
    ),
    ([, id, type]) => ({ id, type }),
  );
}

function renderedUrl(html: string, pattern: RegExp) {
  let match = html.match(pattern);
  assert.ok(match);
  return new URL(match[1].replaceAll("&amp;", "&"));
}

test("SDK Map preset contains four flat, selectable blocks with one of each type", async () => {
  let { data, section, blocks } = await preview();
  assert.deepEqual(
    blocks.map(({ type }) => type),
    ["map--heading", "map--address", "map--opening-hours", "map--directions"],
  );
  for (let block of blocks) {
    assert.equal(block.children?.length, 0);
    assert.equal(
      SECTION_SCHEMAS.find(({ type }) => type === block.type)?.limit,
      1,
    );
  }

  let html = render(data);
  assert.deepEqual(
    renderedItems(html),
    [section, ...blocks].map(({ id, type }) => ({ id, type })),
  );
  assert.match(html, /<h2[^>]*text-heading-h4[^>]*>Find our store<\/h2>/);
  assert.match(html, />ADDRESS<\/p>/);
  assert.match(html, />OPENING HOURS<\/p>/);
  assert.match(html, /<button[^>]*disabled[^>]*>Get Directions<\/button>/);
  assert.match(html, /Enter an address in the Map section settings/);
  assert.doesNotMatch(html, /<iframe\b|google\.com\/maps/);

  section.data = { ...section.data, address: "  \n " };
  data.configs = { ...data.configs, isPreviewMode: false, isDesignMode: true };
  let designHtml = render(data);
  assert.deepEqual(renderedItems(designHtml), renderedItems(html));
  assert.match(designHtml, /Enter an address in the Map section settings/);
  assert.doesNotMatch(designHtml, /<iframe\b|google\.com\/maps/);

  data.configs = { ...data.configs, isDesignMode: false };
  assert.deepEqual(renderedItems(render(data)), []);
});

test("Split Map keeps empty guidance in Studio and requires an authored address", async () => {
  let { data, section } = await preview();
  assert.doesNotMatch(render(data), /data-layout="split"/);
  section.data = { ...section.data, layout: "split" };
  let html = render(data);
  assert.match(html, /data-layout="split"/);
  assert.match(html, /Enter an address/);
  assert.doesNotMatch(html, /Juneau|San Francisco|<iframe/);
  data.configs = { ...data.configs, isPreviewMode: false, isDesignMode: false };
  assert.deepEqual(renderedItems(render(data)), []);
  section.data = { ...section.data, address: "Merchant location" };
  html = render(data);
  assert.match(html, /data-detail="address"/);
  assert.match(html, /Merchant location[\s\S]*<iframe/);
  assert.doesNotMatch(html, /data-detail="hours"/);
});

test("Map uses one trimmed address for plain text and both URLs after removing the Address block", async () => {
  let { data, section, blocks } = await preview();
  let [heading, addressBlock, hours, directions] = blocks;
  let address = "12 A & B #4, Montréal";
  section.data = { ...section.data, address: `  ${address}  ` };
  heading.data = { ...heading.data, headingLevel: "h5" };
  data.configs = { ...data.configs, isPreviewMode: false, isDesignMode: false };

  let html = render(data);
  assert.match(html, /<h5[^>]*text-heading-h5[^>]*>Find our store<\/h5>/);
  assert.match(html, />12 A &amp; B #4, Montréal<\/p>/);
  assert.match(html, /<iframe[^>]*title="[^"]+"[^>]*loading="lazy"/);
  assert.match(html, /<a[^>]*target="_blank"[^>]*rel="noopener noreferrer"/);
  assert.deepEqual(
    renderedItems(html).map(({ id }) => id),
    [section.id, heading.id, addressBlock.id, directions.id],
  );

  let iframe = /<iframe[^>]*src="([^"]+)"/;
  let link = /href="(https:\/\/www\.google\.com\/maps\/dir\/\?[^"]+)"/;
  let embedUrl = renderedUrl(html, iframe);
  assert.equal(
    embedUrl.origin + embedUrl.pathname,
    "https://maps.google.com/maps",
  );
  assert.deepEqual(
    [...embedUrl.searchParams],
    [
      ["q", address],
      ["output", "embed"],
    ],
  );
  let directionsUrl = renderedUrl(html, link);
  assert.deepEqual(
    [...directionsUrl.searchParams],
    [
      ["api", "1"],
      ["destination", address],
    ],
  );

  section.children = [heading, hours, directions].map(({ id }) => ({ id }));
  hours.data = {
    ...hours.data,
    content: "Mon - Fri: 08:00 - 22:00\nSat & Sun: 08:00 - 20:00",
  };
  html = render(data);
  assert.doesNotMatch(html, /map--address|>12 A &amp; B/);
  assert.match(html, />Mon - Fri: 08:00 - 22:00<\/p>/);
  assert.match(html, />Sat &amp; Sun: 08:00 - 20:00<\/p>/);
  assert.equal(renderedUrl(html, iframe).href, embedUrl.href);
  assert.equal(renderedUrl(html, link).href, directionsUrl.href);

  section.children = [];
  assert.deepEqual(renderedItems(render(data)), [
    { id: section.id, type: "map" },
  ]);
});
