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

let calls = [];
let source;
mock.module("../../src/lib/storefront/shopify/client.ts", () => ({
  createShopifyReadClient: () => ({
    graphql: async (query, { variables }) => {
      assert.match(query, /sortKey:\s*PUBLISHED_AT/);
      assert.match(query, /reverse:\s*true/);
      assert.match(query, /node\s*\{[^}]*\bhandle\b/);
      assert.doesNotMatch(query, /onlineStoreUrl/);
      calls.push(variables);
      return source;
    },
  }),
}));

let project = { id: "blog-project", name: "SoundX", weaverseShopId: "shop" };
process.env.WEAVERSE_PROJECT_ID = project.id;
process.env.WEAVERSE_HOST = "https://weaverse.example";
process.env.PRIVATE_STOREFRONT_API_TOKEN = "fixture-only";
let root = { id: "main", type: "main", children: [{ id: "feed" }] };
let section = { id: "feed", type: "blogs", data: {} };
let page = {
  id: "blog-page",
  rootId: root.id,
  items: [root, section],
  seo: { title: "Studio title" },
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
let { schema } = await import("../../src/sections/main-blog/schema");
let { default: BlogPage, generateMetadata } = await import(
  "../../src/app/blogs/[blogHandle]/page"
);
let { GET } = await import("../../src/app/api/blogs/[blogHandle]/route");
let { readBlog } = await import("../../src/lib/storefront/shopify/blog");

function feed(count, more = false) {
  let edges = Array.from({ length: count }, (_, index) => ({
    cursor: `opaque+/${index + 1}=`,
    node: {
      id: String(index + 1),
      title: `Post ${index + 1}`,
      excerpt: "Summary",
      content: "Private article body",
      publishedAt: "2026-08-05T00:00:00Z",
      handle: `post-${index + 1}`,
      image: null,
    },
  }));
  return {
    data: {
      blog: {
        handle: "news",
        title: "News",
        seo: { title: "Shop title", description: "Shop description" },
        articles: {
          edges,
          pageInfo: {
            hasNextPage: more,
            endCursor: edges.at(-1)?.cursor ?? null,
          },
        },
      },
    },
  };
}

let props = {
  params: Promise.resolve({ blogHandle: "news" }),
  searchParams: Promise.resolve({ tag: ["audio", "video"] }),
};
async function resolve(query = props.searchParams) {
  let shell = BlogPage({ ...props, searchParams: query });
  let child = shell.props.children.props.children;
  return child.type(child.props);
}
function render(element) {
  return renderToStaticMarkup(
    createElement(WeaverseNextRootProvider, { themeSchema }, element),
  );
}

assert.equal(schema.type, "blogs");
assert.equal(schema.title, "Main Blog");
assert.equal(schema.limit, 1);
for (let type of ["BLOG", "ARTICLE", "INDEX"]) {
  for (let group of ["body", "header", "footer"]) {
    assert.equal(
      schema.enabled({ page: { type }, group }),
      type === "BLOG" && group === "body",
    );
  }
}

source = feed(10, true);
let element = await resolve();
assert.deepEqual(calls, [{ handle: "news", first: 10, after: undefined }]);
let request = clientRequestContext(element.props.data);
assert.equal(request.pageType, "BLOG");
assert.equal(request.handle, "news");
assert.equal(request.pathname, "/blogs/news");
assert.deepEqual(request.searchParams.getAll("tag"), ["audio", "video"]);
let { blog } = element.props.dataContext;
assert.equal(blog.featured.length, 4);
assert.equal(blog.list.articles.length, 6);
assert.equal(blog.list.nextCursor, "opaque+/10=");
assert.equal(blog.listOnly.nextCursor, "opaque+/6=");
assert.doesNotMatch(
  JSON.stringify(element.props),
  /Private article body|fixture-only/,
);
let html = render(element);
assert.match(html, /data-wv-id="feed" data-wv-type="blogs"/);
assert.match(html, /<h1[^>]*>News<\/h1>/);
assert.match(html, /1 min read/);
assert.match(html, /Aug 5, 2026/);
assert.equal(html.match(/Read More/g)?.length, 10);
assert.match(html, /href="\/blogs\/news\/post-1"/);
assert.match(html, /href="\/blogs\/news\/post-10"/);
assert.doesNotMatch(html, /javascript:|loaderData=|showFeatured=/);
let metadata = await generateMetadata(props);
assert.equal(metadata.title, "Studio title");
assert.equal(metadata.description, "Shop description");

source = feed(10);
section.data = { showFeatured: false, heading: "Updates", headingLevel: "h3" };
element = await resolve();
assert.equal(element.props.dataContext.blog.list.nextCursor, null);
assert.equal(element.props.dataContext.blog.listOnly.nextCursor, "opaque+/6=");
html = render(element);
assert.match(html, /<h3[^>]*>Updates<\/h3>/);
assert.match(html, /Load More/);
assert.doesNotMatch(html, /Post 7|data-kind="lead"/);
source = feed(6);
assert.equal((await readBlog("news")).blog.listOnly.nextCursor, null);
source = feed(0);
assert.match(render(await resolve()), /There are no articles yet/);

source = feed(10);
source.data.blog.articles.edges[4].node.id = "1";
blog = (await readBlog("news")).blog;
assert.equal(blog.list.articles.length, 5);
assert.equal(
  blog.list.articles.some(({ id }) => id === "1"),
  false,
);
root.children = [];
root.childIds = ["feed"];
assert.doesNotMatch(render(await resolve()), /soundx-blog|Post 1/);
root.children = [{ id: "feed" }];
section.deleted = true;
assert.doesNotMatch(render(await resolve()), /soundx-blog|Post 1/);
page = null;
assert.equal(await resolve(), null);
assert.equal((await generateMetadata(props)).title, "Shop title");
let preview = await resolve(
  Promise.resolve({ isPreviewMode: "true", sectionType: "blogs" }),
);
assert.equal(preview.props.data.page.id, "weaverse-preview-page");
assert.match(render(preview), /Post 1/);

function more(query = "after=opaque%2B%2F6%3D") {
  return GET(
    new Request(`https://shop.example/api/blogs/news?${query}`),
    props,
  );
}
let before = calls.length;
for (let query of ["", "after=%20", "after=a&after=b", "after=a&first=99"]) {
  assert.equal((await more(query)).status, 400);
}
assert.equal(calls.length, before);
source = feed(3);
source.data.blog.handle = "tin-tức";
let response = await more();
assert.deepEqual(calls.at(-1), {
  handle: "news",
  first: 6,
  after: "opaque+/6=",
});
assert.equal(response.status, 200);
let payload = await response.json();
assert.deepEqual(Object.keys(payload).sort(), ["articles", "nextCursor"]);
assert.equal(payload.nextCursor, null);
assert.equal(payload.articles[1].href, "/blogs/tin-t%E1%BB%A9c/post-2");
assert.doesNotMatch(
  JSON.stringify(payload),
  /content|fixture-only|onlineStoreUrl/,
);
source = feed(6, true);
assert.equal((await more()).status, 502);
source = { data: { blog: null } };
assert.equal((await more()).status, 404);
await assert.rejects(resolve(), /TEST_NOT_FOUND/);
source = { errors: [{ message: "private failure" }], data: { blog: null } };
assert.equal((await more()).status, 502);
await assert.rejects(resolve(), /Could not read Shopify blog/);
