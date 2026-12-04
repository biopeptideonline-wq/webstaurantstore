import type { Metadata } from "next";
import { Suspense } from "react";
import { CategoryCatalog, CategoryCatalogLoading, StorefrontLayout } from "../../storefront";
import { readStorefrontCatalog } from "@/lib/storefront-data";
import { absoluteSiteUrl } from "@/lib/site-url";
import { categoryHasActiveInventory } from "@/lib/catalog-seo";

type Props = {
  params: Promise<{ categoryId: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { categoryId } = await params;
  const { categories, products } = await readStorefrontCatalog();
  const category = categories.find((item) => item.id === categoryId);
  if (!category) return { title: "Category not found", robots: { index: false, follow: false } };
  const hasInventory = categoryHasActiveInventory(category.id, categories, products);
  const index = category.seoIndexable && hasInventory;
  const canonical = `/categories/${encodeURIComponent(category.id)}`;
  const title = category.seoTitle?.trim() || category.name;
  const description = category.seoDescription?.trim() || category.description || `Shop ${category.name} for commercial foodservice.`;
  return {
    title,
    description,
    alternates: { canonical },
    robots: { index, follow: true },
    openGraph: { title, description, url: absoluteSiteUrl(canonical), type: "website" },
  };
}

export default function CategoryPage({ params }: Props) {
  return (
    <StorefrontLayout>
      <Suspense fallback={<CategoryCatalogLoading />}>
        <CategoryCatalog params={params} />
      </Suspense>
    </StorefrontLayout>
  );
}
