import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createWeaverseNextClient,
  type WeaverseNextLoaderData,
  WeaverseNextRenderer,
} from "@weaverse/hydrogen/next";
import { createWeaverseNextServerClient } from "@weaverse/hydrogen/next/server";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { WEAVERSE_COMPONENTS } from "../src/lib/weaverse/components";
import { WeaversePage } from "../src/lib/weaverse/page";
import { SECTION_SCHEMAS } from "../src/lib/weaverse/section-schemas";
import CollectionList from "../src/sections/collection-list";
import CollectionItem from "../src/sections/collection-list/collection-item";
import {
  COLLECTION_LIST_BLOCK_TYPES,
  collectionItemSchema,
} from "../src/sections/collection-list/schema";

async function preview() {
  let data = await createWeaverseNextServerClient({
    components: SECTION_SCHEMAS.map((schema) => ({
      schema,
      default: () => null,
    })),
    projectId: "collection-list-test",
    requestContext: { isPreviewMode: true, sectionType: "collection-list" },
    fetch: async () => {
      throw new Error("Section Preview should use the registered presets");
    },
  }).loadPage();
  assert.ok(data);
  let section = data.page.items.find(({ type }) => type === "collection-list");
  assert.ok(section);
  let leaves = (section.children ?? []).map(({ id }) => {
    let leaf = data.page.items.find((item) => item.id === id);
    assert.ok(leaf);
    return leaf;
  });
  return { data, section, leaves };
}

function render(
  data: WeaverseNextLoaderData,
  studio = true,
  dataContext?: Record<string, unknown>,
) {
  let saved: WeaverseNextLoaderData = JSON.parse(JSON.stringify(data));
  saved.configs = {
    ...saved.configs,
    isPreviewMode: studio,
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
      createElement(WeaverseNextRenderer, {
        client: createWeaverseNextClient({
          components: WEAVERSE_COMPONENTS,
          projectId: "collection-list-test",
          requestContext: { isDesignMode: studio, isPreviewMode: studio },
        }),
        data: saved,
        dataContext,
      }),
    ),
  );
}

function itemIds(html: string) {
  return Array.from(
    html.matchAll(/data-wv-id="([^"]+)" data-wv-type="collection-list-item"/g),
    ([, id]) => id,
  );
}

test("SDK Section Preview creates six direct Collection List leaves", async () => {
  let { data, section, leaves } = await preview();
  let [heading, link, eyebrow, ...items] = leaves;
  assert.equal(data.page.items.length, 8);
  assert.equal(section.data?.layout, "hover-preview");
  assert.equal(section.data?.useContentBlocks, true);
  assert.deepEqual(
    leaves.map(({ type }) => type),
    [
      ...Object.values(COLLECTION_LIST_BLOCK_TYPES),
      "collection-list-item",
      "collection-list-item",
      "collection-list-item",
    ],
  );
  assert.ok(leaves.every(({ children }) => children?.length === 0));
  assert.deepEqual(heading.data, { content: "Collections" });
  assert.deepEqual(link.data, { label: "View all collections", url: "" });
  assert.deepEqual(eyebrow.data, { content: "MUSIC ON YOUR WAY" });
  assert.deepEqual(
    items.map(({ data }) => data),
    [{ previewIndex: 0 }, { previewIndex: 1 }, { previewIndex: 2 }],
  );

  let html = render(data);
  assert.match(
    html,
    /<header[^>]*>.*<h2[^>]*>Collections<\/h2><span[^>]*>View all collections<\/span><\/header>/,
  );
  assert.deepEqual(
    itemIds(html),
    items.map(({ id }) => id),
  );
  assert.doesNotMatch(html, /MUSIC ON YOUR WAY/);
  assert.doesNotMatch(render(data, false), /View all collections/);
  link.data = { label: "View all collections", url: " /collections " };
  assert.match(
    render(data, false),
    /<a[^>]*href="\/collections"[^>]*>View all collections<\/a>/,
  );
});

test("Collection title color edits and resets only the image card name", async () => {
  let { data, section, leaves } = await preview();
  let item = leaves[3];
  let inputs =
    collectionItemSchema.settings?.find(({ group }) => group === "Layout")
      ?.inputs ?? [];
  let placementIndex = inputs.findIndex(
    ({ name }) => name === "titlePlacement",
  );
  assert.equal(inputs[placementIndex + 1]?.name, "titleColor");
  assert.equal(inputs[placementIndex + 1]?.type, "color");
  assert.equal(inputs[placementIndex + 1]?.defaultValue, "");
  section.data = { ...section.data, layout: "image-cards" };
  for (let titlePlacement of ["on-image", "below-image"]) {
    item.data = { ...item.data, titlePlacement, titleColor: "#123abc" };
    let edited = render(data);
    assert.match(edited, /<span style="color:#123abc">Speakers<\/span>/);
    assert.equal((edited.match(/#123abc/g) ?? []).length, 1);
    item.data.titleColor = "";
    assert.doesNotMatch(render(data), /style="color:/);
  }
  item.data = { ...item.data, titleColor: "#123abc" };
  for (let layout of [
    "hover-preview",
    "background-switch",
    "scrolling-collections",
  ]) {
    section.data = { ...section.data, layout };
    let html = render(data);
    assert.match(html, /Speakers/);
    assert.doesNotMatch(html, /#123abc/);
  }
});

test("Background switch places one shared eyebrow anchor on the first item using it", async () => {
  let { data, section, leaves } = await preview();
  let [, , eyebrow, first, second, third] = leaves;
  section.data = {
    ...section.data,
    layout: "background-switch",
    eyebrow: "Legacy eyebrow",
  };
  first.data = { ...first.data, eyebrow: "  Custom eyebrow  " };
  second.data = { ...second.data, eyebrow: "  " };
  eyebrow.data = { content: "  Shared eyebrow  " };
  let anchor = `data-wv-id="${eyebrow.id}"`;
  function checkAnchor(expectedId: string, count: number) {
    let html = render(data);
    let item = html.match(
      new RegExp(`<li[^>]*data-wv-id="${expectedId}"[^>]*>.*?</li>`),
    )?.[0];
    assert.ok(item?.includes(anchor));
    assert.equal(html.split(anchor).length - 1, 1);
    assert.equal((html.match(/>Shared eyebrow</g) ?? []).length, count);
    assert.doesNotMatch(html, /Legacy eyebrow/);
  }
  checkAnchor(second.id, 2);
  assert.match(render(data), />Custom eyebrow</);
  section.children = [third, ...leaves.slice(0, 5)].map(({ id }) => ({ id }));
  checkAnchor(third.id, 2);
  third.__hidden = true;
  checkAnchor(second.id, 1);
  second.data = { ...second.data, eyebrow: "Another override" };
  let overridden = render(data);
  assert.ok(overridden.includes(`<span hidden=""><span ${anchor}`));
  assert.ok(!overridden.slice(overridden.indexOf("<ul")).includes(anchor));

  second.data.eyebrow = "";
  eyebrow.data.content = "";
  assert.doesNotMatch(render(data), /Shared eyebrow|Legacy eyebrow/);
  eyebrow.data.content = "Hidden eyebrow";
  eyebrow.__hidden = true;
  assert.doesNotMatch(render(data), /Hidden eyebrow|Legacy eyebrow/);
  assert.doesNotMatch(render(data), new RegExp(anchor));
  section.children = section.children.filter(({ id }) => id !== eyebrow.id);
  eyebrow.data = { content: "Deleted eyebrow" };
  eyebrow.__hidden = false;
  assert.doesNotMatch(render(data), /Deleted eyebrow|Legacy eyebrow/);
  assert.doesNotMatch(render(data), new RegExp(anchor));
  assert.deepEqual(itemIds(render(data)), [first.id, second.id]);
});

test("Shared eyebrow uses the SDK's translated and connected text in every copy", async () => {
  let { data, section, leaves } = await preview();
  let [, , eyebrow] = leaves;
  section.data = { ...section.data, layout: "background-switch" };
  data.page.translationMap = {
    [eyebrow.id]: {
      content: {
        originalValue: "MUSIC ON YOUR WAY",
        translatedValue: "{{root.sharedEyebrow}}",
      },
    },
  };
  let html = render(data, true, {
    root: { sharedEyebrow: "Resolved eyebrow" },
  });
  assert.equal((html.match(/>Resolved eyebrow</g) ?? []).length, 3);
  assert.equal(html.split(`data-wv-id="${eyebrow.id}"`).length - 1, 1);
  assert.doesNotMatch(html, /MUSIC ON YOUR WAY|\{\{root/);
});

test("Collection List retains marquee item order, legacy blanks and block deletions", async () => {
  let { data, section, leaves } = await preview();
  let [, , , first, second, third] = leaves;
  section.children = [third, ...leaves.slice(0, 5)].map(({ id }) => ({ id }));
  section.data = { ...section.data, layout: "scrolling-collections" };
  let marquee = render(data);
  assert.deepEqual(itemIds(marquee), [third.id, first.id, second.id]);
  assert.match(
    marquee,
    /soundx-marquee-group[^>]*>.*Home Theater.*Speakers.*Headphones.*<\/ul>/,
  );
  assert.doesNotMatch(
    marquee,
    /collection-list-heading|collection-list-view-all|collection-list-eyebrow/,
  );

  for (let marker of [{}, { useContentBlocks: false }]) {
    section.data = {
      ...marker,
      heading: "",
      linkLabel: "",
      linkUrl: "/ignored",
      eyebrow: "",
    };
    assert.doesNotMatch(render(data), /<header|View all collections|\/ignored/);
    section.data.layout = "background-switch";
    assert.doesNotMatch(render(data), /MUSIC ON YOUR WAY/);
  }
  section.data = {
    useContentBlocks: true,
    heading: "Legacy heading",
    linkLabel: "Legacy link",
  };
  section.children = [first, second, third].map(({ id }) => ({ id }));
  let deleted = render(data);
  assert.doesNotMatch(
    deleted,
    /<header|Legacy heading|Legacy link|View all collections/,
  );
  assert.deepEqual(itemIds(deleted), [first.id, second.id, third.id]);
  section.children = [];
  section.childIds = leaves.map(({ id }) => id);
  assert.deepEqual(itemIds(render(data)), []);
  section.data.layout = "scrolling-collections";
  assert.doesNotMatch(render(data), /Speakers|Headphones|Home Theater/);
});

test("Collection List renders authored blocks in order and keeps their Studio identity", () => {
  let item = {
    title: "Speakers",
    href: "https://shop.example/collections/speakers",
    imageUrl: "https://shop.example/collection.png",
    productCount: 24,
  };
  let html = renderToStaticMarkup(
    createElement(
      CollectionList,
      {
        layout: "image-cards",
        enableDesktopZoom: false,
        "data-wv-id": "section",
      },
      createElement(CollectionItem, {
        "data-wv-id": "empty",
      }),
      createElement(CollectionItem, {
        "data-wv-id": "speakers",
        loaderData: item,
      }),
    ),
  );
  assert.match(html, /<section[^>]*data-wv-id="section"/);
  assert.match(
    html,
    /<li[^>]*data-wv-id="empty"[^>]*hidden.*<li[^>]*data-wv-id="speakers"/,
  );
  assert.match(html, /href="https:\/\/shop.example\/collections\/speakers"/);
  assert.match(html, /src="https:\/\/shop.example\/collection.png"/);
  assert.match(html, /<img[^>]*object-position:center center/);
  assert.match(
    html,
    /<a [^>]*><span[^>]*><img[^>]*\/><\/span><span[^>]*>.*Speakers.*<\/a>/,
  );
  assert.doesNotMatch(html, /data-collection-zoom|\(24\)/);
});

test("Image cards keep the crop and below-image title in a single link", () => {
  let html = renderToStaticMarkup(
    createElement(
      CollectionList,
      { layout: "image-cards" },
      createElement(CollectionItem, {
        titlePlacement: "below-image",
        imagePosition: "top right",
        showProductCount: true,
        loaderData: {
          title: "Headphones",
          href: "/collections/headphones",
          imageUrl: "/headphones.png",
          productCount: 8,
        },
      }),
    ),
  );
  let links = html.match(/<a\b[^>]*>.*?<\/a>/g) ?? [];
  assert.equal(links.length, 1);
  assert.match(links[0], /href="\/collections\/headphones"/);
  assert.match(
    links[0],
    /<img[^>]*object-position:top right[^>]*\/><\/span><\/span>.*Headphones/,
  );
  assert.doesNotMatch(html, /\(8\)/);
});

test("Hover preview shows collections that have no Online Store URL", () => {
  let html = renderToStaticMarkup(
    createElement(
      CollectionList,
      { layout: "hover-preview" },
      createElement(CollectionItem, {
        loaderData: { title: "Headphones", productCount: 8 },
      }),
    ),
  );

  assert.match(html, /data-collection-ready/);
  assert.match(html, /Headphones/);
  assert.match(html, /\(8\)/);
  assert.doesNotMatch(html, /href=/);
});

test("Scrolling collections reuse loader data without duplicating Studio identities", () => {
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
        projectId: "marquee-test",
        data: {
          page: {
            id: "marquee-page",
            rootId: "collections",
            items: [
              {
                id: "collections",
                type: "collection-list",
                children: [
                  { id: "speakers" },
                  { id: "headphones" },
                  { id: "empty" },
                ],
                data: {
                  layout: "scrolling-collections",
                  heading: "Hidden heading",
                },
              },
              {
                id: "speakers",
                type: "collection-list-item",
                data: {
                  image: { url: "https://shop.example/custom.png" },
                  imagePosition: "bottom left",
                  showProductCount: false,
                },
                loaderData: {
                  title: "Speakers",
                  handle: "speakers",
                  href: "https://shop.example/collections/legacy-speakers",
                  productCount: 43,
                  imageUrl: "https://shop.example/collection.png",
                },
              },
              {
                id: "headphones",
                type: "collection-list-item",
                data: { imagePosition: "top right" },
                loaderData: {
                  title: "Headphones",
                  handle: "headphones",
                  productCount: 0,
                },
              },
              {
                id: "empty",
                type: "collection-list-item",
                data: {},
                loaderData: null,
              },
            ],
          },
        },
      }),
    ),
  );
  for (let [id, title, count] of [
    ["speakers", "Speakers", false],
    ["headphones", "Headphones", true],
  ] as const) {
    assert.equal(
      (html.match(new RegExp(`data-wv-id="${id}"`, "g")) ?? []).length,
      1,
    );
    let links =
      html.match(
        new RegExp(`<a [^>]*href="/collections/${id}"[^>]*>.*?</a>`, "g"),
      ) ?? [];
    assert.equal(links.length, 12);
    assert.equal(
      links.filter((link) => link.includes('tabindex="-1"')).length,
      11,
    );
    for (let link of links) {
      assert.ok(link.includes(title));
      assert.equal(link.includes("(0)"), count);
      assert.doesNotMatch(link, /\(43\)/);
    }
  }
  assert.equal((html.match(/class="soundx-marquee-row"/g) ?? []).length, 4);
  assert.match(html, /aria-hidden="true".*tabindex="-1"/);
  assert.doesNotMatch(
    html,
    /Hidden heading|soundx-collection-title-active|<img/,
  );
});
