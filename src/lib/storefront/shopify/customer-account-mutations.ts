import "server-only";

import { gql } from "@shopify/hydrogen/customer-account";
import type { CustomerAddressInput } from "@shopify/hydrogen/customer-account-api-types";
import { ADDRESS_FIELDS, NAME_FIELDS } from "@/app/account/account-fields";
import type { SignedInAccount } from "./customer-account-access";

const UPDATE_PROFILE = gql(`
  mutation SoundXUpdateProfile($input: CustomerUpdateInput!) {
    customerUpdate(input: $input) {
      customer { firstName lastName }
      userErrors { code }
    }
  }
`);

const CREATE_ADDRESS = gql(`
  mutation SoundXCreateAddress($address: CustomerAddressInput!, $defaultAddress: Boolean!) {
    customerAddressCreate(address: $address, defaultAddress: $defaultAddress) {
      customerAddress { id }
      userErrors { code }
    }
  }
`);

const UPDATE_ADDRESS = gql(`
  mutation SoundXUpdateAddress($addressId: ID!, $address: CustomerAddressInput!, $defaultAddress: Boolean!) {
    customerAddressUpdate(addressId: $addressId, address: $address, defaultAddress: $defaultAddress) {
      customerAddress { id }
      userErrors { code }
    }
  }
`);

const DELETE_ADDRESS = gql(`
  mutation SoundXDeleteAddress($addressId: ID!) {
    customerAddressDelete(addressId: $addressId) {
      deletedAddressId
      userErrors { code }
    }
  }
`);

function readFields<Name extends string>(
  form: FormData,
  fields: readonly { name: Name; maxLength: number; required: boolean }[],
) {
  let values: Partial<Record<Name, string>> = {};
  for (let { name, maxLength, required } of fields) {
    let entries = form.getAll(name);
    let raw = entries[0] ?? "";
    if (
      entries.length > 1 ||
      typeof raw !== "string" ||
      raw.length > maxLength ||
      /[\p{Cc}]/u.test(raw)
    )
      return null;
    let value = raw.trim();
    if (!value && required) return null;
    values[name] = value;
  }
  return values;
}

export function readAccountName(form: FormData) {
  return readFields(form, NAME_FIELDS);
}

export function readAccountAddress(
  form: FormData,
): CustomerAddressInput | null {
  let values = readFields(form, ADDRESS_FIELDS);
  if (!values) return null;
  let countryCode = values.countryCode?.toUpperCase();
  let regionNames = new Intl.DisplayNames("en", {
    type: "region",
    fallback: "none",
  });
  if (
    !countryCode ||
    !/^[A-Z]{2}$/.test(countryCode) ||
    !regionNames.of(countryCode)
  )
    return null;
  let zoneCode = values.zoneCode?.toUpperCase();
  if (zoneCode && !/^[A-Z0-9]+(?:-[A-Z0-9]+)*$/.test(zoneCode)) return null;
  let phoneNumber = values.phoneNumber?.replace(/[\s().-]/g, "");
  if (phoneNumber && !/^\+[1-9][0-9]{3,14}$/.test(phoneNumber)) return null;
  return {
    ...values,
    countryCode: countryCode as CustomerAddressInput["countryCode"],
    zoneCode: zoneCode || null,
    phoneNumber: phoneNumber || null,
  };
}

export function isAccountAddressId(id: unknown): id is string {
  return (
    typeof id === "string" &&
    /^gid:\/\/shopify\/CustomerAddress\/[0-9]{1,24}$/.test(id)
  );
}

export async function updateAccountName(
  { client, accessToken }: SignedInAccount,
  input: NonNullable<ReturnType<typeof readAccountName>>,
) {
  let { data, errors } = await client.graphql(UPDATE_PROFILE, {
    accessToken,
    variables: { input },
  });
  let result = data?.customerUpdate;
  return (
    !errors?.length &&
    result?.userErrors?.length === 0 &&
    result.customer?.firstName === input.firstName &&
    result.customer?.lastName === input.lastName
  );
}

export async function saveAccountAddress(
  { client, accessToken }: SignedInAccount,
  addressId: string | null,
  address: CustomerAddressInput,
  defaultAddress: boolean,
) {
  // Shopify applies the access token's customer scope to the requested address ID.
  if (addressId) {
    let { data, errors } = await client.graphql(UPDATE_ADDRESS, {
      accessToken,
      variables: { addressId, address, defaultAddress },
    });
    let result = data?.customerAddressUpdate;
    return (
      !errors?.length &&
      result?.userErrors?.length === 0 &&
      result.customerAddress?.id === addressId
    );
  }
  let { data, errors } = await client.graphql(CREATE_ADDRESS, {
    accessToken,
    variables: { address, defaultAddress },
  });
  let result = data?.customerAddressCreate;
  return (
    !errors?.length &&
    result?.userErrors?.length === 0 &&
    isAccountAddressId(result.customerAddress?.id)
  );
}

export async function deleteAccountAddress(
  { client, accessToken }: SignedInAccount,
  addressId: string,
) {
  let { data, errors } = await client.graphql(DELETE_ADDRESS, {
    accessToken,
    variables: { addressId },
  });
  let result = data?.customerAddressDelete;
  return (
    !errors?.length &&
    result?.userErrors?.length === 0 &&
    result.deletedAddressId === addressId
  );
}
