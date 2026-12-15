import { mock } from "bun:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { renderToStaticMarkup } from "react-dom/server";

let headers = new Headers({
  host: "shop.example",
  origin: "https://shop.example",
});
mock.module("server-only", () => ({}));
mock.module("next/headers", () => ({ headers: async () => headers }));
let next = await import("next/server");
mock.module("next/server", () => ({ ...next, connection: async () => {} }));
let navigation = await import("next/navigation");
mock.module("next/navigation", () => ({
  ...navigation,
  useRouter: () => ({}),
  notFound() {
    throw new Error("TEST_NOT_FOUND");
  },
}));

process.env.WEAVERSE_PROJECT_ID = "contact-fixture";
process.env.WEAVERSE_HOST = "https://fixture.weaverse.dev";
process.env.WEAVERSE_PUBLIC_API_BASE = "";
process.env.PUBLIC_SITE_URL = "https://shop.example";
delete process.env.CONTACT_DELIVERY_URL;
delete process.env.CONTACT_DELIVERY_TOKEN;

let page;
let request;
globalThis.fetch = async (input, init) => {
  let api = new Request(input, init);
  assert.equal(api.url, "https://fixture.weaverse.dev/api/public/project");
  request = await api.json();
  return Response.json({ page });
};

let { default: Contact, generateMetadata } = await import(
  "../../src/app/contact/page"
);
let { clientRequestContext } = await import(
  "../../src/lib/weaverse/request-context"
);
let { schema } = await import("../../src/sections/contact-page-form/schema");
let { proxy } = await import("../../src/proxy");
let { STUDIO_QUERY_HEADER } = await import(
  "../../src/lib/weaverse/studio-params"
);
let props = { searchParams: Promise.resolve({ tag: ["one", "two"] }) };
let studio = { searchParams: Promise.resolve({ isDesignMode: "true" }) };
await assert.rejects(Contact(props), /TEST_NOT_FOUND/);
let canvas = await Contact(studio);
assert.equal(
  canvas.props.children.props.data.page.rootId,
  "soundx-contact-main-contact-fixture",
);
assert.doesNotMatch(renderToStaticMarkup(canvas), /data-wv-type=/);

let root = { type: "main", id: "root", data: {}, children: [{ id: "form" }] };
let section = {
  id: "form",
  type: "contact-page-form",
  data: { ...schema.presets, nameLabel: "Full name", headingLevel: "h3" },
};
page = { id: "contact-page", rootId: root.id, items: [root, section] };
let element = await Contact(props);
assert.deepEqual(request.params, { type: "CUSTOM", handle: "contact" });
let context = clientRequestContext(element.props.children.props.data);
assert.equal(context.pathname, "/contact");
assert.equal(context.handle, "contact");
assert.equal(context.i18n.locale, "en-US");
assert.deepEqual(context.searchParams.getAll("tag"), ["one", "two"]);
let metadata = await generateMetadata(props);
assert.equal(metadata.alternates.canonical, "https://shop.example/contact");
page.seo = {
  title: "Talk to our team",
  canonicalUrl: "https://shop.example/help",
};
metadata = await generateMetadata(props);
assert.equal(metadata.title, page.seo.title);
assert.equal(metadata.alternates.canonical, page.seo.canonicalUrl);

assert.equal(schema.limit, 1);
assert.equal(schema.enabled({ group: "body", page: { type: "CUSTOM" } }), true);
assert.equal(schema.enabled({ group: "body", page: { type: "INDEX" } }), false);
assert.equal(
  schema.enabled({ group: "footer", page: { type: "CUSTOM" } }),
  false,
);
let html = renderToStaticMarkup(element);
assert.match(html, /data-wv-id="form" data-wv-type="contact-page-form"/);
assert.match(html, /<h3[^>]*>Send us a message<\/h3>/);
assert.match(html, /Full name/);
assert.match(html, /<form[^>]*method="post"/i);
assert.doesNotMatch(html, /nameLabel=|successMessage=|<h1|<nav/);
for (let field of ["name", "email", "phone", "company", "message"]) {
  let tag = html.match(
    new RegExp(`<(?:input|textarea) [^>]*name="${field}"[^>]*>`),
  )?.[0];
  assert.ok(tag);
  let id = tag.match(/ id="([^"]+)"/)?.[1];
  assert.ok(id && html.includes(`for="${id}"`));
  assert.equal(
    tag.includes("required="),
    !["phone", "company"].includes(field),
  );
}
root.children = [];
root.childIds = ["form"];
assert.doesNotMatch(
  renderToStaticMarkup(await Contact(props)),
  /<form|<section/,
);

let { submitContact } = await import("../../src/app/contact/actions");
let calls = [];
let outcome = 202;
globalThis.fetch = async (url, init) => {
  calls.push(new Request(url, init));
  if (outcome instanceof Error) throw outcome;
  return new Response(null, { status: outcome });
};
let form = new FormData();
form.set("name", "  ");
form.set("email", "wrong");
form.set("company", new File(["file"], "example.txt"));
form.set("phone", "1".repeat(41));
assert.deepEqual(await submitContact(form, false), {
  status: "review",
  errors: {
    name: "required",
    email: "invalidEmail",
    message: "required",
    company: "invalid",
    phone: "tooLong",
  },
});
form.set("name", "  Example Shopper ");
form.set("email", "SHOPPER@example.org ");
form.delete("company");
form.delete("phone");
form.set("message", " Can I change my order? ");
form.append("email", "another@example.org");
assert.deepEqual(await submitContact(form, false), {
  status: "review",
  errors: { email: "invalid" },
});
form.set("email", "SHOPPER@example.org ");
assert.deepEqual(await submitContact(form, false), { status: "unavailable" });
process.env.CONTACT_DELIVERY_TOKEN = "fixture-token";
process.env.CONTACT_DELIVERY_URL = "http://contact-fixture.invalid/";
assert.deepEqual(await submitContact(form, false), { status: "unavailable" });
process.env.CONTACT_DELIVERY_URL = "https://contact-fixture.invalid/";
assert.deepEqual(await submitContact(form, true), { status: "preview" });
for (let method of ["GET", "POST"]) {
  let response = await proxy(
    new NextRequest(
      "https://shop.example/contact?isDesignMode=true&q=excluded",
      { method, headers: { [STUDIO_QUERY_HEADER]: "spoofed" } },
    ),
  );
  let query = response.headers.get(
    `x-middleware-request-${STUDIO_QUERY_HEADER}`,
  );
  assert.equal(query, "isDesignMode=true");
  headers.set(STUDIO_QUERY_HEADER, query);
  assert.deepEqual(await submitContact(form, false), { status: "preview" });
}
headers.delete(STUDIO_QUERY_HEADER);
headers.set("origin", "https://other.example");
assert.deepEqual(await submitContact(form, false), { status: "failed" });
headers.set("origin", "https://shop.example");
assert.equal(calls.length, 0);

for (outcome of [
  503,
  302,
  new TypeError("offline"),
  new DOMException("timeout", "TimeoutError"),
]) {
  let before = calls.length;
  assert.deepEqual(await submitContact(form, false), { status: "failed" });
  assert.equal(calls.length, before + 1);
}
calls.length = 0;
outcome = 202;
assert.deepEqual(await submitContact(form, false), { status: "accepted" });
assert.equal(calls.length, 1);
let [sent] = calls;
assert.equal(sent.url, "https://contact-fixture.invalid/");
assert.equal(sent.method, "POST");
assert.equal(sent.redirect, "error");
assert.equal(sent.headers.get("authorization"), "Bearer fixture-token");
assert.equal(sent.headers.get("content-type"), "application/json");
assert.deepEqual(await sent.json(), {
  name: "Example Shopper",
  email: "shopper@example.org",
  phone: "",
  company: "",
  message: "Can I change my order?",
});
