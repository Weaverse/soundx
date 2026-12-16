import { execFileSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

test("sitemap lists only published, canonical storefront routes", () => {
  execFileSync(
    process.execPath,
    [fileURLToPath(new URL("./fixtures/sitemap.mjs", import.meta.url))],
    { stdio: "pipe" },
  );
});
