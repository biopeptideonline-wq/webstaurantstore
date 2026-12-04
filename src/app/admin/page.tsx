import type { Metadata } from "next";
import CatalogAdmin from "../catalog-admin";

export const metadata: Metadata = {
  title: "Catalog Admin",
  description: "Manage restaurant equipment products, prices, and categories.",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <CatalogAdmin />;
}
