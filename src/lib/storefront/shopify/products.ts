import "server-only";

import { gql, type ShopifyLocale } from "@shopify/hydrogen";
import type {
  ProductSortKeys,
  SelectedOptionInput,
} from "@shopify/hydrogen/storefront-api-types";

import { createShopifyReadClient } from "./client";
import { ALL_PRODUCTS_QUERY } from "./collection-query";
import { getProductHref } from "./product-card";
import { resolveProductDetail } from "./product-detail";

const PRODUCT_DETAIL_VARIANT = gql(`
  fragment SoundXDetailVariant on ProductVariant {
    id
    availableForSale
    currentlyNotInStock
    quantityAvailable
    requiresComponents
    selectedOptions { name value }
    price { amount currencyCode }
    compareAtPrice { amount currencyCode }
    image { url altText width height }
  }
`);

export const PRODUCT_DETAIL_QUERY = gql(
  `
  query ProductDetail(
    $handle: String!, $country: CountryCode, $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    product(handle: $handle) {
      id
      handle
      title
      vendor
      description
      summary: description(truncateAt: 320)
      seo { title description }
      requiresSellingPlan
      featuredImage { url altText width height }
      collections(first: 10) { nodes { title onlineStoreUrl } }
      options {
        name
        optionValues {
          name
          swatch { color image { previewImage { url } } }
        }
      }
      selectedOrFirstAvailableVariant { ...SoundXDetailVariant }
      variants(first: 100) {
        nodes { ...SoundXDetailVariant }
        pageInfo { hasNextPage endCursor }
      }
      media(first: 100) {
        nodes { __typename ... on MediaImage { image { url altText width height } } }
        pageInfo { hasNextPage endCursor }
      }
    }
  }
`,
  [PRODUCT_DETAIL_VARIANT],
);

const PRODUCT_VARIANTS_QUERY = gql(
  `
  query ProductDetailVariants(
    $handle: String!, $after: String!, $country: CountryCode, $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    product(handle: $handle) {
      variants(first: 100, after: $after) {
        nodes { ...SoundXDetailVariant }
        pageInfo { hasNextPage endCursor }
      }
    }
  }
`,
  [PRODUCT_DETAIL_VARIANT],
);

const PRODUCT_MEDIA_QUERY = gql(`
  query ProductDetailMedia(
    $handle: String!, $after: String!, $country: CountryCode, $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    product(handle: $handle) {
      media(first: 100, after: $after) {
        nodes { __typename ... on MediaImage { image { url altText width height } } }
        pageInfo { hasNextPage endCursor }
      }
    }
  }
`);

async function collectProductNodes<T>(
  first: {
    nodes: T[];
    pageInfo: { hasNextPage: boolean; endCursor: string | null };
  },
  read: (after: string) => Promise<typeof first | undefined>,
) {
  let nodes = [...first.nodes];
  let seen = new Set<string>();
  let cursor = first.pageInfo;
  while (cursor.hasNextPage) {
    let after = cursor.endCursor;
    if (!after || seen.has(after))
      throw new Error("Invalid Shopify product page cursor.");
    seen.add(after);
    let page = await read(after);
    if (!page) throw new Error("Unable to load the next Shopify product page.");
    nodes.push(...page.nodes);
    cursor = page.pageInfo;
  }
  return nodes;
}

function isRequiredProductDetailError({
  path,
}: {
  path?: readonly (string | number)[];
}) {
  return (
    path?.at(-1) !== "quantityAvailable" &&
    !(path?.[0] === "product" && path[1] === "seo")
  );
}

export async function readProductDetail(
  handle: string,
  selection: URLSearchParams | SelectedOptionInput[] = [],
  locale?: ShopifyLocale,
) {
  let search =
    selection instanceof URLSearchParams
      ? selection
      : new URLSearchParams(selection.map(({ name, value }) => [name, value]));
  let storefront = createShopifyReadClient(undefined, locale);
  let { data, errors } = await storefront.graphql(PRODUCT_DETAIL_QUERY, {
    variables: { handle },
  });
  let product = data?.product;
  if (
    product === undefined ||
    errors?.some((error) => !product || isRequiredProductDetailError(error))
  ) {
    throw new Error("Unable to load the product from Shopify.");
  }

  if (!product) return null;

  let [variants, media] = await Promise.all([
    collectProductNodes(product.variants, async (after) => {
      let page = await storefront.graphql(PRODUCT_VARIANTS_QUERY, {
        variables: { handle, after },
      });
      return page.errors?.some(isRequiredProductDetailError)
        ? undefined
        : page.data?.product?.variants;
    }),
    collectProductNodes(product.media, async (after) => {
      let page = await storefront.graphql(PRODUCT_MEDIA_QUERY, {
        variables: { handle, after },
      });
      return page.errors?.length ? undefined : page.data?.product?.media;
    }),
  ]);

  let detail = resolveProductDetail(
    product,
    variants,
    media.flatMap((item) =>
      item.__typename === "MediaImage" && item.image ? [item.image] : [],
    ),
    search,
    getProductHref(product.handle),
  );
  return Object.assign(detail, {
    id: product.id,
    seo: product.seo,
    featuredImage: product.featuredImage,
  });
}

const COMPARISON_PRODUCT_QUERY = gql(`
  query ComparisonProduct(
    $handle: String!, $country: CountryCode, $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    product(handle: $handle) {
      id
      handle
      title
      onlineStoreUrl
      featuredImage { url altText width height }
      priceRange {
        minVariantPrice { amount currencyCode }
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
          firstSelectableVariant { image { url altText } }
        }
      }
      metafields(identifiers: [
        { namespace: "info", key: "driver" }
        { namespace: "info", key: "weight" }
        { namespace: "info", key: "dimensions" }
        { namespace: "info", key: "battery" }
      ]) {
        namespace
        key
        type
        value
      }
    }
  }
`);

export async function readComparisonProduct(
  handle: string,
  locale?: ShopifyLocale,
) {
  let { data, errors } = await createShopifyReadClient(
    undefined,
    locale,
  ).graphql(COMPARISON_PRODUCT_QUERY, { variables: { handle } });

  if (errors?.length || !data?.product) return null;

  return data.product;
}

export async function readAllProducts(
  first: number,
  after?: string,
  request?: Request,
  sort?: { sortKey: ProductSortKeys; reverse: boolean },
  query?: string,
  locale?: ShopifyLocale,
) {
  let { data, errors } = await createShopifyReadClient(request, locale).graphql(
    ALL_PRODUCTS_QUERY,
    {
      variables: {
        first,
        ...(after === undefined ? {} : { after }),
        ...sort,
        ...(query === undefined ? {} : { query }),
      },
    },
  );
  let hasRequiredFieldError = errors?.some(({ path }) => {
    let field = path?.at(-1);
    return field !== "quantityAvailable" && field !== "totalInventory";
  });

  if (hasRequiredFieldError || !data?.products) {
    throw new Error("Could not read the Shopify product catalog.");
  }

  return {
    products: data.products.nodes,
    pageInfo: data.products.pageInfo,
  };
}
