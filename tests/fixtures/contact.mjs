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
delete process.env.RESEND_API_KEY;
delete process.env.CONTACT_FROM_EMAIL;
delete process.env.CONTACT_TO_EMAIL;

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
let resendStatus = 200;
let resendResponse = { id: "fixture-mail-id" };
let transportError;
globalThis.fetch = async (input, init) => {
  calls.push(new Request(input, init));
  if (transportError) throw transportError;
  return Response.json(resendResponse, { status: resendStatus });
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
process.env.RESEND_API_KEY = " fixture-resend-key ";
process.env.CONTACT_FROM_EMAIL = "support@mailer.example.org";
assert.deepEqual(await submitContact(form, false), { status: "unavailable" });
process.env.CONTACT_TO_EMAIL = "invalid";
assert.deepEqual(await submitContact(form, false), { status: "unavailable" });
process.env.CONTACT_TO_EMAIL = " inbox@example.org ";
process.env.CONTACT_FROM_EMAIL = "invalid";
assert.deepEqual(await submitContact(form, false), { status: "unavailable" });
process.env.CONTACT_FROM_EMAIL = " support@mailer.example.org ";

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

form.set("phone", "123 456 7890");
form.set("company", "Example Company");
form.set("message", "Need help with <b>my order</b>.");
assert.deepEqual(await submitContact(form, false), { status: "accepted" });
let [resend] = calls;
assert.equal(resend.url, "https://api.resend.com/emails");
assert.equal(resend.method, "POST");
assert.equal(resend.cache, "no-store");
assert.equal(resend.redirect, "error");
assert.equal(resend.headers.get("authorization"), "Bearer fixture-resend-key");
assert.equal(resend.headers.get("content-type"), "application/json");
assert.deepEqual(await resend.json(), {
  from: "support@mailer.example.org",
  to: ["inbox@example.org"],
  reply_to: "shopper@example.org",
  subject: "SoundX contact form submission",
  text: "Name: Example Shopper\nEmail: shopper@example.org\nPhone: 123 456 7890\nCompany: Example Company\n\nNeed help with <b>my order</b>.",
});

for (let status of [302, 403, 429, 503]) {
  resendStatus = status;
  assert.deepEqual(await submitContact(form, false), { status: "failed" });
}
resendStatus = 200;
resendResponse = {};
assert.deepEqual(await submitContact(form, false), { status: "failed" });
for (let error of [
  new TypeError("offline"),
  new DOMException("timeout", "TimeoutError"),
]) {
  transportError = error;
  assert.deepEqual(await submitContact(form, false), { status: "failed" });
}

// Identical normalized submissions share the current provider request.
// A new attempt can reach Resend once that request has failed.
calls.length = 0;
let contactEntered = Promise.withResolvers();
let contactReceipt = Promise.withResolvers();
globalThis.fetch = async (input, init) => {
  calls.push(new Request(input, init));
  contactEntered.resolve();
  return contactReceipt.promise;
};
let originalContact = submitContact(form, false);
await contactEntered.promise;
let duplicateContact = new FormData();
for (let [key, value] of form) duplicateContact.append(key, value);
duplicateContact.set("email", " SHOPPER@EXAMPLE.ORG ");
let concurrentContact = submitContact(duplicateContact, false);
await Bun.sleep(0);
assert.equal(calls.length, 1);
contactReceipt.resolve(new Response(null, { status: 503 }));
assert.deepEqual(await Promise.all([originalContact, concurrentContact]), [
  { status: "failed" },
  { status: "failed" },
]);
assert.equal(calls.length, 1);
globalThis.fetch = async (input, init) => {
  calls.push(new Request(input, init));
  return Response.json({ id: "fixture-retry-id" });
};
assert.deepEqual(await submitContact(form, false), { status: "accepted" });
assert.equal(calls.length, 2);
