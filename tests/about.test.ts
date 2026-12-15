import { execFileSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

test("About uses the authored CUSTOM page and preserves its request identity", () => {
  execFileSync(
    process.execPath,
    [fileURLToPath(new URL("./fixtures/about.mjs", import.meta.url))],
    { stdio: "inherit" },
  );
});
