import { execFileSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

test("Customer Account configuration distinguishes complete, partial, and absent settings", () => {
  execFileSync(
    process.execPath,
    [
      fileURLToPath(
        new URL("./fixtures/customer-account-config.mjs", import.meta.url),
      ),
    ],
    { stdio: "inherit" },
  );
});
