import Link from "next/link";
import { readStorePolicy, type PolicyId } from "@/lib/policy-content-db";

export async function PolicyDocument({ id }: { id: PolicyId }) {
  const policy = await readStorePolicy(id);
  return (
    <div className="store-content store-policy-page">
      <nav className="store-breadcrumbs" aria-label="Breadcrumb">
        <Link href="/">WebstaurantStore</Link>
        <span className="store-breadcrumb-item">
          <span aria-hidden="true">/</span>
          <span aria-current="page">{policy.title}</span>
        </span>
      </nav>
      <article className="store-policy-card">
        <span className="store-eyebrow">CUSTOMER INFORMATION</span>
        <h1>{policy.title}</h1>
        {policy.updatedAt && <p className="store-policy-updated">Last updated: {policy.updatedAt}</p>}
        <div className="store-policy-body">{policy.content}</div>
      </article>
    </div>
  );
}
