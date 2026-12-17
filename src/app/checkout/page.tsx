import type { Metadata } from "next";
import { Suspense } from "react";
import { readStorefrontCatalog } from "@/lib/storefront-data";
import { readPaymentMethods } from "@/lib/payment-methods-db";
import { readCheckoutSettings } from "@/lib/checkout-settings-db";
import { CheckoutPageContent } from "../shopping-pages";
import { StorefrontLayout } from "../storefront";

export const metadata: Metadata = {
  title: "Guest Checkout",
  robots: { index: false, follow: false },
};

export default function CheckoutPage() {
  return (
    <StorefrontLayout>
      <Suspense fallback={<div className="store-content store-loading" aria-label="Loading checkout"><span /><span /><span /></div>}>
        <CheckoutCatalog />
      </Suspense>
    </StorefrontLayout>
  );
}

async function CheckoutCatalog() {
  const [{ products }, paymentMethods, checkoutPricing] = await Promise.all([
    readStorefrontCatalog(),
    readPaymentMethods(),
    readCheckoutSettings(),
  ]);
  return (
    <CheckoutPageContent
      checkoutPricingConfigured={checkoutPricing.configured}
      checkoutSettings={checkoutPricing.settings}
      paymentMethods={paymentMethods.filter((method) => method.active)}
      products={products.filter((product) => product.status === "Active")}
    />
  );
}
