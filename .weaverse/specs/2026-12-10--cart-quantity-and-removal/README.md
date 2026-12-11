# Cart quantity and removal

- Status: Demo implemented and verified on localhost
- Owner: @HoangHuy1305HP
- Created: 2026-12-10
- Last Updated: 2026-12-10

## Original Prompt

[SoundX issue #6](https://github.com/Weaverse/SoundX/issues/6), task 1:
“Implement the approved cart drawer/page, quantity updates, item removal,
discount handling and Shopify checkout handoff. Verify repeated and rapid
cart interactions.”

The user asked to demo the increase, decrease, and remove controls on
`/cart` first, reusing existing SoundX components. The approved visual
implementation will be handed to OMP after the functional steps.

The user then requested the second functional step: apply and remove
discount codes and add a button to continue to Shopify Checkout.

## Summary

Render the live Shopify cart lines from Hydrogen's cart store. Reuse
`QuantityInput` and `Button` with a Hydrogen form per line. Keep the demo
controls in place while the cart is updating and show the empty state when
the last removal settles.

Use Shopify's discount applicability and checkout URL from the same cart.
The cart page reuses `Input` and `Button` for discount editing and checkout.
