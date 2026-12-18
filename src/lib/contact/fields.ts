export const CONTACT_FIELDS = [
  {
    name: "name",
    type: "text",
    autoComplete: "name",
    required: true,
    maxLength: 200,
  },
  {
    name: "email",
    type: "email",
    autoComplete: "email",
    required: true,
    maxLength: 254,
  },
  {
    name: "phone",
    type: "tel",
    autoComplete: "tel",
    required: false,
    maxLength: 40,
  },
  {
    name: "company",
    type: "text",
    autoComplete: "organization",
    required: false,
    maxLength: 200,
  },
  {
    name: "message",
    type: "textarea",
    autoComplete: undefined,
    required: true,
    maxLength: 5000,
  },
] as const;

export type ContactField = (typeof CONTACT_FIELDS)[number]["name"];
export type ContactMessage = Record<ContactField, string>;
type FieldErrors = Partial<
  Record<ContactField, "required" | "invalid" | "invalidEmail" | "tooLong">
>;

export type ContactResult =
  | { status: "review"; errors: FieldErrors }
  | { status: "accepted" | "preview" | "unavailable" | "failed" };

export function validEmail(text: string) {
  let [local, domain, extra] = text.split("@");
  if (!local || local.length > 64 || !domain || extra !== undefined)
    return false;
  let labels = domain.split(".");
  return (
    /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/i.test(local) &&
    !local.startsWith(".") &&
    !local.endsWith(".") &&
    !local.includes("..") &&
    labels.length > 1 &&
    labels.every((label) =>
      /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label),
    )
  );
}

export function readContact(form: FormData) {
  let errors: FieldErrors = {};
  let values: ContactMessage = {
    name: "",
    email: "",
    phone: "",
    company: "",
    message: "",
  };
  for (let { name, required, maxLength } of CONTACT_FIELDS) {
    let entries = form.getAll(name);
    let value = entries[0] ?? "";
    if (entries.length > 1 || typeof value !== "string") {
      errors[name] = "invalid";
      continue;
    }
    let text = value.trim();
    if (required && !text) errors[name] = "required";
    else if (value.length > maxLength) errors[name] = "tooLong";
    else if (name === "email" && !validEmail(text))
      errors[name] = "invalidEmail";
    values[name] = name === "email" ? text.toLowerCase() : text;
  }
  return Object.keys(errors).length
    ? { status: "review" as const, errors }
    : { status: "valid" as const, values };
}
