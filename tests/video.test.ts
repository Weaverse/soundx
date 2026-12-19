import assert from "node:assert/strict";
import { test } from "node:test";
import {
  TranslationProvider,
  type WeaverseNextComponentData,
  type WeaverseNextLoaderData,
} from "@weaverse/hydrogen/next";
import { createWeaverseNextServerClient } from "@weaverse/hydrogen/next/server";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { WeaversePage } from "../src/lib/weaverse/page";
import { SECTION_SCHEMAS } from "../src/lib/weaverse/section-schemas";
import Video from "../src/sections/video";

test("Video preserves Studio identity and renders the selected layout and media", () => {
  let props = {
    "data-wv-id": "video-section",
    "data-wv-type": "video",
    dataContext: { internal: true },
    video: { url: "https://example.com/background.mp4" },
    eyebrow: "New in",
    heading: "Your music tuned your way",
    buttonLabel: "Shop New Arrivals",
    buttonUrl: "/collections/new-arrivals",
  };
  let fullWidth = renderToStaticMarkup(
    createElement(TranslationProvider, {
      staticContent: {},
      // biome-ignore lint/correctness/noChildrenProp: TranslationProvider requires children in its props.
      children: createElement(Video, { ...props, layout: "full-width" }),
    }),
  );
  assert.match(fullWidth, /data-wv-id="video-section"/);
  assert.match(fullWidth, /data-video-layout="full-width"/);
  assert.match(fullWidth, />New in</);
  assert.match(fullWidth, /<video[^>]*background\.mp4/);
  assert.match(fullWidth, /<video[^>]*muted=""[^>]*loop=""/);
  assert.match(fullWidth, /href="\/collections\/new-arrivals"/);
  assert.doesNotMatch(fullWidth, /dataContext/);

  let contained = renderToStaticMarkup(
    createElement(TranslationProvider, {
      staticContent: {},
      // biome-ignore lint/correctness/noChildrenProp: TranslationProvider requires children in its props.
      children: createElement(Video, props),
    }),
  );
  assert.match(contained, /data-video-layout="contained"/);
  assert.doesNotMatch(contained, />New in</);
  for (let markup of [contained, fullWidth]) {
    assert.match(
      markup,
      /<button[^>]*soundx-video-action max-w-full wrap-anywhere absolute bottom-1 end-4 z-10[^>]*>Play video<\/button>/,
    );
    assert.doesNotMatch(
      markup,
      /<video[^>]*\s(?:autoplay|controls)(?:[\s=>])/i,
    );
  }
});

test("Manual Video renders a visible localized button below the separate CTA in both layouts", () => {
  for (let layout of ["contained", "full-width"] as const) {
    let providerProps = {
      staticContent: { video: { play: "Lire la vidéo" } },
      children: createElement(Video, {
        "data-wv-id": "manual-video",
        layout,
        autoplay: false,
        video: { url: " https://example.com/background.mp4 " },
        poster: {
          id: "desktop-poster",
          altText: "",
          previewSrc: "/poster.jpg",
          url: "/poster.jpg",
          width: 1200,
          height: 800,
        },
        mobilePoster: {
          id: "mobile-poster",
          altText: "",
          previewSrc: "/mobile-poster.jpg",
          url: "/mobile-poster.jpg",
          width: 600,
          height: 800,
        },
        buttonLabel: "Shop now",
        buttonUrl: "/collections/all",
        contentWidth: "fixed",
        verticalPadding: "medium",
        height: "custom",
        heightOnDesktop: 700,
        contentPosition: "bottom right",
        overlayOpacity: 0,
      }),
    };
    let markup = renderToStaticMarkup(
      createElement(TranslationProvider, providerProps),
    );

    let mediaId = markup.match(/<video[^>]*\sid="([^"]+)"/)?.[1];
    assert.ok(mediaId);
    let buttons = markup.match(/<button\b[^>]*>.*?<\/button>/g);
    assert.equal(buttons?.length, 1);
    assert.match(
      markup,
      /<button[^>]*type="button"[^>]*soundx-video-action max-w-full wrap-anywhere"[^>]*>Lire la vidéo<\/button>/,
    );
    assert.ok(buttons?.[0].includes(`aria-controls="${mediaId}"`));
    assert.match(markup, /href="\/collections\/all">Shop now<\/a><button/);
    assert.match(
      markup,
      /<video[^>]*src="https:\/\/example\.com\/background\.mp4"/,
    );
    assert.match(markup, /data-wv-id="manual-video"/);
    assert.match(markup, /<source[^>]*url=%2Fmobile-poster\.jpg/);
    assert.match(markup, /<img[^>]*url=%2Fposter\.jpg/);
    assert.match(markup, /<video[^>]*class="[^"]*\binvisible\b/);
    assert.doesNotMatch(
      markup,
      /\s(?:autoplay|contentwidth|verticalpadding|heightondesktop|contentposition|overlayopacity)="/i,
    );
  }
});

test("Video falls back to Play video and omits the control for a blank source", () => {
  let providerProps = {
    staticContent: {},
    children: createElement(Video, {
      autoplay: false,
      video: { url: "/video.mp4" },
    }),
  };
  let manual = renderToStaticMarkup(
    createElement(TranslationProvider, providerProps),
  );
  let posterOnly = renderToStaticMarkup(
    createElement(Video, { autoplay: false, video: { url: " " } }),
  );

  assert.match(manual, /<button[^>]*>Play video<\/button>/);
  assert.doesNotMatch(posterOnly, /<(?:video|button)\b/);
  assert.match(posterOnly, /<img[^>]*url=%2Fsections%2Fvideo%2Fcontained\.png/);
});

test("Video applies a custom radius only when rounded corners are enabled", () => {
  let enabled = renderToStaticMarkup(
    createElement(Video, { enableRadius: true, cornerRadius: 24 }),
  );
  let disabled = renderToStaticMarkup(
    createElement(Video, { enableRadius: false, cornerRadius: 24 }),
  );

  assert.match(
    enabled,
    /class="soundx-video-frame[^"]*" style="border-radius:24px"/,
  );
  assert.doesNotMatch(disabled, /border-radius/);
});

async function videoPreview() {
  let data = await createWeaverseNextServerClient({
    components: SECTION_SCHEMAS.map((schema) => ({
      schema,
      default: () => null,
    })),
    projectId: "video-test",
    requestContext: { isPreviewMode: true, sectionType: "video" },
    fetch: async () => {
      throw new Error("A section preview should use its registered presets");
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

function renderSavedVideo(data: WeaverseNextLoaderData, studio = false) {
  let saved: WeaverseNextLoaderData = JSON.parse(JSON.stringify(data));
  saved.configs = {
    ...saved.configs,
    isPreviewMode: false,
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
      createElement(WeaversePage, { data: saved, projectId: "video-test" }),
    ),
  );
}

function renderedVideoBlocks(html: string) {
  return Array.from(
    html.matchAll(/data-wv-id="([^"]+)" data-wv-type="video-[^"]+"/g),
    ([, id]) => id,
  );
}

test("The SDK creates four direct Video blocks and renders the visible Studio identities", async () => {
  let data = await videoPreview();
  let video = item(data, "video");
  let subheading = item(data, "video-subheading");
  let heading = item(data, "video-heading");
  let paragraph = item(data, "video-paragraph");
  let button = item(data, "video-button");

  assert.deepEqual(video.children, [
    { id: subheading.id },
    { id: heading.id },
    { id: paragraph.id },
    { id: button.id },
  ]);
  assert.equal(
    data.page.items.some(({ type }) => type === "video-content"),
    false,
  );
  assert.equal(button.data?.url, "");

  let contained = renderSavedVideo(data, true);
  assert.deepEqual(renderedVideoBlocks(contained), [
    heading.id,
    paragraph.id,
    button.id,
  ]);
  assert.match(contained, /<h2[^>]*>Music on the Go<\/h2>/);
  assert.match(
    contained,
    /<p[^>]*>When you want to experience the world\.<\/p>/,
  );
  assert.match(contained, /<button[^>]*disabled=""[^>]*>Shop Now<\/button>/);

  video.data = { ...video.data, layout: "full-width" };
  let fullWidth = renderSavedVideo(data);
  assert.deepEqual(renderedVideoBlocks(fullWidth), [
    subheading.id,
    heading.id,
    paragraph.id,
  ]);
  assert.match(fullWidth, /<p[^>]*>New in<\/p>/);
  assert.match(
    fullWidth,
    /<h2[^>]*text-heading-h3 md:text-heading-h2[^>]*>Music on the Go<\/h2>/,
  );
  assert.doesNotMatch(fullWidth, /Shop Now|soundx-video-button/);

  heading.data = { ...heading.data, level: "h1" };
  let customHeading = renderSavedVideo(data);
  assert.match(
    customHeading,
    /<h1[^>]*text-heading-h1[^>]*>Music on the Go<\/h1>/,
  );
  assert.doesNotMatch(customHeading, /md:text-heading-h2/);
});

test("Reopened Video blocks retain repeated items, authored order, and independent edits", async () => {
  let data = await videoPreview();
  let video = item(data, "video");
  let heading = item(data, "video-heading");
  let paragraph = item(data, "video-paragraph");
  let button = item(data, "video-button");
  let extra: WeaverseNextComponentData = {
    id: "extra-video-heading",
    type: heading.type,
    data: {
      content: "Another heading",
      internal: "filtered",
    },
  };
  let extraParagraph: WeaverseNextComponentData = {
    id: "extra-video-paragraph",
    type: paragraph.type,
    data: { content: "Another paragraph", textColor: "#215586" },
  };
  heading.data = {
    content: "Edited heading",
    level: "h4",
    textColor: "#5e4723",
  };
  button.data = { label: "Edited action", url: "/collections/all" };
  video.children = [paragraph, extra, button, heading, extraParagraph].map(
    ({ id }) => ({ id }),
  );
  data.page.items.push(extra, extraParagraph);

  let beforeRemoval = renderSavedVideo(data);
  assert.deepEqual(renderedVideoBlocks(beforeRemoval), [
    paragraph.id,
    extra.id,
    button.id,
    heading.id,
    extraParagraph.id,
  ]);
  assert.match(
    beforeRemoval,
    /<h4[^>]*font-heading text-heading-h4[^>]*style="color:#5e4723">Edited heading<\/h4>/,
  );
  assert.match(
    beforeRemoval,
    /<h2[^>]*font-heading text-heading-h3[^>]*style="color:#FFFFFF">Another heading<\/h2>/,
  );
  assert.match(
    beforeRemoval,
    /<p[^>]*style="color:#FFFFFF">When you want to experience the world\.<\/p>/,
  );
  assert.match(
    beforeRemoval,
    /<p[^>]*style="color:#215586">Another paragraph<\/p>/,
  );
  assert.match(beforeRemoval, /href="\/collections\/all">Edited action<\/a>/);
  assert.doesNotMatch(beforeRemoval, /\binternal=/);

  video.children = video.children.filter(({ id }) => id !== button.id);
  data.page.items = data.page.items.filter(({ id }) => id !== button.id);
  let afterRemoval = renderSavedVideo(data, true);
  assert.deepEqual(renderedVideoBlocks(afterRemoval), [
    paragraph.id,
    extra.id,
    heading.id,
    extraParagraph.id,
  ]);
  assert.doesNotMatch(
    afterRemoval,
    /Edited action|Shop Now|soundx-video-button/,
  );
});

test("Saved nested Video still renders and stays empty when its old blocks are removed or hidden", async () => {
  let data = await videoPreview();
  let video = item(data, "video");
  let content: WeaverseNextComponentData = {
    id: "old-video-content",
    type: "video-content",
    children: video.children,
  };
  video.children = [{ id: content.id }];
  data.page.items.push(content);
  video.data = {
    ...video.data,
    layout: "full-width",
    heading: "Legacy heading",
    description: "Legacy description",
    buttonLabel: "Legacy action",
    buttonUrl: "/collections/all",
  };
  let nested = renderSavedVideo(data, true);
  assert.deepEqual(renderedVideoBlocks(nested), [
    content.id,
    ...(content.children ?? []).map(({ id }) => id),
  ]);
  assert.match(nested, />Music on the Go</);
  let legacyContent = {
    ...content,
    childIds: content.children?.map(({ id }) => id),
  };
  data.page.items = data.page.items.map((entry) =>
    entry === content ? legacyContent : entry,
  );
  legacyContent.children = undefined;
  assert.deepEqual(
    renderedVideoBlocks(renderSavedVideo(data, true)),
    renderedVideoBlocks(nested),
  );
  legacyContent.children = [];
  assert.deepEqual(renderedVideoBlocks(renderSavedVideo(data, true)), [
    content.id,
  ]);
  data.page.items = data.page.items.map((entry) =>
    entry === legacyContent ? content : entry,
  );
  let originalItems = data.page.items;
  let leaves = content.children;
  for (let state of [
    "removed Content",
    "hidden Content",
    "empty Content",
    "hidden leaves",
  ]) {
    video.children = state === "removed Content" ? [] : [{ id: content.id }];
    content.__hidden = state === "hidden Content";
    content.children = state === "empty Content" ? [] : leaves;
    data.page.items = originalItems.flatMap((entry) => {
      let isLeaf = leaves?.some(({ id }) => id === entry.id);
      if (state === "removed Content" && entry === content) return [];
      if ((state === "removed Content" || state === "empty Content") && isLeaf)
        return [];
      return state === "hidden leaves" && isLeaf
        ? [{ ...entry, data: { ...entry.data, __hidden: true } }]
        : [entry];
    });
    let html = renderSavedVideo(data, true);
    assert.deepEqual(
      renderedVideoBlocks(html),
      state === "empty Content" || state === "hidden leaves"
        ? [content.id]
        : [],
      state,
    );
    assert.doesNotMatch(
      html,
      /Legacy|New in|Music on the Go|experience the world|Shop Now/,
      state,
    );
  }
});

test("Saved legacy Video uses authored flat fields and preserves intentionally blank values", async () => {
  let data = await videoPreview();
  let video = item(data, "video");
  let fields = {
    layout: "full-width",
    eyebrow: "Original eyebrow",
    heading: "Original heading",
    description: "Original description",
    buttonLabel: "Original action",
    buttonUrl: "/collections/original",
  };
  for (let marker of [{}, { useContentBlocks: false }]) {
    video.data = { ...fields, ...marker };
    let legacy = renderSavedVideo(data);
    assert.deepEqual(renderedVideoBlocks(legacy), []);
    assert.match(
      legacy,
      />Original eyebrow<.*>Original heading<.*>Original description</,
    );
    assert.match(legacy, /href="\/collections\/original">Original action<\/a>/);

    video.data = {
      ...video.data,
      eyebrow: "",
      heading: "",
      description: "",
      buttonLabel: "",
      buttonUrl: "",
    };
    let blank = renderSavedVideo(data, true);
    assert.doesNotMatch(
      blank,
      /Original|New in|Music on the Go|experience the world|Shop Now|<button\b/,
    );
  }

  video.data = { ...fields, useContentBlocks: true };
  let optedIn = renderSavedVideo(data);
  assert.match(optedIn, />Music on the Go</);
  assert.doesNotMatch(optedIn, /Original/);

  video.children = [];
  let emptied = renderSavedVideo(data);
  assert.doesNotMatch(emptied, /Original|Music on the Go/);
});

test("Saved Video actions render a shopper link and keep a no-URL button only in Studio", async () => {
  let data = await videoPreview();
  let button = item(data, "video-button");
  button.data = {
    label: "Watch",
    url: " /collections/all ",
    horizontalPadding: 0,
  };
  assert.match(
    renderSavedVideo(data),
    /<a[^>]*style="padding-inline:0"[^>]*href="\/collections\/all"[^>]*>Watch<\/a>/,
  );

  let video = item(data, "video");
  video.data = {
    ...video.data,
    layout: "full-width",
    autoplay: false,
    video: { url: "/saved-video.mp4" },
  };
  let fullWidth = renderSavedVideo(data);
  assert.match(fullWidth, /href="\/collections\/all"[^>]*>Watch<\/a>/);
  assert.doesNotMatch(fullWidth, /padding-inline/);
  assert.match(fullWidth, /<video[^>]*src="\/saved-video.mp4"/);
  assert.match(
    fullWidth,
    /<button[^>]*aria-controls="[^"]+"[^>]*>Play video<\/button>/,
  );
  let studio = renderSavedVideo(data, true);
  assert.doesNotMatch(studio, /aria-controls=|>Play video</);
  assert.ok(renderedVideoBlocks(studio).includes(button.id));

  button.data.url = " ";
  assert.doesNotMatch(renderSavedVideo(data), /Watch/);
  assert.match(
    renderSavedVideo(data, true),
    /<button[^>]*disabled=""[^>]*>Watch<\/button>/,
  );
});
