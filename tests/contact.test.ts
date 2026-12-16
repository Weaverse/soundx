import { execFileSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

test("Contact renders the authored page and submits only validated storefront messages", () => {
  execFileSync(
    process.execPath,
    [fileURLToPath(new URL("./fixtures/contact.mjs", import.meta.url))],
    { stdio: "inherit" },
  );
});
