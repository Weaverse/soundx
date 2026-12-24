import "server-only";

import { gql, type ShopifyLocale } from "@shopify/hydrogen";
import type {
  ProductCollectionSortKeys,
  ProductFilter,
} from "@shopify/hydrogen/storefront-api-types";
import type { CollectionDirectoryTile } from "@/lib/storefront/collection-directory";
import { readTechnicalFilterKeys } from "@/lib/storefront/collection-filters";
import { createShopifyReadClient } from "./client";
import {
  COLLECTION_FILTER_KEYS_QUERY,
  COLLECTION_PRODUCTS_QUERY,
} from "./collection-query";
import { CARD_PRODUCT } from "./queries";

const COLLECTION_QUERY = gql(`
  query CollectionListItem($handle: String!) {
    collection(handle: $handle) {
      handle
      title
      image { url }
      onlineStoreUrl
      products(first: 250) {
        nodes { id }
        pageInfo { hasNextPage }
      }
    }
  }
`);

const HOTSPOT_PRODUCT_QUERY = gql(
  `query ImageHotspotProduct(
    $handle: String!, $country: CountryCode, $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    product(handle: $handle) { ...StorefrontCardProduct }
  }`,
  [CARD_PRODUCT],
);

export async function readHotspotProduct(
  handle: string,
  locale?: ShopifyLocale,
) {
  let { data, errors } = await createShopifyReadClient(
    undefined,
    locale,
  ).graphql(HOTSPOT_PRODUCT_QUERY, { variables: { handle } });
  let hasRequiredFieldError = errors?.some((error) => {
    let field = error.path?.at(-1);
    return field !== "quantityAvailable" && field !== "totalInventory";
  });
  return hasRequiredFieldError ? null : (data?.product ?? null);
}

const SLIDER_PRODUCT_QUERY = gql(
  `query ProductSliderProduct(
    $handle: String!, $country: CountryCode, $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    product(handle: $handle) { ...StorefrontCardProduct tags }
  }`,
  [CARD_PRODUCT],
);

export async function readProductSliderProduct(
  handle: string,
  locale?: ShopifyLocale,
) {
  let { data, errors } = await createShopifyReadClient(
    undefined,
    locale,
  ).graphql(SLIDER_PRODUCT_QUERY, { variables: { handle } });
  let hasRequiredFieldError = errors?.some((error) => {
    let field = error.path?.at(-1);
    return field !== "quantityAvailable" && field !== "totalInventory";
  });
  return hasRequiredFieldError ? null : (data?.product ?? null);
}

export async function readCollectionListItem(handle: string) {
  let { data, errors } = await createShopifyReadClient().graphql(
    COLLECTION_QUERY,
    { variables: { handle } },
  );
  let collection = data?.collection;

  if (errors?.length || !collection) return null;

  return {
    handle: collection.handle,
    title: collection.title,
    href: collection.onlineStoreUrl ?? undefined,
    imageUrl: collection.image?.url,
    productCount: collection.products.pageInfo.hasNextPage
      ? undefined
      : collection.products.nodes.length,
  };
}

export async function readCollectionTechnicalFilterKeys(
  handle: string,
  request?: Request,
  locale?: ShopifyLocale,
) {
  try {
    let { data, errors } = await createShopifyReadClient(
      request,
      locale,
    ).graphql(COLLECTION_FILTER_KEYS_QUERY, { variables: { handle } });
    return errors?.length
      ? []
      : readTechnicalFilterKeys(data?.collection?.filterKeys);
  } catch {
    return [];
  }
}

export async function readCollectionProducts(
  handle: string,
  first: number,
  {
    throwOnLoadFailure = false,
    includeFilterKeys = false,
    filters,
    after,
    sort,
    request,
    locale,
  }: {
    throwOnLoadFailure?: boolean;
    includeFilterKeys?: boolean;
    filters?: ProductFilter[];
    after?: string;
    sort?: { sortKey: ProductCollectionSortKeys; reverse: boolean };
    request?: Request;
    locale?: ShopifyLocale;
  } = {},
) {
  let client = createShopifyReadClient(request, locale);
  let outOfStock =
    filters?.some(({ available }) => available === false) ?? false;
  let page = await readCollectionProductsPage(client, {
    handle,
    first,
    filters,
    throwOnLoadFailure,
    includeFilterKeys,
    includeProductCursors: outOfStock,
    includePriceBounds: filters?.some(({ price }) => price != null) === true,
    after,
    sort,
  });
  if (!page) return null;

  let { productCursors, ...collection } = page;
  if (!outOfStock) return collection;

  // Shopify may match an unavailable variant on a product still for sale.
  let products = page.products.filter(
    ({ availableForSale }) => !availableForSale,
  );
  let cursors = new Map(productCursors);
  let seenCursors = new Set(after ? [after] : []);
  let { endCursor, hasNextPage } = page;
  function invalidCursor() {
    if (throwOnLoadFailure) {
      throw new Error("Invalid Shopify collection products cursor.");
    }
    return null;
  }

  while (hasNextPage && products.length <= first) {
    if (!endCursor?.trim() || seenCursors.has(endCursor))
      return invalidCursor();
    seenCursors.add(endCursor);
    let next = await readCollectionProductsPage(client, {
      handle,
      first,
      filters,
      throwOnLoadFailure,
      includeFilterKeys: false,
      includeProductCursors: true,
      includePriceBounds: false,
      after: endCursor,
      sort,
    });
    if (!next) {
      if (throwOnLoadFailure)
        throw new Error("Could not read the next Shopify collection slice.");
      return null;
    }

    products.push(
      ...next.products.filter(({ availableForSale }) => !availableForSale),
    );
    for (let [id, cursor] of next.productCursors) cursors.set(id, cursor);
    ({ endCursor, hasNextPage } = next);
  }

  let last = products[first - 1];
  let hasMoreMatches = products.length > first;
  let matchCursor = hasMoreMatches && last ? cursors.get(last.id) : undefined;
  if (hasMoreMatches && (!matchCursor?.trim() || matchCursor === after)) {
    return invalidCursor();
  }

  return {
    ...collection,
    products: products.slice(0, first),
    hasNextPage: hasMoreMatches,
    endCursor: matchCursor,
  };
}

async function readCollectionProductsPage(
  client: ReturnType<typeof createShopifyReadClient>,
  {
    handle,
    first,
    filters,
    throwOnLoadFailure,
    includeFilterKeys,
    includeProductCursors,
    includePriceBounds,
    after,
    sort,
  }: {
    handle: string;
    first: number;
    filters?: ProductFilter[];
    throwOnLoadFailure: boolean;
    includeFilterKeys: boolean;
    includeProductCursors: boolean;
    includePriceBounds: boolean;
    after?: string;
    sort?: { sortKey: ProductCollectionSortKeys; reverse: boolean };
  },
) {
  let { data, errors } = await client.graphql(COLLECTION_PRODUCTS_QUERY, {
    variables: {
      handle,
      first,
      includePriceBounds,
      ...(includePriceBounds
        ? { priceFacetFilters: filters?.filter(({ price }) => price == null) }
        : {}),
      ...(filters === undefined ? {} : { filters }),
      includeFilterKeys,
      includeProductCursors,
      ...(after === undefined ? {} : { after }),
      ...sort,
    },
  });
  let collection = data?.collection;

  // The separate root alias isolates failures in the optional price connection.
  let hasPriceBoundsError = errors?.some(
    ({ path }) => path?.[0] === "priceBounds",
  );
  let hasFilterKeysError = errors?.some(
    ({ path }) => path?.[0] === "collection" && path[1] === "filterKeys",
  );
  let collectionErrors = errors?.filter(
    ({ path }) =>
      path?.[0] !== "priceBounds" &&
      !(path?.[0] === "collection" && path[1] === "filterKeys"),
  );
  let hasRequiredFieldError = collectionErrors?.some(({ path }) => {
    let field = path?.at(-1);
    return (
      field !== "quantityAvailable" &&
      field !== "totalInventory" &&
      !(path?.[0] === "collection" && path[1] === "seo")
    );
  });
  if (
    hasRequiredFieldError ||
    !data ||
    collection === undefined ||
    (!collection && collectionErrors?.length)
  ) {
    if (throwOnLoadFailure) {
      throw new Error("Could not read the Shopify collection.");
    }
    return null;
  }
  if (!collection) return null;

  return {
    handle: collection.handle,
    title: collection.title,
    description: collection.description,
    seo: collection.seo,
    image: collection.image,
    products: collection.products.nodes,
    productCursors: (collection.products.edges ?? []).map(
      ({ cursor, node }) => [node.id, cursor] as const,
    ),
    filters: collection.products.filters ?? [],
    technicalKeys: hasFilterKeysError
      ? []
      : readTechnicalFilterKeys(collection.filterKeys),
    priceFacets: includePriceBounds
      ? hasPriceBoundsError
        ? []
        : (data.priceBounds?.products.filters ?? [])
      : (collection.products.filters ?? []),
    currencyCode: data.localization?.country.currency.isoCode,
    hasNextPage: collection.products.pageInfo?.hasNextPage === true,
    endCursor: collection.products.pageInfo?.endCursor,
  };
}

const COLLECTION_DIRECTORY_QUERY = gql(`
  query CollectionDirectory($first: Int!, $after: String) {
    collections(first: $first, after: $after) {
      nodes {
        id
        handle
        title
        image {
          url
          altText
        }
      }
      pageInfo {
        hasNextPage
        endCursor
      }
    }
  }
`);

export async function readCollectionDirectory(): Promise<
  CollectionDirectoryTile[]
> {
  let client = createShopifyReadClient();
  let tiles = new Map<string, CollectionDirectoryTile>();
  let seenCursors = new Set<string>();
  let after: string | undefined;

  while (true) {
    let { data, errors } = await client.graphql(COLLECTION_DIRECTORY_QUERY, {
      variables: { first: 250, ...(after === undefined ? {} : { after }) },
    });

    if (errors?.length || !data) {
      throw new Error("Could not read the Shopify collections.");
    }

    let { nodes, pageInfo } = data.collections;
    for (let { id, handle, title, image } of nodes) {
      if (!tiles.has(id)) {
        tiles.set(id, {
          id,
          handle,
          title,
          image: image?.url
            ? { url: image.url, altText: image.altText?.trim() || null }
            : null,
        });
      }
    }

    if (!pageInfo.hasNextPage) {
      return [...tiles.values()];
    }

    let { endCursor } = pageInfo;
    if (!endCursor?.trim() || seenCursors.has(endCursor)) {
      throw new Error("Invalid Shopify collections cursor.");
    }
    seenCursors.add(endCursor);
    after = endCursor;
  }
}
