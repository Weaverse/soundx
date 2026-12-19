import assert from "node:assert/strict";
import { test } from "node:test";
import type { WeaverseNextLoaderData } from "@weaverse/hydrogen/next";
import { createWeaverseNextServerClient } from "@weaverse/hydrogen/next/server";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { WeaversePage } from "../src/lib/weaverse/page";
import { SECTION_SCHEMAS } from "../src/lib/weaverse/section-schemas";

function render(data: WeaverseNextLoaderData) {
  return renderToStaticMarkup(
    createElement(AppRouterContext.Provider, {
      value: {
        back() {},
        forward() {},
        refresh() {},
        push() {},
        replace() {},
        prefetch() {},
        bfcacheId: "test",
      },
      // biome-ignore lint/correctness/noChildrenProp: Provider children are supplied through createElement in this non-JSX test.
      children: createElement(WeaversePage, {
        data,
        projectId: "empty-children",
      }),
    }),
  );
}

for (let type of [
  "video",
  "image-banner",
  "scrolling-text",
  "content-grid",
  "image-with-text-split",
  "rich-text",
  "newsletter",
]) {
  test(`${type} honors empty child links and renders legacy ID-only links`, async () => {
    let data = await createWeaverseNextServerClient({
      projectId: "empty-children",
      components: SECTION_SCHEMAS.map((schema) => ({
        schema,
        default: () => null,
      })),
      requestContext: { isPreviewMode: true, sectionType: type },
      fetch: async () => {
        throw new Error("Synthetic preview should need no service");
      },
    }).loadPage();
    assert.ok(data);
    let section = data.page.items.find((item) => item.type === type);
    assert.ok(section);
    let { children, ...sectionWithoutChildren } = section;
    assert.ok(children?.length);
    let childIds = children.map(({ id }) => id);
    let legacy = { ...sectionWithoutChildren, childIds };
    let empty = { ...legacy, children: [] };
    let withSection = (replacement: typeof legacy) => ({
      ...data,
      page: {
        ...data.page,
        items: data.page.items.map((item) =>
          item === section ? replacement : item,
        ),
      },
    });
    let rendered = (html: string) =>
      [...html.matchAll(/data-wv-id="([^"]+)"/g)]
        .map(([, id]) => id)
        .filter((id) => childIds.includes(id));
    let preset = rendered(render(data));
    assert.ok(preset.length);
    if (type === "newsletter") {
      let schema = SECTION_SCHEMAS.find((entry) => entry.type === type);
      assert.ok(typeof schema?.enabled === "function");
      let page = {
        id: data.page.id,
        type: "INDEX" as const,
        handle: "",
        locale: "en-US",
      };
      assert.equal(schema.enabled({ page, group: "body" }), true);
      assert.equal(schema.enabled({ page, group: "header" }), false);
      assert.equal(
        schema.enabled({ page: { ...page, type: "PRODUCT" }, group: "body" }),
        false,
      );
      assert.deepEqual(schema.childTypes, [
        "newsletter--intro-label",
        "newsletter--heading",
        "newsletter--form",
      ]);
      assert.deepEqual(
        SECTION_SCHEMAS.filter(({ type }) => type.startsWith("newsletter--"))
          .map(({ type }) => type)
          .sort(),
        [...schema.childTypes].sort(),
      );
      let blocks = data.page.items.filter(({ id }) => childIds.includes(id));
      assert.deepEqual(
        blocks.map(({ type }) => type),
        schema.childTypes,
      );
      assert.deepEqual([...preset].sort(), [...childIds].sort());

      let html = render(data);
      assert.match(html, /<section[^>]*data-wv-type="newsletter"/);
      assert.match(html, /<p[^>]*data-wv-type="newsletter--intro-label"/);
      assert.match(
        html,
        /<h2[^>]*data-wv-type="newsletter--heading"[^>]*min-\[1024px\]:text-heading-h4/,
      );
      assert.match(
        html,
        /<section[^>]*data-wv-type="newsletter--form"[^>]*aria-labelledby="([^"]+)"/,
      );
      assert.match(html, /<h3[^>]*text-heading-h5/);
      assert.match(html, /Newsletter signups are currently unavailable\./);
      assert.doesNotMatch(
        html,
        /<form\b|<input[^>]*type="email"|<button[^>]*type="submit"/,
      );

      for (let level of ["h1", "h2", "h3", "h4", "h5", "h6"]) {
        let overrides = {
          ...data,
          page: {
            ...data.page,
            items: data.page.items.map((item) =>
              item.type === "newsletter--heading" ||
              item.type === "newsletter--form"
                ? { ...item, data: { ...item.data, headingLevel: level } }
                : item,
            ),
          },
        };
        let authored = render(overrides);
        assert.match(
          authored,
          new RegExp(
            `<${level}[^>]*data-wv-type="newsletter--heading"[^>]*class="font-heading text-heading-${level}"`,
          ),
        );
        assert.match(
          authored,
          new RegExp(
            `<${level}[^>]*class="font-heading text-heading-${level}"[^>]*>Be first in line for the next release\\.`,
          ),
        );
      }
    }
    if (type === "image-with-text-split" || type === "rich-text") {
      assert.equal(childIds.length, type === "image-with-text-split" ? 5 : 2);
      assert.deepEqual([...preset].sort(), [...childIds].sort());
    }
    assert.deepEqual(rendered(render(withSection(legacy))), preset);
    assert.equal(rendered(render(withSection(empty))).length, 0);
  });
}
