import { mock } from "bun:test";
import assert from "node:assert/strict";

let headers = new Headers({
  host: "shop.example",
  origin: "https://shop.example",
});

mock.module("server-only", () => ({}));
mock.module("next/headers", () => ({ headers: async () => headers }));

let { submitNewsletter } = await import("../../src/lib/newsletter/actions");
let calls = [];
let status = 202;
globalThis.fetch = async (input, init) => {
  calls.push(new Request(input, init));
  if (status instanceof Error) throw status;
  return new Response(null, { status });
};

delete process.env.KLAVIYO_PRIVATE_API_KEY;
delete process.env.KLAVIYO_NEWSLETTER_LIST_ID;

let email = "reader@example.com";
assert.equal(await submitNewsletter(email, true, false), "unavailable");
process.env.KLAVIYO_PRIVATE_API_KEY = " fixture-key ";
assert.equal(await submitNewsletter(email, true, false), "unavailable");
process.env.KLAVIYO_NEWSLETTER_LIST_ID = " abc123 ";

assert.equal(await submitNewsletter("", true, false), "invalid");
assert.equal(await submitNewsletter("invalid", true, false), "invalid");
assert.equal(
  await submitNewsletter(email.padStart(255), true, false),
  "invalid",
);
assert.equal(await submitNewsletter(email, false, false), "failed");
assert.equal(await submitNewsletter(email, true, true), "preview");

for (let preview of [
  "isDesignMode=true",
  "isPreviewMode=true&sectionType=newsletter",
]) {
  headers.set("referer", `https://shop.example/?${preview}`);
  assert.equal(await submitNewsletter(email, true, false), "preview");
}
headers.set("referer", "https://shop.example/?country=VN&language=EN");
headers.set("origin", "https://cross-origin.example");
assert.equal(await submitNewsletter(email, true, false), "failed");
headers.delete("origin");
assert.equal(await submitNewsletter(email, true, false), "failed");
assert.equal(calls.length, 0);

headers.set("origin", "https://shop.example");
assert.equal(
  await submitNewsletter(" Reader@Example.COM ", true, false),
  "accepted",
);
assert.equal(calls.length, 1);
let [request] = calls;
assert.equal(
  request.url,
  "https://a.klaviyo.com/api/profile-subscription-bulk-create-jobs",
);
assert.equal(request.method, "POST");
assert.equal(
  request.headers.get("authorization"),
  "Klaviyo-API-Key fixture-key",
);
assert.equal(request.headers.get("revision"), "2026-10-15");
assert.equal(request.headers.get("content-type"), "application/vnd.api+json");
assert.equal(request.cache, "no-store");
assert.equal(request.redirect, "error");
let { data } = await request.json();
assert.equal(data.type, "profile-subscription-bulk-create-job");
assert.deepEqual(data.relationships.list.data, { type: "list", id: "abc123" });
assert.deepEqual(data.attributes.profiles.data, [
  {
    type: "profile",
    attributes: {
      email,
      subscriptions: { email: { marketing: { consent: "SUBSCRIBED" } } },
    },
  },
]);
assert.notEqual(data.attributes.historical_import, true);

for (let failure of [400, 403, 429, 503, new Error("Network timeout")]) {
  status = failure;
  assert.equal(await submitNewsletter(email, true, false), "failed");
}

calls.length = 0;
let newsletterEntered = Promise.withResolvers();
let newsletterReceipt = Promise.withResolvers();
globalThis.fetch = async (input, init) => {
  calls.push(new Request(input, init));
  newsletterEntered.resolve();
  await newsletterReceipt.promise;
  return new Response(null, { status: 202 });
};
let originalSignup = submitNewsletter(email, true, false);
await newsletterEntered.promise;
let concurrentSignup = submitNewsletter(" Reader@Example.COM ", true, false);
await Bun.sleep(0);
assert.equal(calls.length, 1);
newsletterReceipt.resolve();
assert.deepEqual(await Promise.all([originalSignup, concurrentSignup]), [
  "accepted",
  "accepted",
]);
assert.equal(calls.length, 1);
assert.equal(await submitNewsletter(email, true, false), "accepted");
assert.equal(calls.length, 2);
