import { mock } from "bun:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { renderToStaticMarkup } from "react-dom/server";

mock.module("server-only", () => ({}));
let next = await import("next/server");
mock.module("next/server", () => ({ ...next, connection: async () => {} }));
mock.module("next/headers", () => ({
  headers: async () => new Headers({ host: "shop.example" }),
}));
let navigation = await import("next/navigation");
mock.module("next/navigation", () => ({
  ...navigation,
  useRouter: () => ({}),
  notFound() {
    throw new Error("TEST_NOT_FOUND");
  },
}));

process.env.WEAVERSE_PROJECT_ID = "about-fixture";
process.env.WEAVERSE_HOST = "https://fixture.weaverse.dev";
process.env.WEAVERSE_PUBLIC_API_BASE = "";
process.env.PUBLIC_SITE_URL = "https://shop.example";
let page;
let request;
globalThis.fetch = async (input, init) => {
  let api = new Request(input, init);
  assert.equal(api.url, "https://fixture.weaverse.dev/api/public/project");
  request = await api.json();
  return Response.json({ page });
};

let { default: About, generateMetadata } = await import(
  "../../src/app/about/page"
);
let { clientRequestContext } = await import(
  "../../src/lib/weaverse/request-context"
);
let { proxy } = await import("../../src/proxy");
let props = {
  searchParams: Promise.resolve({ tag: ["one", "two"], q: "a b" }),
};
let studio = { searchParams: Promise.resolve({ isDesignMode: "true" }) };

await assert.rejects(About(props), /TEST_NOT_FOUND/);
await assert.rejects(generateMetadata(props), /TEST_NOT_FOUND/);
let canvas = await About(studio);
assert.equal(
  canvas.props.children.props.data.page.rootId,
  "soundx-about-main-about-fixture",
);
let root = {
  type: "main",
  id: "root",
  data: {},
  children: [{ id: "title" }, { id: "cta" }, { id: "removed" }],
  childIds: ["title"],
};
let heading = {
  type: "page-heading",
  id: "title",
  data: { heading: "Our team" },
};
let cta = {
  type: "contact-cta",
  id: "cta",
  data: {
    heading: "Talk to us",
    body: "Ask our team",
    buttonLabel: "Get help",
    buttonLink: "javascript:alert(1)",
  },
};
page = {
  id: "published-about",
  rootId: root.id,
  items: [
    root,
    heading,
    cta,
    { ...heading, id: "removed", data: { deleted: true, heading: "Old" } },
  ],
};
let element = await About(props);
assert.deepEqual(request.params, { type: "CUSTOM", handle: "about" });
let context = clientRequestContext(element.props.children.props.data);
assert.equal(context.pathname, "/about");
assert.equal(context.pageType, "CUSTOM");
assert.equal(context.handle, "about");
assert.equal(context.i18n.locale, "en-US");
assert.deepEqual(context.searchParams.getAll("tag"), ["one", "two"]);
assert.equal(context.searchParams.get("q"), "a b");
let html = renderToStaticMarkup(element);
assert.match(html, /data-wv-id="title" data-wv-type="page-heading"/);
assert.match(html, /<h1[^>]*text-heading-h4[^>]*>Our team<\/h1>/);
assert.match(html, /<h2[^>]*text-heading-h6[^>]*>Talk to us<\/h2>/);
assert.doesNotMatch(html, /Breadcrumb|Old|Get help|javascript:|<nav/);
assert.doesNotMatch(renderToStaticMarkup(await About(studio)), /data-wv-type=/);
let metadata = await generateMetadata(props);
assert.equal(metadata.title, "About Us");
assert.equal(metadata.alternates.canonical, "https://shop.example/about");
page.seo = { title: "Studio", canonicalUrl: "https://shop.example/company" };
metadata = await generateMetadata(props);
assert.equal(metadata.title, "Studio");
assert.equal(metadata.alternates.canonical, page.seo.canonicalUrl);
page.seo.canonicalUrl = "javascript:alert(1)";
metadata = await generateMetadata(props);
assert.equal(metadata.alternates.canonical, "https://shop.example/about");
heading.data.headingLevel = "h3";
cta.data.buttonLink = "/collections";
html = renderToStaticMarkup(await About(props));
assert.match(html, /<h3[^>]*>Our team<\/h3>/);
assert.match(html, /href="\/collections"/);
root.children = [];
html = renderToStaticMarkup(await About(props));
assert.doesNotMatch(html, /Our team|Talk to us|About Us|<section/);

for (let method of ["GET", "POST"]) {
  let response = await proxy(
    new NextRequest("https://shop.example/about?isDesignMode=true&q=private", {
      method,
      headers: { "x-soundx-studio-path": "/cart" },
    }),
  );
  assert.equal(
    response.headers.get("x-middleware-request-x-soundx-studio-path"),
    method === "GET" ? "/about" : null,
  );
  assert.equal(
    response.headers.get("x-middleware-request-x-soundx-search-studio"),
    method === "GET" ? "isDesignMode=true" : null,
  );
}
