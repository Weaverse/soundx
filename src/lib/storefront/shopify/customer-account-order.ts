import "server-only";

import {
  CustomerAccountApiError,
  CustomerAccountAuthenticationError,
  gql,
} from "@shopify/hydrogen/customer-account";
import type { SignedInAccount } from "./customer-account-access";

const ORDER_ACCESS = gql(`
  query SoundXOrderAccess($id: ID!) {
    customer { id }
    order(id: $id) { id customer { id } }
  }
`);

const ORDER_DETAIL = gql(`
  query SoundXOrderDetail($id: ID!, $after: String, $language: LanguageCode)
  @inContext(language: $language) {
    customer { id }
    order(id: $id) {
      id customer { id }
      name processedAt fulfillmentStatus cancelledAt
      subtotal { amount currencyCode }
      totalTax { amount currencyCode }
      totalShipping { amount currencyCode }
      totalPrice { amount currencyCode }
      shippingAddress { name formatted(withCompany: true, withName: false) }
      shippingDiscountAllocations { allocatedAmount { amount currencyCode } }
      lineItems(first: 50, after: $after) {
        nodes {
          id title variantTitle quantity image { url altText }
          price { amount currencyCode }
          currentTotalPrice { amount currencyCode }
          totalPrice { amount currencyCode }
          discountAllocations {
            allocatedAmount { amount currencyCode }
            discountApplication {
              __typename
              ... on DiscountCodeApplication { code }
              ... on AutomaticDiscountApplication { title }
              ... on ManualDiscountApplication { title }
              ... on ScriptDiscountApplication { title }
            }
          }
        }
        pageInfo { hasNextPage endCursor }
      }
    }
  }
`);

function failure(error: unknown) {
  if (
    error instanceof CustomerAccountAuthenticationError ||
    (error instanceof CustomerAccountApiError && error.status === 401)
  )
    return { state: "unauthorized" } as const;
  return { state: "failed" } as const;
}

function ownsOrder(
  id: string,
  customer: { id: string },
  order: { id: string; customer?: { id: string } | null } | null,
) {
  return (
    order?.id === id &&
    typeof customer?.id === "string" &&
    customer.id.length > 0 &&
    order.customer?.id === customer.id
  );
}

function orderDenied(
  errors?: readonly {
    path?: readonly (string | number)[];
    extensions?: Record<string, unknown>;
  }[],
) {
  return (
    errors?.length &&
    errors.every(
      ({ path, extensions }) =>
        path?.length === 1 &&
        path[0] === "order" &&
        (extensions?.code === "NOT_FOUND" ||
          extensions?.code === "ACCESS_DENIED"),
    )
  );
}

export async function checkOrderAccess(
  { client, accessToken }: SignedInAccount,
  id: string,
) {
  try {
    let { data, errors } = await client.graphql(ORDER_ACCESS, {
      accessToken,
      variables: { id },
    });
    if (data?.customer?.id && orderDenied(errors))
      return { state: "missing" } as const;
    if (errors?.length || !data || data.order === undefined)
      return { state: "failed" } as const;
    return ownsOrder(id, data.customer, data.order)
      ? ({ state: "ready" } as const)
      : ({ state: "missing" } as const);
  } catch (error) {
    return failure(error);
  }
}

async function orderPage(
  { client, accessToken }: SignedInAccount,
  id: string,
  after?: string,
) {
  let { data, errors } = await client.graphql(ORDER_DETAIL, {
    accessToken,
    variables: { id, after },
  });
  if (data?.customer?.id && orderDenied(errors))
    return { state: "missing" } as const;
  if (errors?.length || !data || data.order === undefined)
    return { state: "failed" } as const;
  if (!data.order || !ownsOrder(id, data.customer, data.order))
    return { state: "missing" } as const;
  let { lineItems, totalPrice, processedAt } = data.order;
  if (
    !Array.isArray(lineItems?.nodes) ||
    typeof lineItems.pageInfo?.hasNextPage !== "boolean" ||
    !totalPrice ||
    !Number.isFinite(Date.parse(processedAt)) ||
    (data.order.shippingAddress &&
      !Array.isArray(data.order.shippingAddress.formatted))
  )
    return { state: "failed" } as const;
  return { state: "ready", order: data.order } as const;
}

export type AccountOrder = Extract<
  Awaited<ReturnType<typeof orderPage>>,
  { state: "ready" }
>["order"];

// Align decimal places before summing. Never round individual allocations or
// apply this informational amount to Shopify's already-discounted total.
function totalSavings(order: AccountOrder) {
  let groups = [
    order.shippingDiscountAllocations,
    ...order.lineItems.nodes.map((line) => line.discountAllocations),
  ];
  let { currencyCode } = order.totalPrice;
  let sum = BigInt(0);
  let scale = 0;
  for (let group of groups) {
    if (!Array.isArray(group)) return null;
    for (let allocation of group) {
      let money = allocation?.allocatedAmount;
      if (
        money?.currencyCode !== currencyCode ||
        typeof money.amount !== "string" ||
        !/^\d+(\.\d+)?$/.test(money.amount)
      )
        return null;
      let [whole, fraction = ""] = money.amount.split(".");
      if (fraction.length > scale) {
        sum *= BigInt(`1${"0".repeat(fraction.length - scale)}`);
        scale = fraction.length;
      }
      sum += BigInt(whole + fraction.padEnd(scale, "0"));
    }
  }
  if (!sum) return null;
  let digits = sum.toString().padStart(scale + 1, "0");
  let amount = scale
    ? `${digits.slice(0, -scale)}.${digits.slice(-scale)}`
    : digits;
  return { amount, currencyCode };
}

export async function readAccountOrder(access: SignedInAccount, id: string) {
  try {
    let first = await orderPage(access, id);
    if (first.state !== "ready") return first;
    let order = first.order;
    let { pageInfo } = order.lineItems;
    if (!pageInfo.hasNextPage)
      return {
        state: "ready",
        data: order,
        savings: totalSavings(order),
      } as const;
    let nodes = [...order.lineItems.nodes];
    let seen = new Set<string>();
    while (pageInfo.hasNextPage) {
      let cursor = pageInfo.endCursor;
      if (!cursor || seen.has(cursor)) return { state: "failed" } as const;
      seen.add(cursor);
      let page = await orderPage(access, id, cursor);
      if (page.state !== "ready") return page;
      if (page.order.customer?.id !== order.customer?.id)
        return { state: "missing" } as const;
      nodes.push(...page.order.lineItems.nodes);
      pageInfo = page.order.lineItems.pageInfo;
    }
    let data = { ...order, lineItems: { nodes, pageInfo } };
    return { state: "ready", data, savings: totalSavings(data) } as const;
  } catch (error) {
    return failure(error);
  }
}
