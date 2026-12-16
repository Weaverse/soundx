import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Prerender the page shell; request-dependent content streams via Suspense.
  cacheComponents: true,
  partialPrefetching: true,
  experimental: { globalNotFound: true },

  headers() {
    return [
      {
        source: "/",
        headers: [
          {
            key: "Link",
            value: '</.well-known/ucp>; rel="ucp"',
          },
        ],
      },
    ];
  },

  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "cdn.shopify.com",
        port: "",
        pathname: "/s/files/1/0940/9318/1222/**",
      },
    ],
  },

  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
