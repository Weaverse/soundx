import { execFileSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

test("robots.txt resolves the canonical sitemap origin at request time", () => {
  execFileSync(
    process.execPath,
    [fileURLToPath(new URL("./fixtures/robots-origin.mjs", import.meta.url))],
    { stdio: "pipe" },
  );
});
