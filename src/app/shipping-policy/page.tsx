import type { Metadata } from "next";
import { Suspense } from "react";
import { readStorePolicy } from "@/lib/policy-content-db";
import { PolicyDocument } from "../policy-page";
import { StorefrontLayout } from "../storefront";

export async function generateMetadata(): Promise<Metadata> {
  const policy = await readStorePolicy("shipping-policy");
  return { title: policy.title, description: policy.content.slice(0, 155) };
}

export default function ShippingPolicyPage() {
  return (
    <StorefrontLayout>
      <Suspense fallback={<PolicyLoading />}><PolicyDocument id="shipping-policy" /></Suspense>
    </StorefrontLayout>
  );
}

function PolicyLoading() {
  return <div className="store-content store-loading" aria-label="Loading shipping policy"><span /><span /></div>;
}
