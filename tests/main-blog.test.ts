import { execFileSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

test("Main Blog respects authored SDK pages and Shopify cursor boundaries", () => {
  execFileSync(
    process.execPath,
    [fileURLToPath(new URL("./fixtures/main-blog.mjs", import.meta.url))],
    { stdio: "pipe" },
  );
});
