import assert from "node:assert/strict";
import { test } from "node:test";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

test("Slideshow renders the first valid authored slide and excludes empty slides from navigation", async () => {
  let { WeaversePage } = await import("../src/lib/weaverse/page");
  let html = renderToStaticMarkup(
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
        projectId: "slideshow-test",
        homeHeroId: "hero",
        data: {
          page: {
            id: "page",
            rootId: "hero",
            items: [
              {
                id: "hero",
                type: "slideshow",
                children: [{ id: "empty" }, { id: "first" }, { id: "second" }],
                data: { layout: "centered-dots", height: "medium" },
              },
              { id: "empty", type: "slideshow-slide", data: {} },
              {
                id: "second",
                type: "slideshow-slide",
                data: {
                  heading: "Second",
                  desktopImage: { url: "/second.jpg" },
                  overlayOpacity: 100,
                },
              },
              {
                id: "first",
                type: "slideshow-slide",
                data: {
                  heading: "First",
                  desktopImage: { url: "/first.jpg" },
                  mobileImage: { url: "/first-mobile.jpg" },
                  contentWidth: "fixed",
                  verticalPadding: "large",
                  contentPosition: "bottom right",
                  imagePosition: "top left",
                  useDesignOverlay: false,
                  overlayOpacity: 0,
                  buttonLabel: "Shop",
                  buttonUrl: "/shop",
                },
              },
            ],
          },
        },
      }),
    ),
  );
  assert.match(html, /data-wv-id="first"[^>]*data-active="true"/);
  assert.match(html, /data-wv-id="second"[^>]*inert/);
  assert.match(
    html,
    /<source[^>]*media="\(width &lt; 768px\)"[^>]*url=%2Ffirst-mobile\.jpg/,
  );
  assert.doesNotMatch(html, /url=%2Fsecond\.jpg/);
  assert.equal((html.match(/fetchPriority="high"/gi) ?? []).length, 1);
  assert.match(html, /href="\/shop"/);
  assert.equal((html.match(/<button/g) ?? []).length, 2);
  assert.match(html, /aria-label="Slide 1: First" aria-current="true"/);
  assert.match(html, /aria-label="Slide 2: Second"/);

  let first = html.match(/<div[^>]*data-wv-id="first"[^>]*>/)?.[0];
  let second = html.match(/<div[^>]*data-wv-id="second"[^>]*>/)?.[0];
  assert.ok(first && second);
  assert.match(first, /--slide-overlay:0%/);
  assert.doesNotMatch(second, /--slide-overlay/);
  assert.match(
    html,
    /<img(?=[^>]*fetchPriority="high")(?=[^>]*loading="eager")(?=[^>]*url=%2Ffirst\.jpg)[^>]*object-position:top left/i,
  );
});

test("Slideshow layouts share the Scenario 1 preset with blank CTA URLs", async () => {
  let { schema, slideshowSlideSchema } = await import(
    "../src/sections/slideshow/schema"
  );
  let slides = schema.presets?.children;
  assert.ok(slides);
  assert.deepEqual(
    slides.map((slide) => slide.desktopImage.url),
    [
      "/sections/image-banner/soundbar.png",
      "/sections/image-banner/headphones.png",
      "/sections/image-banner/speaker.png",
    ],
  );
  for (let slide of slides) {
    assert.equal("buttonUrl" in slide ? slide.buttonUrl : "", "");
    assert.ok(slide.buttonLabel);
  }
  let buttonUrl = slideshowSlideSchema.settings
    ?.flatMap((group) => group.inputs)
    .find((input) => input.name === "buttonUrl");
  assert.equal(buttonUrl?.defaultValue, "");
});
