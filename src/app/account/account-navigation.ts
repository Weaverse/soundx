import {
  CUSTOMER_ACCOUNT_LOGIN_PATH,
  CUSTOMER_ACCOUNT_REFRESH_PATH,
} from "@shopify/hydrogen/customer-account";
import type { SearchParams } from "@/lib/weaverse/request-info";
import { studioParams } from "@/lib/weaverse/studio-params";

const PAGE_KEYS = [
  "ordersAfter",
  "ordersBefore",
  "addressesAfter",
  "addressesBefore",
] as const;
type PageKey = (typeof PAGE_KEYS)[number];
export type AccountPaging = Partial<Record<PageKey, string>>;

export function accountPaging(
  params: SearchParams | URLSearchParams,
): AccountPaging {
  let paging: AccountPaging = {};
  for (let key of PAGE_KEYS) {
    let value: SearchParams[string];
    if (params instanceof URLSearchParams) {
      let entries = params.getAll(key);
      if (entries.length !== 1) continue;
      value = entries[0];
    } else {
      value = params[key];
    }
    if (typeof value === "string" && /^[A-Za-z0-9_+/=-]{1,1024}$/.test(value)) {
      paging[key] = value;
    }
  }
  if (paging.ordersAfter) delete paging.ordersBefore;
  if (paging.addressesAfter) delete paging.addressesBefore;
  return paging;
}

function accountQuery(paging: AccountPaging, refreshed = false) {
  let params = new URLSearchParams();
  for (let key of PAGE_KEYS) {
    let value = paging[key];
    if (value) params.set(key, value);
  }
  if (refreshed) params.set("refreshed", "1");
  return params.size ? `?${params}` : "";
}

export function accountUrl(paging: AccountPaging, refreshed = false) {
  return `/account${accountQuery(paging, refreshed)}`;
}

export function accountRefreshUrl(
  paging: AccountPaging,
  marker: SearchParams[string],
) {
  return marker === "1"
    ? null
    : `${CUSTOMER_ACCOUNT_REFRESH_PATH}?return_to=${encodeURIComponent(accountUrl(paging, true))}`;
}

export function accountPageLinks(
  paging: AccountPaging,
  group: "orders" | "addresses",
  info: {
    hasPreviousPage: boolean;
    hasNextPage: boolean;
    startCursor?: string | null;
    endCursor?: string | null;
  },
) {
  let after = `${group}After` as const;
  let before = `${group}Before` as const;
  let base = { ...paging, [after]: undefined, [before]: undefined };
  return {
    previous:
      info.hasPreviousPage && info.startCursor
        ? `${accountUrl({ ...base, [before]: info.startCursor })}#${group}`
        : null,
    next:
      info.hasNextPage && info.endCursor
        ? `${accountUrl({ ...base, [after]: info.endCursor })}#${group}`
        : null,
    reset:
      paging[after] || paging[before] ? `${accountUrl(base)}#${group}` : null,
  };
}

const ORDER_PREFIX = "gid://shopify/Order/";

function orderGid(segment: string) {
  return /^[1-9]\d{0,19}$/.test(segment) ? ORDER_PREFIX + segment : null;
}

export function accountOrderUrl(id: string, paging: AccountPaging) {
  if (typeof id !== "string") return null;
  let segment = id.slice(ORDER_PREFIX.length);
  if (orderGid(segment) !== id) return null;
  return `/account/orders/${segment}${accountQuery(paging)}`;
}

export function orderRequest(segment: string, search: URLSearchParams) {
  let id = orderGid(segment);
  if (!id) return null;
  let paging = accountPaging(search);
  let returnTo = `/account/orders/${segment}${accountQuery(paging)}`;
  let retry = `/account/orders/${segment}${accountQuery(paging, true)}`;
  return {
    id,
    returnTo,
    back: `${accountUrl(paging)}#orders`,
    preview: studioParams(search).length > 0,
    loginFailed: search.getAll("login").includes("failed"),
    login: `${CUSTOMER_ACCOUNT_LOGIN_PATH}?return_to=${encodeURIComponent(returnTo)}`,
    refresh: search.getAll("refreshed").includes("1")
      ? null
      : `${CUSTOMER_ACCOUNT_REFRESH_PATH}?return_to=${encodeURIComponent(retry)}`,
  };
}
