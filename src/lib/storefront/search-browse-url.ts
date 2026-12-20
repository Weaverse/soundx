import { selectedMarketParams } from "./market-selection";
import { isStudioParam } from "@/lib/weaverse/studio-params";

export { studioParams as searchStudioParams } from "@/lib/weaverse/studio-params";

const ATTRIBUTION_PARAM =
  /^(?:utm_[a-z0-9_]+|gclid|fbclid|msclkid|pr_[a-z0-9_]+)$/i;

function isForwarded(name: string) {
  return isStudioParam(name) || ATTRIBUTION_PARAM.test(name);
}

export function searchForwardedParams(params: URLSearchParams) {
  return [...params]
    .filter(([name]) => isForwarded(name))
    .concat([...selectedMarketParams(params)]);
}

export function searchBrowseParams(params: URLSearchParams) {
  return new URLSearchParams(
    [...params]
      .filter(
        ([name]) =>
          name === "q" ||
          name === "sort_by" ||
          name === "after" ||
          name === "before" ||
          name.startsWith("filter.") ||
          isForwarded(name),
      )
      .concat([...selectedMarketParams(params)]),
  );
}
