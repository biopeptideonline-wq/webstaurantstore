import type { Metadata } from "next";
import { Suspense } from "react";
import { SearchCatalog, StorefrontLayout } from "../storefront";

export const metadata: Metadata = {
  title: "Search Products",
  robots: { index: false, follow: true },
};

export default function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  return (
    <StorefrontLayout>
      <Suspense fallback={<div className="store-content store-loading" aria-label="Loading search results"><span /><span /><span /></div>}>
        <SearchCatalog searchParams={searchParams} />
      </Suspense>
    </StorefrontLayout>
  );
}
