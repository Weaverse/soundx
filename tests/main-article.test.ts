import { execFileSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

test("Main Article isolates Shopify content, SDK identity and route errors", () => {
  execFileSync(
    process.execPath,
    [fileURLToPath(new URL("./fixtures/main-article.mjs", import.meta.url))],
    { stdio: "pipe" },
  );
});
