"use server";

import { headers } from "next/headers";
import { type ContactResult, readContact } from "@/lib/contact/fields";
import { STUDIO_QUERY_HEADER } from "@/lib/weaverse/studio-params";

const PENDING = new Map<string, Promise<ContactResult>>();

export async function submitContact(
  form: FormData,
  preview: boolean,
): Promise<ContactResult> {
  if (!(form instanceof FormData) || typeof preview !== "boolean")
    return { status: "failed" };

  let result = readContact(form);
  if (result.status === "review") return result;

  let request = await headers();
  if (preview || request.get(STUDIO_QUERY_HEADER)) return { status: "preview" };

  let origin = request.get("origin");
  let host = request.get("x-forwarded-host") ?? request.get("host");
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== host)
    return { status: "failed" };

  // Keep delivery and its server-only dependencies behind the request checks.
  let { sharePendingSubmission } = await import("@/lib/pending-submission");
  return sharePendingSubmission(
    PENDING,
    JSON.stringify(result.values),
    async () => {
      let { deliverContact } = await import("@/lib/contact/delivery");
      return deliverContact(result.values);
    },
  );
}
