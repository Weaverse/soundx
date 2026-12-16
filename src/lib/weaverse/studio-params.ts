import type { SearchParams } from "./request-info";

const STUDIO_PARAM =
  /^(?:isDesignMode|isPreviewMode|sectionType|__revisionId|__weaverseDraftItem|weaverse(?:DraftItem|ProjectId|Host|Version|Incarnation|TemplateId))$/i;

export const STUDIO_PATH_HEADER = "x-soundx-studio-path";
export const STUDIO_QUERY_HEADER = "x-soundx-search-studio";

export function isStudioParam(name: string) {
  return STUDIO_PARAM.test(name);
}

export function studioParams(params: URLSearchParams) {
  return [...params].filter(([name]) => isStudioParam(name));
}

export function studioRequestParams(params: URLSearchParams): SearchParams {
  let allowed = new URLSearchParams(studioParams(params));
  allowed.sort();
  return Object.fromEntries(
    [...new Set(allowed.keys())].map((name) => [name, allowed.getAll(name)]),
  );
}

export function isStudioCanvasPath(pathname: string | null) {
  return (
    pathname === "/cart" ||
    pathname === "/search" ||
    pathname === "/account" ||
    pathname === "/about" ||
    pathname === "/contact"
  );
}
