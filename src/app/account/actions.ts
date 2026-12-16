"use server";

import { headers } from "next/headers";
import {
  readAccountAccess,
  type SignedInAccount,
} from "@/lib/storefront/shopify/customer-account-access";
import {
  deleteAccountAddress,
  isAccountAddressId,
  readAccountAddress,
  readAccountName,
  saveAccountAddress,
  updateAccountName,
} from "@/lib/storefront/shopify/customer-account-mutations";
import { STUDIO_QUERY_HEADER } from "@/lib/weaverse/studio-params";
import type { AccountActionResult } from "./account-fields";

async function mutate(
  update: (account: SignedInAccount) => Promise<boolean | "invalid">,
): Promise<AccountActionResult> {
  try {
    let request = await headers();
    if (request.get(STUDIO_QUERY_HEADER)) return "unauthorized";
    let account = await readAccountAccess(request.get("cookie"));
    if (account.state === "unavailable") return "failed";
    if (
      account.state !== "signed-in" ||
      request.get("origin") !== account.origin
    ) {
      return "unauthorized";
    }
    let result = await update(account);
    if (result === "invalid") return result;
    return result ? "success" : "failed";
  } catch {
    return "failed";
  }
}

export async function saveProfile(
  _previous: AccountActionResult,
  form: FormData,
) {
  return mutate(async (account) => {
    let input = readAccountName(form);
    return input ? updateAccountName(account, input) : "invalid";
  });
}

export async function saveAddress(
  addressId: string | null,
  _previous: AccountActionResult,
  form: FormData,
) {
  return mutate(async (account) => {
    let address = readAccountAddress(form);
    let defaultValues = form.getAll("defaultAddress");
    if (
      !address ||
      (addressId !== null && !isAccountAddressId(addressId)) ||
      defaultValues.length > 1 ||
      (defaultValues.length && defaultValues[0] !== "on")
    ) {
      return "invalid";
    }
    return saveAccountAddress(
      account,
      addressId,
      address,
      defaultValues[0] === "on",
    );
  });
}

export async function removeAddress(
  addressId: string,
  _previous: AccountActionResult,
) {
  return mutate(async (account) =>
    isAccountAddressId(addressId)
      ? deleteAccountAddress(account, addressId)
      : "invalid",
  );
}
