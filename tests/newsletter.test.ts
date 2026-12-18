import { execFileSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

test("Newsletter submits consent to the configured list and skips Studio requests", () => {
  execFileSync(
    process.execPath,
    [fileURLToPath(new URL("./fixtures/newsletter.mjs", import.meta.url))],
    { stdio: "inherit" },
  );
});
