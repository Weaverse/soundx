import { execFileSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

test("order detail isolates sessions and verifies ownership before streaming and rendering", () => {
  execFileSync(
    process.execPath,
    [
      fileURLToPath(
        new URL("./fixtures/customer-account-order.mjs", import.meta.url),
      ),
    ],
    { stdio: "inherit" },
  );
});
