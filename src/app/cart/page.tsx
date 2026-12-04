import type { Metadata } from "next";
import { Suspense } from "react";
import { readStorefrontCatalog } from "@/lib/storefront-data";
import { CartPageContent } from "../shopping-pages";
import { StorefrontLayout } from "../storefront";

export const metadata: Metadata = {
  title: "Your Cart",
  robots: { index: false, follow: false },
};

export default function CartPage() {
  return (
    <StorefrontLayout>
      <Suspense fallback={<div className="store-content store-loading" aria-label="Loading cart"><span /><span /><span /></div>}>
        <CartCatalog />
      </Suspense>
    </StorefrontLayout>
  );
}

async function CartCatalog() {
  const { products } = await readStorefrontCatalog();
  return (
    <CartPageContent
      products={products.filter((product) => product.status === "Active")}
    />
  );
}
