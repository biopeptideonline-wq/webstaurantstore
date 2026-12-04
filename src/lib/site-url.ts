const configuredSiteUrl =
  process.env.NEXT_PUBLIC_SITE_URL || "https://webstaurantstore.shop";

export const siteUrl = new URL(configuredSiteUrl);

export function absoluteSiteUrl(path: string) {
  return new URL(path, siteUrl).toString();
}

export function jsonLdString(value: unknown) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
