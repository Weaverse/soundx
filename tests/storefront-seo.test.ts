import { execFileSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

test("Public SEO uses the runtime origin, preserves authored choices, and never indexes a preview", () => {
  execFileSync(
    process.execPath,
    [fileURLToPath(new URL("./fixtures/storefront-seo.mjs", import.meta.url))],
    { stdio: "pipe" },
  );
});
