# SoundX

A Shopify storefront for electronics, built with Next.js App Router, Shopify
Hydrogen, and Weaverse Studio. [Project handoff](docs/handoff.md)

## Requirements

- **Node.js 24.x** (CI uses **24.14.1**).
- **Bun 1.3.14**, pinned in [`package.json`](package.json) and used by [CI](.github/workflows/ci.yml).
- Access to the intended Shopify headless storefront and its corresponding
  Weaverse project. The repo does not include demo credentials or a fallback catalog.

The current lockfile resolves Next.js **16.4.6**, React and React DOM **19.3.0**,
Shopify Hydrogen **2026.10.4**, `@weaverse/hydrogen` **6.8.0**, TypeScript
**5.9.3**, Biome **2.6.3**, and Tailwind CSS and its Turbopack adapter **4.3.4**.
Use the committed [`bun.lock`](bun.lock) for reproducible installs.

## Quick start

1. Clone the repository and install dependencies:

   ```bash
   git clone https://github.com/Weaverse/soundx.git soundx
   cd soundx
   bun install --frozen-lockfile
   if [ ! -e .env.local ] && [ ! -L .env.local ]; then
     cp .env.example .env.local
   fi
   ```

   If `.env.local` already exists, keep it and add only missing keys.

2. In `.env.local`, set `WEAVERSE_PROJECT_ID` for the intended Studio project,
   `PUBLIC_STORE_DOMAIN` to the matching Shopify `myshopify.com` hostname, and
   `PRIVATE_STOREFRONT_API_TOKEN` to the private token from that storefront's
   Storefront API settings. Set `PUBLIC_STOREFRONT_API_TOKEN` to the separate
   public token so Studio can look up Shopify resources. See the
   [environment reference](docs/handoff.md#environment-variables) for sources,
   optional features, and deployment scopes. Never commit `.env.local` or put
   a private token in a public setting.

3. Start Next.js:

   ```bash
   bun run dev
   ```

   Open the **Local** URL printed by Next.js. The default port is 3000, but
   use the printed port if 3000 is busy. Open `/api/shopify-check` on that
   origin. HTTP `200` with `ok: true` confirms a server-side Shopify read;
   `product: null` means no sample product was returned. If you expect a
   catalog, check the storefront's publication and product availability. A
   `502` points to Shopify configuration or connectivity. This route returns
   `404` outside development.

4. In the matching Weaverse project, add or select the printed origin under
   **Preview URLs** and open Studio against it. Keep the dev server running.
   Select a section in the Outline and make a temporary edit to confirm the
   canvas is connected. Saving a draft does not publish it.

See the [handoff guide](docs/handoff.md) for Shopify and Studio setup, menu
ownership, section and template editing, integration status, and Vercel rollout.
