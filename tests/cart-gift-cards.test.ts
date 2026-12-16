import { execFileSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

test("gift card updates use the cookie cart and block checkout until the cart refreshes", () => {
  execFileSync(
    process.execPath,
    [fileURLToPath(new URL("./fixtures/cart-gift-cards.mjs", import.meta.url))],
    { stdio: "inherit" },
  );
});
