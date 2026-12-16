import { execFileSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

test("Customer Account sessions round-trip through authenticated HTTPS cookies", () => {
  execFileSync(
    process.execPath,
    [
      fileURLToPath(
        new URL("./fixtures/customer-account-session.mjs", import.meta.url),
      ),
    ],
    { stdio: "inherit" },
  );
});
