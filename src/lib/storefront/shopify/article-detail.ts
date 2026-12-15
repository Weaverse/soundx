import "server-only";

import { gql } from "@shopify/hydrogen";
import sanitizeHtml from "sanitize-html";
import { type ArticleDetail, blogPath } from "@/lib/storefront/blog";
import { siteBaseUrl } from "@/lib/storefront/site";
import { tryParseUrl } from "@/lib/url";
import { createShopifyReadClient } from "./client";

const ARTICLE_DETAIL_QUERY = gql(`
  query ArticleDetail($blogHandle: String!, $articleHandle: String!) {
    blog(handle: $blogHandle) {
      handle
      articleByHandle(handle: $articleHandle) {
        id handle title publishedAt contentHtml excerpt
        authorV2 { name }
        image { url altText width height }
        seo { title description }
      }
    }
  }
`);

function safeUrl(value: string | undefined, base: URL, image: boolean) {
  let raw = value?.trim();
  if (!raw || /[\\\p{Cc}]/u.test(raw) || raw.startsWith("//")) return;
  let url = tryParseUrl(raw, base.href);
  if (!url || url.username || url.password) return;
  if (!["http:", "https:", "mailto:", "tel:"].includes(url.protocol)) return;
  if (image && url.protocol !== "https:" && url.origin !== base.origin) return;
  if (image && (raw.startsWith("#") || raw.startsWith("?"))) return;
  // Keep local references on the current preview host. Never turn a path
  // normalized by URL into a protocol-relative destination.
  if (url.origin === base.origin && !url.pathname.startsWith("//")) {
    if (raw.startsWith("#")) return raw;
    return url.pathname + url.search + url.hash;
  }
  return url.href;
}

function articleHtml(html: string, base: URL) {
  return sanitizeHtml(html, {
    allowedTags: [
      "p",
      "br",
      "hr",
      "h2",
      "h3",
      "h4",
      "h5",
      "h6",
      "strong",
      "b",
      "em",
      "i",
      "u",
      "s",
      "sub",
      "sup",
      "a",
      "ol",
      "ul",
      "li",
      "blockquote",
      "pre",
      "code",
      "figure",
      "figcaption",
      "img",
      "table",
      "thead",
      "tbody",
      "tr",
      "th",
      "td",
      "caption",
    ],
    allowedAttributes: {
      a: ["href", "title", "rel"],
      img: ["src", "alt", "width", "height", "loading"],
    },
    nonTextTags: [
      "script",
      "style",
      "textarea",
      "option",
      "iframe",
      "object",
      "svg",
      "template",
      "noscript",
    ],
    allowedSchemes: ["http", "https", "mailto", "tel"],
    allowProtocolRelative: false,
    transformTags: {
      h1: "h2",
      a(tagName, attribs) {
        let href = safeUrl(attribs.href, base, false);
        if (!href) return { tagName, attribs: {} };
        attribs.href = href;
        attribs.rel = "noopener noreferrer";
        return { tagName, attribs };
      },
      img(tagName, attribs) {
        let src = safeUrl(attribs.src, base, true);
        if (!src) return { tagName, attribs: {} };
        attribs.src = src;
        attribs.loading = "lazy";
        return { tagName, attribs };
      },
    },
    exclusiveFilter: ({ tag, attribs }) =>
      tag === "img" &&
      (!attribs.src ||
        Number(attribs.width) <= 1 ||
        Number(attribs.height) <= 1),
  }).trim();
}

export async function readArticleDetail(
  blogHandle: string,
  articleHandle: string,
) {
  let { data, errors } = await createShopifyReadClient().graphql(
    ARTICLE_DETAIL_QUERY,
    { variables: { blogHandle, articleHandle } },
  );
  let blog = data?.blog;
  if (errors?.length || blog === undefined) {
    throw new Error("Could not read Shopify article");
  }
  if (blog === null || blog.articleByHandle === null) return null;
  let node = blog.articleByHandle;
  if (
    !node?.id ||
    !node.handle ||
    !node.title ||
    typeof node.contentHtml !== "string"
  ) {
    throw new Error("Incomplete Shopify article");
  }
  let canonical = new URL(blogPath(blog.handle, node.handle), siteBaseUrl());
  let url = safeUrl(node.image?.url, canonical, true);
  let article: ArticleDetail = {
    id: node.id,
    handle: node.handle,
    blogHref: blogPath(blog.handle),
    title: node.title,
    publishedAt: node.publishedAt,
    author: node.authorV2?.name?.trim() || null,
    contentHtml: articleHtml(node.contentHtml, canonical),
    image:
      node.image && url
        ? {
            url,
            altText: node.image.altText ?? null,
            width: node.image.width ?? null,
            height: node.image.height ?? null,
          }
        : null,
    canonical: canonical.href,
  };
  return { article, seo: node.seo, excerpt: node.excerpt };
}
