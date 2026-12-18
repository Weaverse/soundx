import { execFileSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

test("Judge.me reads and writes enforce their provider contracts", () => {
  execFileSync(
    process.execPath,
    [
      fileURLToPath(
        new URL("./fixtures/product-review-provider.mjs", import.meta.url),
      ),
    ],
    { stdio: "inherit" },
  );
});
