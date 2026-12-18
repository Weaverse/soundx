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
delete process.env.CONTACT_DELIVERY_PROVIDER;
delete process.env.KLAVIYO_PRIVATE_API_KEY;
delete process.env.CONTACT_DELIVERY_URL;
delete process.env.CONTACT_DELIVERY_TOKEN;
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

// Resend takes precedence when configured. Incomplete configuration stays
// unavailable instead of sending the form to a different provider.
calls.length = 0;
process.env.RESEND_API_KEY = "fixture-resend-key";
process.env.CONTACT_FROM_EMAIL = "support@mailer.example.org";
assert.deepEqual(await submitContact(form, false), { status: "unavailable" });
process.env.CONTACT_TO_EMAIL = "invalid";
assert.deepEqual(await submitContact(form, false), { status: "unavailable" });
assert.equal(calls.length, 0);
process.env.CONTACT_TO_EMAIL = "inbox@example.org";
assert.deepEqual(await submitContact(form, true), { status: "preview" });
assert.equal(calls.length, 0);

let resendBody = { id: "fixture-mail-id" };
let resendStatus = 200;
globalThis.fetch = async (input, init) => {
  calls.push(new Request(input, init));
  return Response.json(resendBody, { status: resendStatus });
};
form.set("phone", "123 456 7890");
form.set("company", "Example Company");
form.set("message", "Need help with <b>my order</b>.");
assert.deepEqual(await submitContact(form, false), { status: "accepted" });
let [resend] = calls;
assert.equal(resend.url, "https://api.resend.com/emails");
assert.equal(resend.method, "POST");
assert.equal(resend.redirect, "error");
assert.equal(resend.headers.get("authorization"), "Bearer fixture-resend-key");
assert.deepEqual(await resend.json(), {
  from: "support@mailer.example.org",
  to: ["inbox@example.org"],
  reply_to: "shopper@example.org",
  subject: "SoundX contact form submission",
  text: "Name: Example Shopper\nEmail: shopper@example.org\nPhone: 123 456 7890\nCompany: Example Company\n\nNeed help with <b>my order</b>.",
});
resendBody = {};
assert.deepEqual(await submitContact(form, false), { status: "failed" });
resendStatus = 429;
assert.deepEqual(await submitContact(form, false), { status: "failed" });

calls.length = 0;
process.env.CONTACT_DELIVERY_PROVIDER = "unknown";
assert.deepEqual(await submitContact(form, false), { status: "unavailable" });

process.env.CONTACT_DELIVERY_PROVIDER = "klaviyo";
assert.deepEqual(await submitContact(form, false), { status: "unavailable" });
process.env.KLAVIYO_PRIVATE_API_KEY = " fixture-klaviyo-key ";
assert.deepEqual(await submitContact(form, true), { status: "preview" });
headers.set(STUDIO_QUERY_HEADER, "isDesignMode=true");
assert.deepEqual(await submitContact(form, false), { status: "preview" });
headers.delete(STUDIO_QUERY_HEADER);
assert.equal(calls.length, 0);

globalThis.fetch = async (input, init) => {
  calls.push(new Request(input, init));
  if (outcome instanceof Error) throw outcome;
  return new Response(null, { status: outcome });
};
outcome = 202;
assert.deepEqual(await submitContact(form, false), { status: "accepted" });
assert.deepEqual(await submitContact(form, false), { status: "accepted" });
assert.equal(calls.length, 2);
let [klaviyo, repeatedContact] = calls;
assert.equal(klaviyo.url, "https://a.klaviyo.com/api/events");
assert.equal(klaviyo.method, "POST");
assert.equal(klaviyo.cache, "no-store");
assert.equal(klaviyo.redirect, "error");
assert.equal(
  klaviyo.headers.get("authorization"),
  "Klaviyo-API-Key fixture-klaviyo-key",
);
assert.equal(klaviyo.headers.get("revision"), "2026-10-15");
assert.equal(klaviyo.headers.get("content-type"), "application/vnd.api+json");
let { data: event } = await klaviyo.json();
assert.equal(event.type, "event");
let { unique_id, ...attributes } = event.attributes;
assert.match(unique_id, /^[0-9a-f-]{36}$/);
assert.notEqual(
  (await repeatedContact.json()).data.attributes.unique_id,
  unique_id,
);
assert.deepEqual(attributes, {
  metric: {
    data: {
      type: "metric",
      attributes: { name: "SoundX Contact Form Submitted" },
    },
  },
  profile: {
    data: { type: "profile", attributes: { email: "shopper@example.org" } },
  },
  properties: {
    name: "Example Shopper",
    email: "shopper@example.org",
    phone: "123 456 7890",
    company: "Example Company",
    message: "Need help with <b>my order</b>.",
  },
});

for (outcome of [403, 429, 503, new DOMException("timeout", "TimeoutError")]) {
  let before = calls.length;
  assert.deepEqual(await submitContact(form, false), { status: "failed" });
  assert.equal(calls.length, before + 1);
}

// Normalize retries before coalescing an in-flight delivery; release the
// reservation on failure so a later attempt can reach the provider.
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
  return new Response(null, { status: 202 });
};
assert.deepEqual(await submitContact(form, false), { status: "accepted" });
assert.equal(calls.length, 2);
