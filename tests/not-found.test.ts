import { execFileSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

test("Shopify redirects use the original URL only for eligible misses", () => {
  execFileSync(
    process.execPath,
    [fileURLToPath(new URL("./fixtures/not-found.mjs", import.meta.url))],
    { stdio: "inherit" },
  );
});
