import assert from "node:assert/strict";
import { test } from "node:test";
import { WeaverseNextRootProvider } from "@weaverse/hydrogen/next";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import FooterNewsletter from "../src/components/footer/newsletter";
import { STATIC_CONTENT } from "../src/lib/i18n/static-content";

test("Footer Newsletter preserves authored content and omits signup controls", () => {
  let panel = createElement(FooterNewsletter, {
    newsletter: {
      eyebrow: "Author's label",
      description: "Author's introduction",
      formLabel: "Author's newsletter",
      frequency: "Monthly",
      heading: "Stay in the loop",
    },
  });
  let html = renderToStaticMarkup(
    createElement(WeaverseNextRootProvider, {
      staticContent: STATIC_CONTENT,
      // biome-ignore lint/correctness/noChildrenProp: The provider requires children in this non-JSX test.
      children: panel,
    }),
  );

  assert.match(html, /Stay in the loop/);
  assert.match(html, /Monthly/);
  assert.match(html, /Newsletter signups are currently unavailable\./);
  assert.doesNotMatch(html, /<form\b|<input\b|<button\b/);
});
