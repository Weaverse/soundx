import "server-only";

import { createHash } from "node:crypto";

// Share concurrent delivery results within this process, not across instances.
// Keep only a digest as the key and remove it as soon as delivery settles.
export function sharePendingSubmission<T>(
  pending: Map<string, Promise<T>>,
  payload: string,
  deliver: () => Promise<T>,
): Promise<T> {
  let key = createHash("sha256").update(payload).digest("hex");
  let existing = pending.get(key);
  if (existing) return existing;

  let delivery = deliver().finally(() => pending.delete(key));
  pending.set(key, delivery);
  return delivery;
}
