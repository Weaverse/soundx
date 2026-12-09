import "server-only";

import {
  formatMoney,
  getFilterRemovalUrl,
  isFilterInputActive,
  parseCollectionParams,
  serializeCollectionParams,
} from "@shopify/hydrogen";
import type {
  CurrencyCode,
  Filter,
} from "@shopify/hydrogen/storefront-api-types";

type CollectionUrlFilter = ReturnType<
  typeof parseCollectionParams
>["filters"][number];

const TECHNICAL_NAMESPACE = "soundx_filter";
const TECHNICAL_KEYS = new Set([
  "accessory_purpose",
  "battery_life",
  "width",
  "connectivity",
  "headphone_weight",
  "anc",
  "weight_class",
  "max_spl",
  "driver_size",
]);

export function readTechnicalFilterKeys(
  field?: {
    type: string;
    value: string;
  } | null,
): string[] {
  if (field?.type !== "list.single_line_text_field") return [];
  try {
    let keys: unknown = JSON.parse(field.value);
    return Array.isArray(keys)
      ? [
          ...new Set(
            keys.filter(
              (key): key is string =>
                typeof key === "string" && TECHNICAL_KEYS.has(key),
            ),
          ),
        ]
      : [];
  } catch {
    return [];
  }
}

export function isTechnicalFilter(filter: CollectionUrlFilter) {
  return filter.productMetafield?.namespace === TECHNICAL_NAMESPACE;
}

export function allowsCollectionFilter(
  filter: CollectionUrlFilter,
  keys: string[],
) {
  if (!isTechnicalFilter(filter)) return true;
  let field = filter.productMetafield;
  return (
    !!field &&
    keys.includes(field.key) &&
    typeof field.value === "string" &&
    field.value.trim().length > 0
  );
}

const PRICE_MIN = "filter.v.price.gte";
const PRICE_MAX = "filter.v.price.lte";
const PRICE_DECIMAL = /^(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;

type FilterOption = {
  id: string;
  label: string;
  count?: number;
  name: string;
  value: string;
  checked: boolean;
};

type FilterGroup = { id: string; label: string } & (
  | {
      type: "choices";
      options: FilterOption[];
      singleName?: string;
      defaultOpen: boolean;
    }
  | {
      type: "price";
      currencyCode: CurrencyCode;
      symbol: string;
      highestPrice?: string;
      bounds: { name: string; bound: "min" | "max"; value: string }[];
    }
);

export type CollectionFilters = {
  pathname: string;
  formKey: string;
  hidden: [string, string][];
  groups: FilterGroup[];
  chips: { label: string; href: string }[];
  clearHref: string;
};

function serialize(filters: CollectionUrlFilter[]) {
  return serializeCollectionParams({
    filters,
    sortKey: undefined,
    reverse: false,
  });
}

function parseSupportedCollectionFilters(params: URLSearchParams) {
  // Shopify taxonomy facets are outside SoundX's current filter set.
  return parseCollectionParams(params).filters.filter(
    (filter) => !("category" in filter),
  );
}

export function readCollectionFilterSelection(searchParams: URLSearchParams) {
  let params = new URLSearchParams(searchParams);
  for (let name of new Set(params.keys())) {
    if (!name.startsWith("filter.")) continue;
    // Hydrogen decodes nested keys and accepts localized numbers. Native
    // number inputs submit plain decimals, and empty fields mean no bound.
    try {
      decodeURIComponent(name);
    } catch {
      params.delete(name);
      continue;
    }
    if (name === PRICE_MIN || name === PRICE_MAX) {
      let value = params.get(name) ?? "";
      if (PRICE_DECIMAL.test(value) && Number.isFinite(Number(value))) {
        params.set(name, String(Number(value)));
      } else {
        params.delete(name);
      }
    }
  }
  return parseSupportedCollectionFilters(params);
}

export function parseFilterInput(input: unknown) {
  try {
    let filter: unknown = typeof input === "string" ? JSON.parse(input) : input;
    if (!filter || typeof filter !== "object" || Array.isArray(filter)) return;
    return filter as CollectionUrlFilter;
  } catch {
    // Invalid Shopify filter input.
  }
}

function filterValue(input: unknown) {
  let filter = parseFilterInput(input);
  if (!filter) return;
  try {
    let json = JSON.stringify(filter);
    let params = serialize([filter]);
    // A control must survive the installed SDK's URL round trip.
    if (isFilterInputActive(parseSupportedCollectionFilters(params), json)) {
      return { params, json };
    }
  } catch {
    // Skip a value the installed SDK cannot represent.
  }
}

type PriceFacet = {
  type: Filter["type"];
  values: { input: unknown }[];
};

function readHighestPrice(facets: PriceFacet[]) {
  for (let facet of facets) {
    if (facet.type !== "PRICE_RANGE") continue;
    for (let { input } of facet.values) {
      let max: unknown = parseFilterInput(input)?.price?.max;
      if (
        typeof max !== "number" &&
        !(typeof max === "string" && PRICE_DECIMAL.test(max))
      )
        continue;
      let amount = Number(max);
      if (Number.isFinite(amount) && amount >= 0) return String(amount);
    }
  }
}

export function prepareCollectionFilters(
  pathname: string,
  searchParams: URLSearchParams,
  selected: CollectionUrlFilter[],
  facets: Filter[],
  currencyCode?: CurrencyCode,
  priceFacets: PriceFacet[] = [],
  technicalKeys: string[] = [],
): CollectionFilters {
  let active = serialize(selected);
  let hidden = [...searchParams].filter(
    ([name]) =>
      !name.startsWith("filter.") && name !== "before" && name !== "after",
  );
  let preserved = new URLSearchParams(hidden);
  let removalParams = new URLSearchParams([...hidden, ...active]);
  let labels = new Map<string, string>();
  let owned = new URLSearchParams();
  let singleNames = new Set<string>();
  let groups: FilterGroup[] = [];

  for (let { id, label, type, values } of facets) {
    if (type === "PRICE_RANGE") {
      let hasPrice = values.some(({ input }) => {
        let params = filterValue(input)?.params;
        return params?.has(PRICE_MIN) || params?.has(PRICE_MAX);
      });
      if (!currencyCode || !hasPrice || singleNames.has(PRICE_MIN)) continue;

      singleNames.add(PRICE_MIN);
      singleNames.add(PRICE_MAX);
      let highest = readHighestPrice(priceFacets);
      groups.push({
        id,
        label,
        type: "price",
        currencyCode,
        symbol: formatMoney({ amount: "0", currencyCode }, { locale: "en-US" })
          .currencyNarrowSymbol,
        highestPrice:
          highest === undefined
            ? undefined
            : formatMoney(
                { amount: highest, currencyCode },
                { locale: "en-US" },
              ).toString(),
        bounds: [
          { name: PRICE_MIN, bound: "min", value: active.get(PRICE_MIN) ?? "" },
          { name: PRICE_MAX, bound: "max", value: active.get(PRICE_MAX) ?? "" },
        ],
      });
      continue;
    }
    if (type !== "LIST" && type !== "BOOLEAN") continue;

    let options: FilterOption[] = [];
    for (let value of values) {
      let input = parseFilterInput(value.input);
      if (!input || !allowsCollectionFilter(input, technicalKeys)) continue;
      let decoded = filterValue(input);
      if (decoded?.params.size !== 1) continue;
      let [[name, param]] = decoded.params;
      let [filter] = parseCollectionParams(decoded.params).filters;
      if (filter.price || owned.has(name, param)) continue;

      owned.append(name, param);
      labels.set(decoded.params.toString(), value.label);
      options.push({
        id: value.id,
        label: value.label,
        // Shopify can count a mixed-stock product in both Availability options.
        count: typeof filter.available === "boolean" ? undefined : value.count,
        name,
        value: param,
        checked: isFilterInputActive(selected, decoded.json),
      });
      if (typeof filter.available === "boolean" || type === "BOOLEAN") {
        singleNames.add(name);
      }
    }
    if (options.length) {
      let defaultOpen = options.some(
        ({ name, checked }) =>
          checked ||
          (name !== "filter.v.availability" && name !== "filter.p.vendor"),
      );
      groups.push({ id, label, type: "choices", options, defaultOpen });
    }
  }

  for (let group of groups) {
    if (group.type !== "choices") continue;
    let [first] = group.options;
    if (
      singleNames.has(first.name) &&
      group.options.every(({ name }) => name === first.name)
    ) {
      group.singleName = first.name;
    }
  }

  let chips = new Map<string, CollectionFilters["chips"][number]>();
  for (let filter of selected) {
    let params = serialize([filter]);
    let key = params.toString();
    let label = labels.get(key) ?? [...params.values()].join(" – ");
    if (filter.price && currencyCode) label = `${label} ${currencyCode}`;
    let removal = getFilterRemovalUrl(removalParams, filter);
    chips.set(key, {
      label,
      href: removal === "?" ? pathname : pathname + removal,
    });
  }
  hidden.push(
    ...[...active].filter(
      ([name, value]) => !singleNames.has(name) && !owned.has(name, value),
    ),
  );

  return {
    pathname,
    formKey: removalParams.toString(),
    hidden,
    groups,
    chips: [...chips.values()],
    clearHref: preserved.size ? `${pathname}?${preserved}` : pathname,
  };
}
