import "server-only";

export function siteBaseUrl() {
  let configured = process.env.PUBLIC_SITE_URL?.trim();
  let productionDomain = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  let url = new URL(
    configured ||
      (productionDomain
        ? `https://${productionDomain}`
        : "http://localhost:3000"),
  );

  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error("The storefront URL must use HTTP or HTTPS.");
  }
  return url.origin;
}
