import assert from "node:assert/strict";
import { test } from "node:test";
import type { WeaverseNextLoaderData } from "@weaverse/hydrogen/next";
import { createWeaverseNextServerClient } from "@weaverse/hydrogen/next/server";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { WeaversePage } from "../src/lib/weaverse/page";
import { SECTION_SCHEMAS } from "../src/lib/weaverse/section-schemas";
import ContentGrid from "../src/sections/content-grid";
import ContentGridItem from "../src/sections/content-grid/content-grid-item";

const GRID_IMAGE = {
  id: "image",
  url: "/desktop.png",
  altText: "Desktop image",
  width: 900,
  height: 320,
  previewSrc: "/desktop.png",
};

async function preview() {
  let data = await createWeaverseNextServerClient({
    components: SECTION_SCHEMAS.map((schema) => ({
      schema,
      default: () => null,
    })),
    projectId: "content-grid-test",
    requestContext: { isPreviewMode: true, sectionType: "content-grid" },
    fetch: async () => {
      throw new Error("Section Preview should use the registered presets");
    },
  }).loadPage();
  assert.ok(data);
  let grid = data.page.items.find(({ type }) => type === "content-grid");
  assert.ok(grid?.children);
  let leaves = grid.children.map(({ id }) => {
    let leaf = data.page.items.find((item) => item.id === id);
    assert.ok(leaf);
    return leaf;
  });
  return { data, grid, leaves };
}

function renderGrid(
  data: WeaverseNextLoaderData,
  { studio = false, sectionPreview = false } = {},
) {
  let saved: WeaverseNextLoaderData = JSON.parse(JSON.stringify(data));
  saved.configs = {
    ...saved.configs,
    isDesignMode: studio,
    isPreviewMode: sectionPreview,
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
        projectId: "content-grid-test",
      }),
    ),
  );
}

function tileIds(html: string) {
  return Array.from(
    html.matchAll(/data-wv-id="([^"]+)" data-wv-type="content-grid-item"/g),
    ([, id]) => id,
  );
}

test("SDK Content Grid preview creates seven direct items in preset order", async () => {
  let { data, grid, leaves } = await preview();
  let [heading, link, ...tiles] = leaves;
  assert.equal(data.page.items.length, 9);
  assert.equal(grid.data?.useContentBlocks, true);
  assert.deepEqual(
    leaves.map(({ type }) => type),
    [
      "content-grid-heading",
      "content-grid-link",
      ...Array(5).fill("content-grid-item"),
    ],
  );
  assert.ok(leaves.every(({ children }) => children?.length === 0));
  assert.deepEqual(heading.data, { content: "Best sellers of the week" });
  assert.deepEqual(link.data, { label: "View all products", url: "" });
  assert.deepEqual(
    tiles.map(({ data }) => data),
    [
      ["/sections/content-grid/speaker-light.png", 1672, 941],
      ["/sections/accordion/headphones.png", 1254, 1254],
      ["/sections/content-grid/speaker-dark.png", 1254, 1254],
      ["/sections/content-grid/soundbar-light.png", 1254, 1254],
      ["/sections/content-grid/soundbar-dark.png", 1254, 1254],
    ].map(([url, width, height]) => ({
      image: { url, width, height },
      heading: "Speakers",
    })),
  );

  let studio = renderGrid(data, { studio: true, sectionPreview: true });
  assert.match(
    studio,
    /<h2[^>]*data-wv-type="content-grid-heading"[^>]*>Best sellers of the week<\/h2>/,
  );
  assert.match(
    studio,
    /<span[^>]*data-wv-type="content-grid-link"[^>]*>View all products<\/span>/,
  );
  assert.ok(studio.includes(`data-wv-id="${heading.id}"`));
  assert.ok(studio.includes(`data-wv-id="${link.id}"`));
  assert.deepEqual(
    tileIds(studio),
    tiles.map(({ id }) => id),
  );
  assert.doesNotMatch(renderGrid(data), /View all products|content-grid-link/);
});

test("Reopened Content Grid applies color only to the edited tile heading", async () => {
  let { data, leaves } = await preview();
  let [, , tile] = leaves;
  tile.data = { ...tile.data, heading: "Custom tile", textColor: " #123456 " };

  let colored = renderGrid(data);
  assert.match(colored, /<h3[^>]* style="color:#123456">Custom tile<\/h3>/);
  assert.equal(colored.match(/#123456/g)?.length, 1);

  for (let textColor of ["", "   ", undefined]) {
    tile.data = { ...tile.data, textColor };
    assert.match(
      renderGrid(data),
      /<h3(?![^>]*\bstyle=)[^>]*>Custom tile<\/h3>/,
    );
  }
});

test("Reopened Content Grid preserves a saved H6 promotion heading", async () => {
  let { data, grid } = await preview();
  grid.data = { ...grid.data, showBanner: true, bannerHeading: "Promotion" };
  assert.match(
    renderGrid(data),
    /<h3[^>]*text-heading-h5[^>]*>Promotion<\/h3>/,
  );

  grid.data = { ...grid.data, bannerHeadingLevel: "h6" };
  assert.match(
    renderGrid(data),
    /<h6[^>]*text-heading-h6[^>]*>Promotion<\/h6>/,
  );
});

test("Reopened Content Grid routes edited and removed header blocks by ID", async () => {
  let { data, grid, leaves } = await preview();
  let [heading, link, ...tiles] = leaves;
  let orderedTiles = tiles.toReversed();
  let ids = orderedTiles.map(({ id }) => id);
  grid.data = {
    ...grid.data,
    heading: "Legacy heading",
    linkLabel: "Legacy link",
    linkUrl: "/collections/legacy",
  };
  heading.data = { content: "Edited heading" };
  link.data = { label: "Edited link", url: " /collections/edited " };
  grid.children = [
    orderedTiles[0],
    link,
    ...orderedTiles.slice(1),
    heading,
  ].map(({ id }) => ({ id }));

  let edited = renderGrid(data);
  assert.match(
    edited,
    /<header[^>]*><h2[^>]*>Edited heading<\/h2><a(?=[^>]*href="\/collections\/edited")(?=[^>]*data-wv-type="content-grid-link")[^>]*>Edited link<\/a><\/header><div[^>]*data-wv-type="content-grid-item"/,
  );
  assert.deepEqual(tileIds(edited), ids);
  assert.doesNotMatch(edited, /Legacy heading|Legacy link/);

  grid.children = grid.children.filter(({ id }) => id !== heading.id);
  data.page.items = data.page.items.filter(({ id }) => id !== heading.id);
  let withoutHeading = renderGrid(data);
  assert.doesNotMatch(withoutHeading, /<h2\b|Legacy heading|Edited heading/);
  assert.match(withoutHeading, /Edited link/);
  assert.deepEqual(tileIds(withoutHeading), ids);

  grid.children = orderedTiles.map(({ id }) => ({ id }));
  data.page.items = data.page.items.filter(({ id }) => id !== link.id);
  let emptyHeader = renderGrid(data, { studio: true });
  assert.match(
    emptyHeader,
    /class="soundx-content-grid-layout"><header[^>]*><\/header>(?:<div[^>]*data-wv-type="content-grid-item"[^>]*>.*?<\/div>){5}<aside class="soundx-content-grid-banner">/,
  );
  assert.doesNotMatch(emptyHeader, /Legacy heading|Legacy link|Edited link/);
  assert.deepEqual(tileIds(emptyHeader), ids);
});

test("Legacy Content Grid keeps flat custom settings and authored blanks", async () => {
  let { data, grid, leaves } = await preview();
  let [, , ...tiles] = leaves;
  grid.children = tiles.map(({ id }) => ({ id }));
  for (let marker of [{}, { useContentBlocks: false }]) {
    grid.data = {
      ...marker,
      heading: "Legacy heading",
      linkLabel: "Legacy link",
      linkUrl: "/collections/legacy",
    };
    let custom = renderGrid(data);
    assert.match(custom, /<h2[^>]*>Legacy heading<\/h2>/);
    assert.match(custom, /href="\/collections\/legacy"[^>]*>Legacy link<\/a>/);
    assert.deepEqual(
      tileIds(custom),
      tiles.map(({ id }) => id),
    );

    grid.data = { ...grid.data, linkUrl: "" };
    assert.doesNotMatch(renderGrid(data), /Legacy link/);
    assert.match(
      renderGrid(data, { studio: true }),
      /<span[^>]*>Legacy link<\/span>/,
    );

    grid.data = { ...grid.data, heading: "", linkLabel: "" };
    assert.match(
      renderGrid(data, { studio: true }),
      /<header class="soundx-content-grid-heading"><\/header>/,
    );
  }
});

test("Content Grid preserves Studio roots, authored links and mobile image fallback", () => {
  let html = renderToStaticMarkup(
    createElement(
      ContentGrid,
      {
        "data-wv-id": "grid",
        heading: "Explore",
        linkLabel: "View all",
        linkUrl: "/collections/all",
        enableZoom: true,
        animationDuration: 650,
        showBanner: true,
        bannerHeading: "Promotion",
        bannerButtonLabel: "Shop",
        bannerButtonUrl: "/collections/audio",
      },
      createElement(ContentGridItem, {
        "data-wv-id": "tile",
        image: GRID_IMAGE,
        heading: "Audio",
        linkUrl: "/collections/audio",
        altText: "Audio collection",
        loaderData: { private: "filtered" },
      }),
    ),
  );
  assert.match(html, /<section[^>]*data-wv-id="grid"/);
  assert.match(html, /data-zoom="true"/);
  assert.match(html, /--content-grid-duration:650ms/);
  assert.match(html, /<a[^>]*href="\/collections\/all"[^>]*>View all<\/a>/);
  assert.match(
    html,
    /<a[^>]*data-wv-id="tile"[^>]*href="\/collections\/audio"/,
  );
  assert.match(html, /<img[^>]*url=%2Fdesktop\.png/);
  assert.match(html, /alt="Audio collection"/);
  assert.doesNotMatch(html, /<source|loaderData=|previewSrc=|filtered/);
  assert.match(html, /rounded-button[^>]*>Shop<\/a>/);
});

test("Content Grid allows missing links and hides the authored banner when disabled", () => {
  let html = renderToStaticMarkup(
    createElement(
      ContentGrid,
      {
        showBanner: false,
        bannerHeading: "Hidden promotion",
      },
      createElement(ContentGridItem, {
        "data-wv-id": "tile",
        image: GRID_IMAGE,
        mobileImage: { ...GRID_IMAGE, url: "/mobile.png" },
        heading: "Audio",
      }),
    ),
  );
  assert.match(html, /<div[^>]*data-wv-id="tile"/);
  assert.match(html, /<source[^>]*url=%2Fmobile\.png/);
  assert.doesNotMatch(html, /Hidden promotion|<a /);
});

test("Content Grid preserves the storefront state for blank preset CTA URLs", () => {
  let html = renderToStaticMarkup(
    createElement(ContentGrid, {
      showBanner: true,
      linkLabel: "View all products",
      linkUrl: "",
      bannerButtonLabel: "Shop Collection",
      bannerButtonUrl: "",
    }),
  );

  assert.doesNotMatch(html, /View all products|<a /);
  assert.match(html, /<button[^>]*disabled=""[^>]*>Shop Collection<\/button>/);
});

test("Content Grid renders independent crops and overlays for the banner and responsive cards", () => {
  let html = renderToStaticMarkup(
    createElement(
      ContentGrid,
      {
        showBanner: true,
        bannerImage: { ...GRID_IMAGE, url: "/promotion.png" },
        bannerImagePosition: "top left",
        bannerOverlayOpacity: 37,
        bannerButtonLabel: "Shop",
        bannerButtonUrl: "/collections/promotion",
      },
      createElement(ContentGridItem, {
        image: GRID_IMAGE,
        mobileImage: { ...GRID_IMAGE, url: "/mobile.png" },
        imagePosition: "bottom right",
        overlayOpacity: 23,
        heading: "Audio",
        linkUrl: "/collections/audio",
      }),
      createElement(ContentGridItem, {
        mobileImage: { ...GRID_IMAGE, url: "/mobile-only.png" },
        imagePosition: "center left",
        overlayOpacity: 61,
        heading: "Speakers",
        linkUrl: "/collections/speakers",
      }),
      createElement(ContentGridItem, {
        heading: "No image",
        overlayOpacity: 80,
      }),
    ),
  );

  let audio = html.match(
    /<a(?=[^>]*href="\/collections\/audio")[^>]*>.*?<\/a>/,
  )?.[0];
  let speakers = html.match(
    /<a(?=[^>]*href="\/collections\/speakers")[^>]*>.*?<\/a>/,
  )?.[0];
  let banner = html.match(/<aside\b[^>]*>.*?<\/aside>/)?.[0];
  assert.ok(audio && speakers && banner);

  assert.match(audio, /aria-label="Audio"/);
  assert.match(
    audio,
    /<source[^>]*media="\(width &lt; 1024px\)"[^>]*url=%2Fmobile\.png/,
  );
  assert.match(
    audio,
    /<img(?=[^>]*url=%2Fdesktop\.png)[^>]*object-position:bottom right/,
  );
  assert.match(audio, /aria-hidden="true"[^>]*opacity:0\.23/);

  assert.match(speakers, /aria-label="Speakers"/);
  assert.doesNotMatch(speakers, /<source/);
  assert.match(
    speakers,
    /<img(?=[^>]*url=%2Fmobile-only\.png)[^>]*object-position:center left/,
  );
  assert.match(speakers, /aria-hidden="true"[^>]*opacity:0\.61/);

  assert.match(
    banner,
    /<img(?=[^>]*url=%2Fpromotion\.png)[^>]*object-position:top left/,
  );
  assert.match(banner, /aria-hidden="true"[^>]*opacity:0\.37/);
  assert.match(banner, /<a[^>]*href="\/collections\/promotion"[^>]*>Shop<\/a>/);
  assert.doesNotMatch(html, /opacity:0\.8/);
});
