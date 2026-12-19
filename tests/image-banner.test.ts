import assert from "node:assert/strict";
import { test } from "node:test";
import type { WeaverseNextLoaderData } from "@weaverse/hydrogen/next";
import { createWeaverseNextServerClient } from "@weaverse/hydrogen/next/server";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { WeaversePage } from "../src/lib/weaverse/page";
import { SECTION_SCHEMAS } from "../src/lib/weaverse/section-schemas";
import { IMAGE_BANNER_BLOCK_TYPES } from "../src/sections/image-banner/schema";

async function preview() {
  let data = await createWeaverseNextServerClient({
    components: SECTION_SCHEMAS.map((schema) => ({
      schema,
      default: () => null,
    })),
    projectId: "image-banner-test",
    requestContext: { isPreviewMode: true, sectionType: "image-banner" },
    fetch: async () => {
      throw new Error("Section Preview should use the registered presets");
    },
  }).loadPage();
  assert.ok(data);
  return data;
}

function item(data: WeaverseNextLoaderData, type: string) {
  let match = data.page.items.find((entry) => entry.type === type);
  assert.ok(match, `Missing ${type}`);
  return match;
}

function render(
  data: WeaverseNextLoaderData,
  { studio = false, sectionPreview = false } = {},
) {
  let saved: WeaverseNextLoaderData = JSON.parse(JSON.stringify(data));
  saved.configs = {
    ...saved.configs,
    isPreviewMode: sectionPreview,
    isDesignMode: studio,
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
        projectId: "image-banner-test",
      }),
    ),
  );
}

function visibleBlocks(html: string) {
  return Array.from(
    html.matchAll(/data-wv-id="([^"]+)" data-wv-type="image-banner-[^"]+"/g),
    ([, id]) => id,
  );
}

test("SDK Section Preview creates five direct Image Banner leaves in Add-section order", async () => {
  let data = await preview();
  let banner = item(data, "image-banner");
  let [eyebrow, heading, description, primary, secondary] = Object.values(
    IMAGE_BANNER_BLOCK_TYPES,
  ).map((type) => item(data, type));

  assert.equal(data.page.items.length, 7);
  assert.equal(banner.data?.layout, "bottom-split");
  assert.equal(banner.data?.useContentBlocks, true);
  assert.deepEqual(
    banner.children,
    [eyebrow, heading, description, primary, secondary].map(({ id }) => ({
      id,
    })),
  );
  assert.deepEqual(eyebrow.data, { content: "FEATURED" });
  assert.deepEqual(heading.data, { content: "New arrivals" });
  assert.deepEqual(description.data, {
    content:
      "The everyday, made epic. New Bose QuietComfort Earbuds offer iconic audio, renowned noise cancellation, and a relentless, long-lasting battery — all in a compact, durable package that’s powerful, not precious.",
  });
  assert.deepEqual(primary.data, { label: "Shop Now", url: "" });
  assert.deepEqual(secondary.data, { label: "Shop Headphones", url: "" });

  let html = render(data, { studio: true, sectionPreview: true });
  assert.deepEqual(visibleBlocks(html), [
    heading.id,
    description.id,
    primary.id,
  ]);
  assert.match(html, /<h2[^>]*text-heading-h4[^>]*>New arrivals<\/h2>/);
  assert.match(html, /<button[^>]*disabled=""[^>]*>Shop Now<\/button>/);
});

test("Reopened Image Banners place edited blocks by role and retain hidden content across layout changes", async () => {
  let data = await preview();
  let banner = item(data, "image-banner");
  let [eyebrow, heading, description, primary, secondary] = Object.values(
    IMAGE_BANNER_BLOCK_TYPES,
  ).map((type) => item(data, type));

  eyebrow.data = { content: "Edited eyebrow" };
  heading.data = { content: "Edited heading" };
  description.data = { content: "Edited description" };
  primary.data = { label: " Edited primary ", url: " /collections/primary " };
  secondary.data = { label: "Edited secondary", url: "/collections/secondary" };
  banner.children = [secondary, primary, description, heading, eyebrow].map(
    ({ id }) => ({ id }),
  );

  let split = render(data);
  assert.deepEqual(visibleBlocks(split), [
    heading.id,
    description.id,
    primary.id,
  ]);
  assert.match(
    split,
    /<h2[^>]*>Edited heading<\/h2><div[^>]*md:col-start-2[^>]*><p[^>]*>Edited description<\/p>/,
  );
  assert.match(split, /href="\/collections\/primary"[^>]*>Edited primary<\/a>/);
  assert.doesNotMatch(split, /Edited eyebrow|Edited secondary/);

  banner.data = { ...banner.data, layout: "centered" };
  let centered = render(data);
  assert.deepEqual(visibleBlocks(centered), [
    eyebrow.id,
    heading.id,
    primary.id,
    secondary.id,
  ]);
  assert.match(
    centered,
    /<p[^>]*>Edited eyebrow<\/p><h2[^>]*text-heading-h3[^>]*>Edited heading<\/h2>/,
  );
  assert.match(
    centered,
    /md:flex-wrap[^>]*><span[^>]*><a[^>]*bg-secondary-background [^>]*>Edited primary<\/a><\/span><span[^>]*><a[^>]*bg-primary-background [^>]*>Edited secondary<\/a>/,
  );
  assert.doesNotMatch(centered, /<a[^>]*inset-ring-secondary-border/);
  assert.doesNotMatch(centered, /Edited description/);
  assert.match(
    centered,
    /bottom-\[19px\].*soundx-image-banner-track.*SOUND BEYOND SURROUND/,
  );

  banner.data = { ...banner.data, layout: "bottom-split" };
  assert.equal(render(data), split);
});

test("No-URL Image Banner CTAs present a disabled button only in Studio", async () => {
  let data = await preview();
  let banner = item(data, "image-banner");
  for (let layout of ["bottom-split", "centered"]) {
    banner.data = { ...banner.data, layout };
    let shopper = render(data);
    assert.doesNotMatch(shopper, /Shop Now|Shop Headphones/);
    if (layout === "centered") {
      assert.match(
        shopper,
        /<button[^>]*aria-controls="[^"]+"[^>]*aria-label="Pause scrolling text"[^>]*>Pause<\/button>/,
      );
    } else {
      assert.doesNotMatch(shopper, /<button\b/);
    }
    let studio = render(data, { studio: true });
    assert.match(studio, /<button[^>]*disabled=""[^>]*>Shop Now<\/button>/);
    if (layout === "centered") {
      assert.match(
        studio,
        /<button[^>]*disabled=""[^>]*>Shop Headphones<\/button>/,
      );
    } else {
      assert.doesNotMatch(studio, /Shop Headphones/);
    }
  }

  let primary = item(data, IMAGE_BANNER_BLOCK_TYPES.primary);
  primary.data = { label: "  ", url: "/collections/primary" };
  assert.doesNotMatch(
    render(data, { studio: true }),
    /collections\/primary|Shop Now/,
  );
});

test("Deleted Image Banner leaves stay deleted even with saved legacy fields", async () => {
  let data = await preview();
  let banner = item(data, "image-banner");
  let heading = item(data, IMAGE_BANNER_BLOCK_TYPES.heading);
  banner.data = { ...banner.data, heading: "Legacy heading" };
  banner.children = banner.children?.filter(({ id }) => id !== heading.id);
  data.page.items = data.page.items.filter(({ id }) => id !== heading.id);

  let withoutHeading = render(data, { studio: true });
  assert.doesNotMatch(withoutHeading, /<h2\b|New arrivals|Legacy heading/);
  assert.match(withoutHeading, /Bose QuietComfort Earbuds/);

  banner.children = [];
  let deletedTypes = Object.values(IMAGE_BANNER_BLOCK_TYPES);
  data.page.items = data.page.items.filter(
    ({ type }) => !deletedTypes.some((leafType) => leafType === type),
  );
  for (let layout of ["bottom-split", "centered"]) {
    banner.data = { ...banner.data, layout };
    let empty = render(data, { studio: true });
    assert.deepEqual(visibleBlocks(empty), []);
    assert.doesNotMatch(
      empty,
      /New arrivals|Legacy heading|Bose QuietComfort|FEATURED|Shop Now|Shop Headphones/,
    );
  }
});

test("Legacy Image Banners preserve authored blanks, actions, and layout-specific media fallback", async () => {
  let data = await preview();
  let banner = item(data, "image-banner");
  for (let marker of [{}, { useContentBlocks: false }]) {
    banner.data = {
      ...marker,
      layout: "centered",
      heading: "",
      description: "",
      eyebrow: "",
      scrollingText: "",
      buttonLabel: "",
      buttonLink: "/collections/blank",
      secondaryButtonLabel: "Legacy action",
      secondaryButtonLink: "",
      image: { url: "" },
      mobileImage: { url: "" },
    };
    let shopper = render(data);
    assert.deepEqual(visibleBlocks(shopper), []);
    assert.doesNotMatch(
      shopper,
      /<h2\b|New arrivals|FEATURED|SOUND BEYOND SURROUND|Legacy action|collections\/blank/,
    );
    assert.match(shopper, /<source[^>]*soundbar\.png/);
    assert.match(
      shopper,
      /<img[^>]*url=%2Fsections%2Fimage-banner%2Fspeaker\.png/,
    );
    assert.match(shopper, /md:flex-wrap[^>]*><\/div>/);
    assert.match(
      render(data, { studio: true }),
      /<button[^>]*disabled=""[^>]*>Legacy action<\/button>/,
    );

    banner.data = {
      ...banner.data,
      layout: "bottom-split",
      heading: "Legacy heading",
      buttonLabel: " Legacy primary ",
      buttonLink: " ",
      mobileImage: { url: "/custom-mobile.png" },
      imagePosition: "bottom right",
    };
    let custom = render(data);
    assert.match(custom, /<h2[^>]*>Legacy heading<\/h2>/);
    assert.doesNotMatch(custom, /<source/);
    assert.match(
      custom,
      /<img(?=[^>]*url=%2Fcustom-mobile\.png)[^>]*object-position:bottom right/,
    );
    assert.doesNotMatch(
      custom,
      /Bose QuietComfort|speaker-light\.png|Legacy primary/,
    );
    assert.match(
      render(data, { studio: true }),
      /<button[^>]*disabled=""[^>]*>Legacy primary<\/button>/,
    );
  }
});
