import { execFileSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

test("Cart keeps its live panels and renders a route-scoped Weaverse canvas", () => {
  execFileSync(
    process.execPath,
    [fileURLToPath(new URL("./fixtures/cart-studio.mjs", import.meta.url))],
    { stdio: "inherit" },
  );
});
