import "server-only";

import { gql, type ShopifyLocale, type StorefrontApi } from "@shopify/hydrogen";
import { createShopifyReadClient } from "./client";

const FEATURED_PRODUCT_PURCHASE_QUERY = gql(`
  query FeaturedProductPurchase(
    $handle: String!, $after: String, $country: CountryCode, $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    product(handle: $handle) {
      id
      handle
      title
      vendor
      description
      onlineStoreUrl
      featuredImage { url altText width height }
      images(first: 30) {
        nodes { url altText width height }
      }
      options {
        name
        optionValues {
          name
          swatch {
            color
            image {
              __typename
              ... on MediaImage { image { url altText } }
            }
          }
        }
      }
      variants(first: 250, after: $after) {
        nodes {
          id
          availableForSale
          quantityAvailable
          selectedOptions { name value }
          price { amount currencyCode }
          compareAtPrice { amount currencyCode }
          image { url altText width height }
        }
        pageInfo { hasNextPage endCursor }
      }
    }
  }
`);

const SPECIFICATION_ITEMS = gql(`
  fragment FeaturedSpecificationItems on MetafieldReferenceConnection {
    nodes {
      __typename
      ... on Metaobject {
        id
        type
        itemKey: field(key: "key") { value }
        itemLabel: field(key: "label") { value }
        itemValue: field(key: "value") { value }
      }
    }
    pageInfo { hasNextPage endCursor }
  }
`);

const SPECIFICATION_GROUPS = gql(
  `
  fragment FeaturedSpecificationGroups on MetafieldReferenceConnection {
    nodes {
      __typename
      ... on Metaobject {
        id
        type
        groupTitle: field(key: "title") { value }
        groupItems: field(key: "items") {
          type
          references(first: 16) { ...FeaturedSpecificationItems }
        }
      }
    }
    pageInfo { hasNextPage endCursor }
  }
  `,
  [SPECIFICATION_ITEMS],
);

const FEATURED_PRODUCT_SPECIFICATIONS_QUERY = gql(
  `
  query FeaturedProductSpecifications(
    $handle: String!, $includeIntro: Boolean!, $country: CountryCode, $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    product(handle: $handle) {
      id
      handle
      title
      onlineStoreUrl
      featuredImage { url altText }
      images(first: 30) {
        nodes { url altText }
      }
      priceRange {
        minVariantPrice { amount currencyCode }
      }
      rating: metafield(namespace: "reviews", key: "rating") { value }
      ratingCount: metafield(namespace: "reviews", key: "rating_count") { value }
      specificationsIntro: metafield(namespace: "info", key: "description")
        @include(if: $includeIntro) { type value }
      specifications: metafield(namespace: "info", key: "specifications") {
        type
        references(first: 16) { ...FeaturedSpecificationGroups }
      }
    }
  }
  `,
  [SPECIFICATION_GROUPS],
);

const SPECIFICATION_GROUPS_QUERY = gql(
  `
  query FeaturedSpecificationGroupsPage(
    $handle: String!, $after: String!, $country: CountryCode, $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    product(handle: $handle) {
      specifications: metafield(namespace: "info", key: "specifications") {
        type
        references(first: 16, after: $after) { ...FeaturedSpecificationGroups }
      }
    }
  }
  `,
  [SPECIFICATION_GROUPS],
);

const SPECIFICATION_ITEMS_QUERY = gql(
  `
  query FeaturedSpecificationItemsPage(
    $groupId: ID!, $after: String!, $country: CountryCode, $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    node(id: $groupId) {
      __typename
      ... on Metaobject {
        type
        groupItems: field(key: "items") {
          type
          references(first: 16, after: $after) { ...FeaturedSpecificationItems }
        }
      }
    }
  }
  `,
  [SPECIFICATION_ITEMS],
);

export type SpecificationGroup = {
  id: string;
  title: string;
  items: { id: string; key: string; label: string; value: string }[];
};

type SpecificationsProduct = NonNullable<
  StorefrontApi.ResultOf<
    typeof FEATURED_PRODUCT_SPECIFICATIONS_QUERY
  >["product"]
>;

type ReferencePage<Node> = {
  nodes: readonly Node[];
  pageInfo: { hasNextPage: boolean; endCursor: string | null };
};

function listReferences<Page>(
  field?: { type: string; references: Page | null } | null,
) {
  return field?.type === "list.metaobject_reference" ? field.references : null;
}

async function collectReferences<Node>(
  page: ReferencePage<Node>,
  readPage: (after: string) => Promise<ReferencePage<Node> | null>,
) {
  if (!page.pageInfo.hasNextPage) return page.nodes;

  let nodes = [...page.nodes];
  let seenCursors = new Set<string>();

  while (page.pageInfo.hasNextPage) {
    let cursor = page.pageInfo.endCursor;
    if (!cursor || seenCursors.has(cursor)) return null;
    seenCursors.add(cursor);
    let next = await readPage(cursor);
    if (
      !next ||
      (next.pageInfo.endCursor && seenCursors.has(next.pageInfo.endCursor))
    ) {
      return null;
    }
    nodes.push(...next.nodes);
    page = next;
  }

  return nodes;
}

export async function readFeaturedProductPurchase(
  handle: string,
  locale?: ShopifyLocale,
) {
  let client = createShopifyReadClient(undefined, locale);
  let readPage = async (after?: string) => {
    let { data, errors } = await client.graphql(
      FEATURED_PRODUCT_PURCHASE_QUERY,
      { variables: { handle, after } },
    );
    if (errors?.some((error) => error.path?.at(-1) !== "quantityAvailable")) {
      return null;
    }
    return data?.product ?? null;
  };

  let product = await readPage();
  if (!product) return null;
  let { nodes, pageInfo } = product.variants;
  let variants = [...nodes];

  while (pageInfo.hasNextPage) {
    let cursor = pageInfo.endCursor;
    if (!cursor) return null;
    let next = await readPage(cursor);
    if (!next || next.variants.pageInfo.endCursor === cursor) return null;
    variants.push(...next.variants.nodes);
    pageInfo = next.variants.pageInfo;
  }

  return { ...product, variants };
}

export async function readFeaturedProductSpecifications(
  handle: string,
  {
    includeIntro = false,
    locale,
  }: {
    includeIntro?: boolean;
    locale?: ShopifyLocale;
  } = {},
) {
  let client = createShopifyReadClient(undefined, locale);
  let { data, errors } = await client.graphql(
    FEATURED_PRODUCT_SPECIFICATIONS_QUERY,
    { variables: { handle, includeIntro } },
  );
  if (!data?.product) return null;

  let introFailed = false;
  let specificationsFailed = false;
  for (let { path } of errors ?? []) {
    if (path?.[0] !== "product") return null;
    if (path[1] === "specifications") {
      specificationsFailed = true;
    } else if (includeIntro && path[1] === "specificationsIntro") {
      introFailed = true;
    } else {
      return null;
    }
  }

  let {
    specifications: field,
    specificationsIntro: introField,
    ...product
  } = data.product;
  let specificationsIntro: string | undefined;
  if (
    includeIntro &&
    introField?.type === "multi_line_text_field" &&
    !introFailed
  ) {
    let intro = introField.value?.replace(/\r\n?/g, "\n").trim();
    specificationsIntro =
      intro?.split(/\n[^\S\n]*\n/, 1)[0]?.trim() || undefined;
  }
  let specifications: SpecificationGroup[] | null = null;
  if (!specificationsFailed) {
    try {
      specifications = await readSpecifications(client, handle, field);
    } catch {
      // A transport failure during pagination leaves the table incomplete.
    }
  }
  if (!specifications) {
    console.warn("Featured Product specifications could not be loaded.");
  }
  return {
    ...product,
    specifications: specifications ?? [],
    specificationsIntro,
  };
}

async function readSpecifications(
  client: ReturnType<typeof createShopifyReadClient>,
  handle: string,
  field: SpecificationsProduct["specifications"],
): Promise<SpecificationGroup[] | null> {
  let firstPage = listReferences(field);
  if (!firstPage) return [];
  let groups = await collectReferences(firstPage, async (after) => {
    let { data, errors } = await client.graphql(SPECIFICATION_GROUPS_QUERY, {
      variables: { handle, after },
    });
    return errors?.length
      ? null
      : listReferences(data?.product?.specifications);
  });
  if (!groups) return null;

  let specifications: SpecificationGroup[] = [];
  for (let group of groups) {
    if (
      group?.__typename !== "Metaobject" ||
      group.type !== "soundx_spec_group"
    ) {
      continue;
    }
    let title = group.groupTitle?.value?.trim();
    let firstItems = listReferences(group.groupItems);
    if (!title || !firstItems) continue;

    let rows = await collectReferences(firstItems, async (after) => {
      let { data, errors } = await client.graphql(SPECIFICATION_ITEMS_QUERY, {
        variables: { groupId: group.id, after },
      });
      let node = data?.node;
      if (
        errors?.length ||
        node?.__typename !== "Metaobject" ||
        node.type !== "soundx_spec_group"
      ) {
        return null;
      }
      return listReferences(node.groupItems);
    });
    if (!rows) return null;

    let items: SpecificationGroup["items"] = [];
    for (let row of rows) {
      if (row?.__typename !== "Metaobject" || row.type !== "soundx_spec_item") {
        continue;
      }
      let key = row.itemKey?.value?.trim();
      let label = row.itemLabel?.value?.trim();
      let value = row.itemValue?.value?.trim();
      if (key && label && value) items.push({ id: row.id, key, label, value });
    }
    if (items.length) specifications.push({ id: group.id, title, items });
  }

  return specifications;
}
