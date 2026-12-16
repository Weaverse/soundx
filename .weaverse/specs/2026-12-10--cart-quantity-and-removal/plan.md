# Implementation plan

1. Keep the request-time cart read in the route and provide it to the
   Hydrogen cart store.
2. Render the line list from the store. Submit line-specific set, increase,
   decrease, and remove intents through `useCartForm`.
3. Allow the shared stepper buttons to submit form actions. Keep the
   existing local quantity behavior for callers without form actions.
4. Verify rapid clicks, Enter submission, line isolation, and persistence
   on reload. Run the repository checks.
5. Apply and remove codes with Hydrogen's cart forms. Show Shopify's
   applicability result and place discount errors by the affected controls.
6. Link to the cart's HTTPS Shopify Checkout URL and wait for pending cart
   mutations before enabling the link.

## Deferred work

The cart drawer and approved cart styling remain for OMP. Live verification
of an applicable discount requires an active code from the store. The live
checkout is protected by the storefront password.

## Files touched

- `src/app/cart/page.tsx` and `src/app/cart/cart-lines.tsx`
- `src/components/ui/quantity-input.tsx`
- `src/lib/i18n/static-content.ts`
- `src/lib/storefront/shopify/cart.ts` and `src/proxy.ts` were formatted
  as part of the existing cart work.
- `src/app/cart/cart-discounts.tsx` and `src/app/cart/cart-checkout.tsx`
- `tests/fixtures/main-product-cart.mjs` and `tests/main-product.test.ts`
