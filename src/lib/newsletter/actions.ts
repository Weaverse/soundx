"use server";

import { headers } from "next/headers";
import { validEmail } from "@/lib/contact/fields";
import { isStudioRequest } from "@/lib/storefront/indexing";

export type NewsletterResult =
  | "accepted"
  | "failed"
  | "invalid"
  | "preview"
  | "unavailable";

const PENDING = new Map<string, Promise<NewsletterResult>>();

export async function submitNewsletter(
  email: string,
  consent: boolean,
  preview: boolean,
): Promise<NewsletterResult> {
  if (consent !== true || typeof preview !== "boolean") return "failed";
  if (typeof email !== "string" || email.length > 254) return "invalid";

  let address = email.trim();
  if (!validEmail(address)) return "invalid";

  let request = await headers();
  let origin = request.get("origin");
  let host = request.get("x-forwarded-host") ?? request.get("host");
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== host)
    return "failed";

  let referer = request.get("referer");
  let page = referer && URL.canParse(referer) ? new URL(referer) : null;
  if (
    preview ||
    (page?.origin === origin && isStudioRequest(page.searchParams))
  )
    return "preview";

  let normalized = address.toLowerCase();
  // Keep delivery and its server-only dependencies behind the request checks.
  let { sharePendingSubmission } = await import("@/lib/pending-submission");
  return sharePendingSubmission(PENDING, normalized, async () => {
    let { deliverNewsletterSubscription } = await import("./delivery");
    return deliverNewsletterSubscription(normalized);
  });
}
