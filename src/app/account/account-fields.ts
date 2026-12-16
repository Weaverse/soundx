export const NAME_FIELDS = [
  {
    name: "firstName",
    autoComplete: "given-name",
    maxLength: 100,
    required: true,
  },
  {
    name: "lastName",
    autoComplete: "family-name",
    maxLength: 100,
    required: true,
  },
] as const;

export const ADDRESS_FIELDS = [
  ...NAME_FIELDS,
  {
    name: "company",
    autoComplete: "organization",
    maxLength: 100,
    required: false,
  },
  {
    name: "address1",
    autoComplete: "address-line1",
    maxLength: 255,
    required: true,
  },
  {
    name: "address2",
    autoComplete: "address-line2",
    maxLength: 255,
    required: false,
  },
  {
    name: "city",
    autoComplete: "address-level2",
    maxLength: 100,
    required: true,
  },
  {
    name: "zoneCode",
    autoComplete: "address-level1",
    maxLength: 16,
    required: false,
  },
  { name: "zip", autoComplete: "postal-code", maxLength: 32, required: false },
  {
    name: "countryCode",
    autoComplete: "country",
    maxLength: 2,
    required: true,
  },
  { name: "phoneNumber", autoComplete: "tel", maxLength: 32, required: false },
] as const;

export type AccountField = (typeof ADDRESS_FIELDS)[number]["name"];
export type AccountFieldValues = Partial<Record<AccountField, string>>;
export type AccountActionResult =
  | "success"
  | "invalid"
  | "unauthorized"
  | "failed"
  | null;
