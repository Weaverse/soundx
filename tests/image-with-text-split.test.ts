import assert from "node:assert/strict";
import { test } from "node:test";
import type { WeaverseNextLoaderData } from "@weaverse/hydrogen/next";
import { createWeaverseNextServerClient } from "@weaverse/hydrogen/next/server";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { WeaversePage } from "../src/lib/weaverse/page";
import { SECTION_SCHEMAS } from "../src/lib/weaverse/section-schemas";

const PROJECT_ID = "image-with-text-split-preview-test";
const TYPE = "image-with-text-split";
const CHILD_TYPES = [
  "image-with-text-split--subheading",
  "image-with-text-split--heading",
  "image-with-text-split--paragraph",
  "image-with-text-split--button",
  "image-with-text-split--image",
];

async function preview() {
  let data = await createWeaverseNextServerClient({
    components: SECTION_SCHEMAS.map((schema) => ({
      schema,
      default: () => null,
    })),
    projectId: PROJECT_ID,
    requestContext: { isPreviewMode: true, sectionType: TYPE },
    fetch: async () => {
      throw new Error("Split section preview should use SDK presets");
    },
  }).loadPage();
  assert.ok(data);
  let section = data.page.items.find(({ type }) => type === TYPE);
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

function renderedIds(html: string) {
  return Array.from(
    html.matchAll(
      /\bdata-wv-id="([^"]+)"[^>]*\bdata-wv-type="image-with-text-split(?:--[a-z]+)?"/g,
    ),
    ([, id]) => id,
  );
}

test("Split keeps the schema and SDK Preview flat presets and control defaults aligned", async () => {
  let { data, section, blocks } = await preview();
  let parent = SECTION_SCHEMAS.find(({ type }) => type === TYPE);
  assert.ok(parent);
  assert.equal(parent.title, "Image with Text");
  assert.deepEqual(parent.childTypes, CHILD_TYPES);
  assert.deepEqual(
    parent.settings?.flatMap(({ inputs }) => inputs.map(({ name }) => name)),
    ["variant", "verticalPadding"],
  );
  assert.equal(section.data?.verticalPadding, "design-default");
  assert.deepEqual(
    blocks.map(({ type }) => type),
    CHILD_TYPES,
  );
  assert.ok(blocks.every((block) => !block.children?.length));
  assert.deepEqual(
    blocks.map(({ type, data }) => ({ type, ...data })),
    parent.presets?.children,
  );
  for (let block of blocks) {
    let schema = SECTION_SCHEMAS.find(({ type }) => type === block.type);
    assert.ok(schema);
    assert.equal(schema.limit, block.type === CHILD_TYPES[2] ? 2 : 1);
    assert.deepEqual(
      Object.fromEntries(
        (schema.settings ?? []).flatMap(({ inputs }) =>
          inputs.map(({ name, defaultValue }) => [name, defaultValue]),
        ),
      ),
      block.data,
    );
  }

  let [subheading, heading, paragraph, button, image] = blocks;
  assert.equal(subheading.data?.content, "FEATURE COLLECTION");
  assert.equal(heading.data?.content, "Tough and ready");
  assert.equal(
    paragraph.data?.content,
    "Rich sound, ready for whatever the day brings. Explore the latest speakers and headphones from SoundX.",
  );
  assert.deepEqual(button.data, { label: "Shop New Arrivals", url: "" });
  assert.deepEqual(image.data?.desktopImage, {
    url: "/sections/image-with-text/speaker.png",
    width: 1254,
    height: 1254,
    altText: "Black speaker on a stone coffee table in a living room",
  });
  assert.deepEqual(image.data?.mobileImage, { url: "" });
  assert.equal(image.data?.imagePosition, "center center");

  let html = render(data);
  assert.deepEqual(renderedIds(html), [
    section.id,
    ...blocks.map(({ id }) => id),
  ]);
  assert.match(html, /<h2\b[^>]*text-heading-h4[^>]*>Tough and ready<\/h2>/);
  assert.match(
    html,
    /<button\b[^>]*disabled=""[^>]*>Shop New Arrivals<\/button>/,
  );
  assert.match(
    html,
    /alt="Black speaker on a stone coffee table in a living room"/,
  );
  assert.doesNotMatch(html, /<source\b|Dr\. Oreo Coke/);

  data.configs = { ...data.configs, isPreviewMode: false, isDesignMode: true };
  let studio = render(data);
  assert.deepEqual(renderedIds(studio), renderedIds(html));
  assert.match(
    studio,
    /<button\b[^>]*aria-disabled="true"[^>]*>Shop New Arrivals<\/button>/,
  );
  assert.doesNotMatch(studio, /<button\b[^>]*\sdisabled=""/);
});

test("Editorial keeps two separate paragraph identities and authored order", async () => {
  let { data, section, blocks } = await preview();
  assert.doesNotMatch(render(data), /data-variant="editorial"/);
  let second = { ...blocks[2], id: "second", data: { content: "Follow-up" } };
  data.page.items.push(second);
  section.children?.splice(3, 0, { id: second.id });
  section.data = { ...section.data, variant: "editorial" };
  let html = render(data);
  assert.match(html, /data-variant="editorial"/);
  assert.match(html, /<p[^>]*data-wv-id="second"[^>]*>Follow-up<\/p>/);
  assert.deepEqual(renderedIds(html).slice(3, 5), [blocks[2].id, second.id]);
});

test("Split preserves copy order, sends image to the media slot and respects cleared alt", async () => {
  let {
    data,
    section,
    blocks: [subheading, heading, paragraph, button, image],
  } = await preview();
  section.children = [image, paragraph, heading, button, subheading].map(
    ({ id }) => ({ id }),
  );
  heading.data = { ...heading.data, headingLevel: "h5" };
  image.data = {
    ...image.data,
    imageAltText: "",
    mobileImage: { url: "/mobile.png" },
  };
  button.data = { ...button.data, url: "/collections/new-arrivals" };
  data.configs = { ...data.configs, isPreviewMode: false, isDesignMode: false };

  let html = render(data);
  assert.deepEqual(renderedIds(html), [
    section.id,
    paragraph.id,
    heading.id,
    button.id,
    subheading.id,
    image.id,
  ]);
  assert.match(html, /<h5\b[^>]*text-heading-h5[^>]*>Tough and ready<\/h5>/);
  assert.match(
    html,
    /<a\b[^>]*href="\/collections\/new-arrivals"[^>]*>Shop New Arrivals<\/a>/,
  );
  assert.match(
    html,
    /<picture><source[^>]*srcSet="\/mobile\.png"[^>]*\/><img[^>]*alt=""/i,
  );

  section.children = section.children.filter(({ id }) => id !== image.id);
  html = render(data);
  assert.doesNotMatch(html, /soundx-split-media|<picture\b/);

  for (let url of [
    "",
    "javascript:alert(1)",
    "//example.com",
    "https://",
    "/\\example.com",
  ]) {
    button.data = { ...button.data, url };
    assert.doesNotMatch(render(data), /Shop New Arrivals|<a\b/);
  }
});

test("Split keeps existing empty blocks selectable and leaves deleted blocks absent", async () => {
  let {
    data,
    section,
    blocks: [subheading, heading, paragraph, button, image],
  } = await preview();
  for (let block of [subheading, heading, paragraph]) {
    block.data = { ...block.data, content: "" };
  }
  button.data = { ...button.data, label: "" };
  image.data = { ...image.data, desktopImage: { url: "" } };

  for (let isDesignMode of [false, true]) {
    data.configs = {
      ...data.configs,
      isDesignMode,
      isPreviewMode: !isDesignMode,
    };
    let html = render(data);
    assert.deepEqual(renderedIds(html), [
      section.id,
      ...[subheading, heading, paragraph, button, image].map(({ id }) => id),
    ]);
    assert.equal(html.match(/data-empty-leaf="true"/g)?.length, 5);
    assert.doesNotMatch(
      html,
      /FEATURE COLLECTION|Tough and ready|Shop New Arrivals|<img\b/,
    );
  }

  section.children = [];
  assert.deepEqual(renderedIds(render(data)), [section.id]);
});
