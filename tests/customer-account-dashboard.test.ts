import { execFileSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

test("account requests isolate customer sessions and sanitize provider failures", () => {
  execFileSync(
    process.execPath,
    [
      fileURLToPath(
        new URL("./fixtures/customer-account-dashboard.mjs", import.meta.url),
      ),
    ],
    { stdio: "inherit" },
  );
});
