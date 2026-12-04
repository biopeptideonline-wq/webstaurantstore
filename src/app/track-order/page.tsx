import type { Metadata } from "next";
import { Suspense } from "react";
import { TrackOrderPageContent } from "../shopping-pages";
import { StorefrontLayout } from "../storefront";

export const metadata: Metadata = {
  title: "Track Your Order",
  robots: { index: false, follow: false },
};

export default function TrackOrderPage() {
  return (
    <StorefrontLayout>
      <Suspense fallback={<div className="store-content store-loading" aria-label="Loading order tracking"><span /><span /></div>}>
        <TrackOrderPageContent />
      </Suspense>
    </StorefrontLayout>
  );
}
