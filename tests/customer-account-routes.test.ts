import { execFileSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

test("the account proxy commits and reads the session through Shopify login, callback and logout", () => {
  execFileSync(
    process.execPath,
    [
      fileURLToPath(
        new URL("./fixtures/customer-account-routes.mjs", import.meta.url),
      ),
    ],
    { stdio: "inherit" },
  );
});
