import type { MetadataRoute } from "next";
import { absoluteSiteUrl } from "@/lib/site-url";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api", "/cart", "/checkout", "/search", "/track-order", "/wishlist"],
    },
    sitemap: absoluteSiteUrl("/sitemap.xml"),
  };
}
