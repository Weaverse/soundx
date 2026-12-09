import "server-only";

import { gql } from "@shopify/hydrogen";
import { createShopifyReadClient } from "./client";

const SHOP_POLICIES_QUERY = gql(`
  query ShopPolicies {
    shop {
      termsOfService { handle title body }
      privacyPolicy { handle title body }
      refundPolicy { handle title body }
      shippingPolicy { handle title body }
    }
  }
`);

export async function readShopPolicies() {
  let { data, errors } =
    await createShopifyReadClient().graphql(SHOP_POLICIES_QUERY);

  if (errors?.length || !data?.shop) {
    throw new Error("Could not read Shopify store policies.");
  }

  let { termsOfService, privacyPolicy, refundPolicy, shippingPolicy } =
    data.shop;

  return [termsOfService, privacyPolicy, refundPolicy, shippingPolicy].flatMap(
    (policy) => (policy?.body.trim() ? [policy] : []),
  );
}
