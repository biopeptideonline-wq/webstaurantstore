import type { Metadata } from "next";
import { Suspense } from "react";
import { PolicyDocument } from "../policy-page";
import { StorefrontLayout } from "../storefront";
import { readStorePolicy } from "@/lib/policy-content-db";

export async function generateMetadata(): Promise<Metadata> {
  const policy = await readStorePolicy("terms-of-use");
  return { title: policy.title, description: policy.content.slice(0, 155) };
}

export default function TermsOfUsePage() {
  return (
    <StorefrontLayout>
      <Suspense fallback={<PolicyLoading />}><PolicyDocument id="terms-of-use" /></Suspense>
    </StorefrontLayout>
  );
}

function PolicyLoading() {
  return <div className="store-content store-loading" aria-label="Loading terms of use"><span /><span /></div>;
}
