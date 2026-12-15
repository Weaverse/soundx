import { mock } from "bun:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

mock.module("server-only", () => ({}));
mock.module("next/server", () => ({ connection: async () => {} }));
mock.module("next/headers", () => ({
  headers: async () => new Headers({ host: "shop.example" }),
}));
let navigation = await import("next/navigation");
mock.module("next/navigation", () => ({
  ...navigation,
  useRouter: () => ({}),
  notFound: () => {
    throw new Error("TEST_NOT_FOUND");
  },
}));

process.env.PUBLIC_SITE_URL = "https://sound.example";
let source;
let node = {
  id: "article-id",
  handle: "shared",
  title: "Headphones",
  publishedAt: "2026-12-12T01:00:00Z",
  authorV2: { name: "Melina Douglas" },
  excerpt: "Excerpt",
  contentHtml: `<h1>Overview</h1><p style="display:none" onclick="bad()">Content
    <a href="../news?a=1&amp;b=2">News</a><a href="javascript:bad()">bad link</a></p>
    <figure><img src="/media/a.jpg" onerror="bad()"><figcaption>Photo</figcaption></figure>
    <img src="https://cdn.example/photo.jpg"><img src="//bad.example">
    <img src="http://bad.example"><img src="https://bad.example/pixel" width="1">
    <style>bad()</style><script>bad()</script><iframe src="https://bad.example"></iframe>`,
  image: null,
  seo: { title: "Shop title" },
};
mock.module("../../src/lib/storefront/shopify/client.ts", () => ({
  createShopifyReadClient: () => ({
    graphql: async (query, { variables }) => {
      assert.match(query, /blog\(handle: \$blogHandle\)/);
      assert.match(query, /articleByHandle\(handle: \$articleHandle\)/);
      assert.equal(variables.articleHandle, "shared");
      if (source instanceof Error) throw source;
      let handle = variables.blogHandle;
      return (
        source ?? {
          data: {
            blog: {
              handle,
              articleByHandle: { ...node, title: `${handle} headphones` },
            },
          },
        }
      );
    },
  }),
}));

let project = { id: "blog-project", name: "SoundX", weaverseShopId: "shop" };
process.env.WEAVERSE_PROJECT_ID = project.id;
process.env.WEAVERSE_HOST = "https://weaverse.example";
process.env.PRIVATE_STOREFRONT_API_TOKEN = "fixture-only";
let root = { id: "main", type: "main", children: [{ id: "post" }] };
let section = { id: "post", type: "blog-post", data: {} };
let page = {
  id: "article-page",
  rootId: root.id,
  items: [root, section],
  seo: { title: "Studio title", canonicalUrl: "https://other.example" },
};
globalThis.fetch = async (input) => {
  assert.match(String(input), /\/api\/public\/project$/);
  return Response.json({ page, project });
};

let { WeaverseNextRootProvider } = await import("@weaverse/hydrogen/next");
let { themeSchema } = await import("../../src/lib/weaverse/theme-schema");
let { clientRequestContext } = await import(
  "../../src/lib/weaverse/request-context"
);
let { schema } = await import("../../src/sections/main-article/schema");
let { default: ArticlePage, generateMetadata } = await import(
  "../../src/app/blogs/[blogHandle]/[articleHandle]/page"
);
function props(blogHandle = "news", search = {}) {
  return {
    params: Promise.resolve({ blogHandle, articleHandle: "shared" }),
    searchParams: Promise.resolve({ tag: ["a", "b"], ...search }),
  };
}
function resolve(input = props()) {
  let child = ArticlePage(input).props.children.props.children;
  return child.type(child.props);
}
function render(element) {
  return renderToStaticMarkup(
    createElement(WeaverseNextRootProvider, { themeSchema }, element),
  );
}

assert.equal(schema.type, "blog-post");
assert.equal(schema.title, "Main Article");
assert.equal(schema.limit, 1);
assert.equal(
  schema.enabled({ group: "body", page: { type: "ARTICLE" } }),
  true,
);
assert.equal(schema.enabled({ group: "body", page: { type: "BLOG" } }), false);
assert.equal(
  schema.enabled({ group: "header", page: { type: "ARTICLE" } }),
  false,
);

let [one, two] = await Promise.all([resolve(), resolve(props("âm-thanh"))]);
for (let [element, blog] of [
  [one, "news"],
  [two, "âm-thanh"],
]) {
  let path = `/blogs/${encodeURIComponent(blog)}`;
  let context = clientRequestContext(element.props.data);
  assert.equal(context.pathname, `${path}/shared`);
  assert.equal(context.handle, "shared");
  assert.equal(context.pageType, "ARTICLE");
  assert.equal(context.i18n.locale, "en-US");
  assert.deepEqual(context.searchParams.getAll("tag"), ["a", "b"]);
  assert.deepEqual(Object.keys(element.props.dataContext), ["article"]);
  let { article } = element.props.dataContext;
  assert.equal(article.title, `${blog} headphones`);
  assert.equal(article.blogHref, path);
  assert.equal(article.canonical, `https://sound.example${path}/shared`);
  assert.doesNotMatch(
    JSON.stringify(element.props),
    /bad\(\)|bad\.example|javascript:|fixture-only|onclick|onerror|display:none/,
  );
  let html = render(element);
  assert.ok(html.includes(`href="${path}"`));
  assert.ok(html.includes(encodeURIComponent(article.canonical)));
  assert.match(html, /data-wv-id="post" data-wv-type="blog-post"/);
  assert.equal(html.match(/<h1\b/g)?.length, 1);
  assert.match(html, /<h2>Overview<\/h2>/);
  assert.match(html, /href="\/blogs\/news\?a=1&amp;b=2"/);
  assert.match(html, /<figure><img src="\/media\/a.jpg"/);
  assert.match(html, /https:\/\/cdn.example\/photo.jpg/);
  assert.equal(html.match(/Dec 12, 2026/g)?.length, 2);
  assert.equal(html.match(/target="_blank"/g)?.length, 3);
  assert.doesNotMatch(html, /loaderData=|overlayOpacity=|showShare=/);
}
let metadata = await generateMetadata(props());
assert.equal(metadata.title, "Studio title");
assert.equal(metadata.description, "Excerpt");
assert.equal(
  metadata.alternates.canonical,
  "https://sound.example/blogs/news/shared",
);
assert.equal(metadata.openGraph.url, metadata.alternates.canonical);

let related = { id: "related", type: "related-articles", data: {} };
page.items.push(related);
root.children.push({ id: related.id });
let composed = (await resolve()).props.data.page;
assert.deepEqual(composed.items[0].children, root.children);
assert.equal(composed.items[2].id, related.id);
assert.equal(composed.items[2].type, related.type);
assert.notEqual(composed.items[2].__hidden, true);
page.items.pop();
root.children.pop();

node.image = { url: "javascript:bad()", altText: "Unsafe cover" };
node.authorV2 = null;
section.data = { eyebrow: "", showMeta: false, showShare: false };
let html = render(await resolve());
assert.doesNotMatch(html, /ARTICLE|Melina| \| |target="_blank"|Unsafe cover/);
assert.equal(html.match(/Dec 12, 2026/g)?.length, 1);
root.children = [];
root.childIds = ["post"];
assert.doesNotMatch(render(await resolve()), /Overview/);
root.children = [{ id: "post" }];
section.deleted = true;
assert.doesNotMatch(render(await resolve()), /Overview/);
page = null;
assert.equal(await resolve(), null);
assert.equal((await generateMetadata(props())).title, "Shop title");
let design = await resolve(props("news", { isDesignMode: "true" }));
assert.ok(design.props.data.isFallback);
let preview = await resolve(
  props("audio", { isPreviewMode: "true", sectionType: "blog-post" }),
);
assert.match(render(preview), /audio headphones/);
let request = clientRequestContext(preview.props.data);
assert.equal(request.pathname, "/blogs/audio/shared");
assert.equal(request.handle, "shared");
assert.equal(request.pageType, "ARTICLE");
assert.deepEqual(request.searchParams.getAll("tag"), ["a", "b"]);

// Reconstruct the SDK context exactly as Studio does on a draft edit.
let { createWeaverseNextRevalidateHandler, createWeaverseNextServerClient } =
  await import("@weaverse/hydrogen/next/server");
let { WEAVERSE_SERVER_COMPONENTS } = await import(
  "../../src/lib/weaverse/server-components"
);
let restored;
let { POST } = createWeaverseNextRevalidateHandler({
  getClient(_, requestContext) {
    restored = requestContext;
    return createWeaverseNextServerClient({
      projectId: project.id,
      requestContext,
      themeSchema,
      components: WEAVERSE_SERVER_COMPONENTS,
    });
  },
});
let response = await POST(
  new Request("https://shop.example/api/weaverse/revalidate", {
    method: "POST",
    body: JSON.stringify({
      draftItem: section,
      routeContext: preview.props.data.configs.requestInfo,
    }),
  }),
);
assert.equal(restored.pathname, request.pathname);
assert.equal(restored.handle, "shared");
assert.equal(restored.pageType, "ARTICLE");
assert.equal(restored.i18n.locale, "en-US");
assert.deepEqual(restored.searchParams.getAll("tag"), ["a", "b"]);
// The section is route-fed and has no section loader.
assert.equal((await response.json()).error, "missing-loader");

for (let blog of [null, { handle: "news", articleByHandle: null }]) {
  source = { data: { blog } };
  await assert.rejects(resolve(), /TEST_NOT_FOUND/);
}
for (source of [
  { errors: [{ message: "private failure" }], data: { blog: null } },
  { data: {} },
  new Error("private failure"),
]) {
  let error = render(await resolve());
  assert.match(error, /load this article/);
  assert.match(error, /Try again/);
  assert.doesNotMatch(error, /private failure/);
  assert.equal((await generateMetadata(props())).robots.index, false);
}
