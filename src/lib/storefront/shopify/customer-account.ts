import "server-only";

import { createCustomerSession } from "@shopify/hydrogen/customer-account";

import { readCustomerAccountConfig } from "./env";

let customerSession: ReturnType<typeof createCustomerSession> | undefined;

export function getCustomerSession() {
  if (customerSession) {
    return customerSession;
  }

  let config = readCustomerAccountConfig();
  if (!config) {
    return null;
  }

  customerSession = createCustomerSession({
    shopId: config.shopId,
    customerAccountApiClientId: config.clientId,
  });

  return customerSession;
}
