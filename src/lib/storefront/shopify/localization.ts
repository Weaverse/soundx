import "server-only";

import { gql, type ShopifyLocale } from "@shopify/hydrogen";
import { cacheLife } from "next/cache";
import {
  type MarketSnapshot,
  selectedMarketParams,
} from "@/lib/storefront/market-selection";
import { createShopifyReadClient } from "./client";
import { SHOPIFY_READ_LOCALE } from "./env";

const STOREFRONT_LOCALIZATION_QUERY = gql(`
  query StorefrontLocalization {
    localization {
      country {
        isoCode
        currency { isoCode }
      }
      language { isoCode }
      availableCountries {
        isoCode
        name
        currency { isoCode symbol }
        defaultLanguage { isoCode }
        availableLanguages { isoCode endonymName }
      }
    }
  }
`);

export async function readStorefrontLocalization() {
  let { data, errors } = await createShopifyReadClient().graphql(
    STOREFRONT_LOCALIZATION_QUERY,
  );

  if (errors?.length || !data?.localization) {
    throw new Error("Could not read Shopify storefront localization.");
  }

  return data.localization;
}

export async function readCachedStorefrontLocalization() {
  "use cache";
  cacheLife("minutes");
  return readStorefrontLocalization();
}

export function appliedStorefrontMarket(
  localization: StorefrontLocalization,
  params: URLSearchParams,
) {
  let query = selectedMarketParams(params);
  return resolveStorefrontLocale(localization, {
    country: query.get("country") ?? undefined,
    language: query.get("language") ?? undefined,
  });
}

export function marketSnapshot(
  localization: StorefrontLocalization,
  params: URLSearchParams,
): MarketSnapshot {
  let applied = appliedStorefrontMarket(localization, params);
  let countries = localization.availableCountries.flatMap((country) => {
    let languages = country.availableLanguages
      .filter(({ isoCode }) => isHydrogenLanguage(isoCode))
      .map(({ isoCode, endonymName }) => ({
        code: isoCode,
        name: endonymName || isoCode,
      }));
    let first = languages[0];
    if (!first) return [];
    return [
      {
        code: country.isoCode,
        name: country.name,
        currency: country.currency.isoCode,
        symbol: country.currency.symbol,
        defaultLanguage:
          languages.find(
            ({ code }) => code === country.defaultLanguage?.isoCode,
          )?.code ?? first.code,
        languages,
      },
    ];
  });
  return { applied, countries };
}

export async function readStorefrontLocale(
  params?: URLSearchParams,
  readLocalization = readCachedStorefrontLocalization,
) {
  if (!params || (!params.has("country") && !params.has("language")))
    return undefined;
  return appliedStorefrontMarket(await readLocalization(), params);
}

type StorefrontLocalization = Awaited<
  ReturnType<typeof readStorefrontLocalization>
>;

function isHydrogenLanguage(
  language: StorefrontLocalization["language"]["isoCode"],
) {
  // These codes exist in Storefront API but not in the shared Hydrogen locale.
  return language !== "LA" && language !== "MO" && language !== "SH";
}

export function resolveStorefrontLocale(
  localization: StorefrontLocalization,
  selection: { country?: string; language?: string } = {},
): ShopifyLocale & {
  currency: StorefrontLocalization["country"]["currency"]["isoCode"];
} {
  let countryCode = selection.country?.trim().toUpperCase();
  let languageCode = selection.language?.trim().toUpperCase();

  let countries = localization.availableCountries
    .map(({ availableLanguages, ...country }) => ({
      ...country,
      languages: availableLanguages
        .map(({ isoCode }) => isoCode)
        .filter(isHydrogenLanguage),
    }))
    .filter(({ languages }) => languages.length > 0);
  let country =
    countries.find((option) => option.isoCode === countryCode) ??
    countries.find((option) => option.isoCode === localization.country.isoCode);

  let defaultLanguage = localization.language.isoCode;
  let language =
    country?.languages.find((code) => code === languageCode) ??
    country?.languages.find(
      (code) => code === country?.defaultLanguage?.isoCode,
    ) ??
    country?.languages[0] ??
    (isHydrogenLanguage(defaultLanguage)
      ? defaultLanguage
      : SHOPIFY_READ_LOCALE.language);

  return {
    country: country?.isoCode ?? localization.country.isoCode,
    language,
    currency:
      country?.currency.isoCode ?? localization.country.currency.isoCode,
  };
}
