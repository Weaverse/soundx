import "server-only";

import {
  CustomerAccountApiError,
  CustomerAccountAuthenticationError,
  gql,
} from "@shopify/hydrogen/customer-account";
import type { AccountPaging } from "@/app/account/account-navigation";
import type { SignedInAccount } from "./customer-account-access";

const ACCOUNT_ADDRESS = gql(`
  fragment SoundXAccountAddress on CustomerAddress {
    id firstName lastName name company address1 address2 city zoneCode zip countryCode phoneNumber
    formatted(withCompany: true, withName: false)
  }
`);

const ACCOUNT_DASHBOARD = gql(
  `
  query SoundXAccountDashboard(
    $ordersFirst: Int, $ordersLast: Int, $ordersAfter: String, $ordersBefore: String,
    $addressesFirst: Int, $addressesLast: Int, $addressesAfter: String, $addressesBefore: String,
    $includeDefault: Boolean!, $language: LanguageCode
  ) @inContext(language: $language) {
    customer {
      firstName lastName emailAddress { emailAddress }
      orders(first: $ordersFirst, last: $ordersLast, after: $ordersAfter, before: $ordersBefore, sortKey: PROCESSED_AT, reverse: true) {
        nodes {
          number processedAt fulfillmentStatus statusPageUrl
          lineItems(first: 10) {
            nodes { title image { url } }
            pageInfo { hasNextPage }
          }
        }
        pageInfo { hasNextPage hasPreviousPage startCursor endCursor }
      }
      defaultAddress @include(if: $includeDefault) { ...SoundXAccountAddress }
      addresses(first: $addressesFirst, last: $addressesLast, after: $addressesAfter, before: $addressesBefore, skipDefault: true) {
        nodes { ...SoundXAccountAddress }
        pageInfo { hasNextPage hasPreviousPage startCursor endCursor }
      }
    }
  }
`,
  [ACCOUNT_ADDRESS],
);

export async function readAccountDashboard(
  { client, accessToken }: SignedInAccount,
  paging: AccountPaging,
) {
  try {
    let { data, errors } = await client.graphql(ACCOUNT_DASHBOARD, {
      accessToken,
      variables: {
        ...paging,
        ordersFirst: paging.ordersBefore ? undefined : 2,
        ordersLast: paging.ordersBefore ? 2 : undefined,
        addressesFirst: paging.addressesBefore ? undefined : 6,
        addressesLast: paging.addressesBefore ? 6 : undefined,
        includeDefault: !paging.addressesAfter,
      },
    });
    if (errors?.length || !data?.customer) return { state: "failed" } as const;
    return { state: "ready", data: data.customer } as const;
  } catch (error) {
    if (
      error instanceof CustomerAccountAuthenticationError ||
      (error instanceof CustomerAccountApiError && error.status === 401)
    ) {
      return { state: "unauthorized" } as const;
    }
    return { state: "failed" } as const;
  }
}

export type AccountDashboardData = Extract<
  Awaited<ReturnType<typeof readAccountDashboard>>,
  { state: "ready" }
>["data"];
