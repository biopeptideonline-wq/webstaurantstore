import type { Metadata } from "next";
import { Suspense } from "react";
import { readStorefrontCatalog } from "@/lib/storefront-data";
import { WishlistPageContent } from "../shopping-pages";
import { StorefrontLayout } from "../storefront";

export const metadata: Metadata = {
  title: "Wish List",
  robots: { index: false, follow: false },
};

export default function WishlistPage() {
  return (
    <StorefrontLayout>
      <Suspense fallback={<div className="store-content store-loading" aria-label="Loading wish list"><span /><span /><span /></div>}>
        <WishlistCatalog />
      </Suspense>
    </StorefrontLayout>
  );
}

async function WishlistCatalog() {
  const { products } = await readStorefrontCatalog();
  return <WishlistPageContent products={products.filter((product) => product.status === "Active")} />;
}
