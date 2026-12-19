# Implementation plan

- Resolve the market against Shopify localization before querying the catalog, its
  facets, product count, Search and predictive Search. Scope filtering caches and
  pagination to the requested context.
- Retain market parameters in storefront links, filters and GET search forms. Keep
  destination parameters, attribution and fragments. Use the local product route
  for predictive product links.
- Set buyer country at cart creation and update it through Shopify on Apply. Keep
  cart reads read-only and bypass the country update in Studio. Reuse the shared
  Checkout control to wait for cart and market updates. If the cart belongs to
  another market, prompt the buyer to apply their country or region before checkout.
- Compare with Forward at `65900ed`. Forward wraps the framework Link and uses
  Shopify's cart buyer identity mutation. SoundX retains its query-based selection
  and changes existing carts when the buyer applies a market.
