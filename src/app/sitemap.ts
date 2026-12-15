import type { MetadataRoute } from "next";
import { readStorefrontCatalog } from "@/lib/storefront-data";
import { absoluteSiteUrl } from "@/lib/site-url";
import { categoryHasActiveInventory } from "@/lib/catalog-seo";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { categories, products } = await readStorefrontCatalog();
  return [
    { url: absoluteSiteUrl("/"), changeFrequency: "weekly", priority: 1 },
    ...["/about", "/terms-of-use", "/privacy-policy", "/returns-policy", "/payment-methods", "/refund-credit", "/shipping-policy"].map((path) => ({
      url: absoluteSiteUrl(path),
      changeFrequency: "yearly" as const,
      priority: 0.3,
    })),
    ...categories
      .filter((category) => category.seoIndexable && categoryHasActiveInventory(category.id, categories, products))
      .map((category) => ({
        url: absoluteSiteUrl(`/categories/${encodeURIComponent(category.id)}`),
        lastModified: new Date(category.updatedAt),
        changeFrequency: "weekly" as const,
        priority: 0.7,
      })),
    ...products
      .filter((product) => product.status === "Active" && product.seoIndexable)
      .map((product) => ({
        url: absoluteSiteUrl(`/products/${encodeURIComponent(product.id)}`),
        lastModified: new Date(product.updatedAt),
        changeFrequency: "weekly" as const,
        priority: 0.6,
      })),
  ];
}
