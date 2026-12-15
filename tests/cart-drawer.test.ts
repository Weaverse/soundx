import assert from "node:assert/strict";
import { test } from "node:test";
import {
  confirmedDiscount,
  confirmedNote,
  findDiscountCode,
  freeShippingProgress,
} from "../src/components/cart/cart-drawer-state";

test("shipping progress uses USD cents and defaults to a $200 threshold", () => {
  let usd = (amount: string) => ({ amount, currencyCode: "USD" as const });
  assert.equal(freeShippingProgress({}, usd("171.00"))?.remaining, 2900);
  assert.equal(freeShippingProgress({}, usd("199.99"))?.remaining, 1);
  assert.deepEqual(freeShippingProgress({}, usd("200.00")), {
    remaining: 0,
    percent: 100,
  });
  assert.deepEqual(freeShippingProgress({}, usd("201.00")), {
    remaining: 0,
    percent: 100,
  });
  assert.equal(
    freeShippingProgress({ cartFreeShippingThreshold: 49 }, usd("20.00"))
      ?.remaining,
    2900,
  );
  assert.equal(
    freeShippingProgress({ cartFreeShippingThreshold: 75.25 }, usd("22.09"))
      ?.remaining,
    5316,
  );
});

test("shipping progress hides for invalid amounts, non-USD, and disabled settings", () => {
  let subtotal = { amount: "20.00", currencyCode: "USD" as const };
  for (let threshold of [0, -25, Number.NaN, Number.POSITIVE_INFINITY, 1.001]) {
    assert.equal(
      freeShippingProgress({ cartFreeShippingThreshold: threshold }, subtotal),
      null,
    );
  }
  assert.equal(
    freeShippingProgress({ cartShowFreeShipping: false }, subtotal),
    null,
  );
  assert.equal(freeShippingProgress({}, undefined), null);
  assert.equal(freeShippingProgress({}, { ...subtotal, amount: " " }), null);
  assert.equal(
    freeShippingProgress({}, { ...subtotal, currencyCode: "CAD" }),
    null,
  );
});

test("a discount requires settled confirmation for the matching applicable code", () => {
  let codes = [
    { code: "WELCOME", applicable: true },
    { code: "FIRST", applicable: false },
  ];
  assert.equal(findDiscountCode(codes, "welcome"), codes[0]);
  assert.equal(confirmedDiscount(codes, "welcome", true, false), false);
  assert.equal(confirmedDiscount(codes, "welcome", false, true), false);
  assert.equal(confirmedDiscount(codes, "first", false, false), false);
  assert.equal(confirmedDiscount(codes, "other", false, false), false);
  assert.equal(confirmedDiscount(codes, "welcome", false, false), true);
});

test("note confirmation accepts normalized line endings and rejects stale or failed results", () => {
  assert.equal(confirmedNote("First\r\nSecond", "First\nSecond", false), true);
  assert.equal(confirmedNote("First", "Second", false), false);
  assert.equal(confirmedNote("Second", "Second", true), false);
  assert.equal(confirmedNote(undefined, "", false), false);
  assert.equal(confirmedNote(null, "", false), true);
});
