import { CUSTOMER_ACCOUNT_REFRESH_PATH } from "@shopify/hydrogen/customer-account";
import type { SearchParams } from "@/lib/weaverse/request-info";

const PAGE_KEYS = [
  "ordersAfter",
  "ordersBefore",
  "addressesAfter",
  "addressesBefore",
] as const;
type PageKey = (typeof PAGE_KEYS)[number];
export type AccountPaging = Partial<Record<PageKey, string>>;

export function accountPaging(params: SearchParams): AccountPaging {
  let paging: AccountPaging = {};
  for (let key of PAGE_KEYS) {
    let value = params[key];
    if (typeof value === "string" && /^[A-Za-z0-9_+/=-]{1,1024}$/.test(value)) {
      paging[key] = value;
    }
  }
  if (paging.ordersAfter) delete paging.ordersBefore;
  if (paging.addressesAfter) delete paging.addressesBefore;
  return paging;
}

export function accountUrl(paging: AccountPaging, refreshed = false) {
  let params = new URLSearchParams();
  for (let key of PAGE_KEYS) {
    let value = paging[key];
    if (value) params.set(key, value);
  }
  if (refreshed) params.set("refreshed", "1");
  return params.size ? `/account?${params}` : "/account";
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
