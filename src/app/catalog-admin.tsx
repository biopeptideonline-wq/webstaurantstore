"use client";

import {
  ArrowDownUp,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  CircleHelp,
  CreditCard,
  FolderTree,
  FileText,
  LayoutDashboard,
  LogOut,
  Package,
  PanelsTopLeft,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Tags,
  Trash2,
  X,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { FormEvent, ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { AdminImageUpload } from "./admin-image-upload";
import { StorefrontContentAdmin } from "./storefront-content-admin";
import { PolicyContentAdmin } from "./policy-content-admin";
import { OrdersAdmin } from "./orders-admin";
import { PaymentMethodsAdmin } from "./payment-methods-admin";
import { CheckoutPricingAdmin } from "./checkout-pricing-admin";

type Category = {
  id: string;
  name: string;
  description: string;
  imageUrl: string | null;
  parentId: string | null;
  createdAt: string;
  updatedAt: string;
  seoTitle: string | null;
  seoDescription: string | null;
  seoIndexable: boolean;
};

type Product = {
  id: string;
  name: string;
  sku: string;
  description: string;
  features: string;
  specifications: { name: string; value: string }[];
  price: number;
  imageUrl: string | null;
  status: "Active" | "Draft";
  categoryId: string;
  categoryName: string;
  createdAt: string;
  updatedAt: string;
  keywords: string;
  seoTitle: string | null;
  seoDescription: string | null;
  seoIndexable: boolean;
};

type Catalog = {
  categories: Category[];
  products: Product[];
};

type Section = "Dashboard" | "Products" | "Categories" | "Orders" | "Payments" | "Storefront" | "Policies";
type StorefrontPanel = "hero" | "promotions" | "categories" | "products";
type ModalState =
  | { type: "product"; product?: Product }
  | { type: "category"; category?: Category }
  | null;

type ApiResponse = {
  error?: string;
  catalog?: Catalog;
  authenticated?: boolean;
  configured?: boolean;
};

const navigation: { name: Section; icon: typeof LayoutDashboard }[] = [
  { name: "Dashboard", icon: LayoutDashboard },
  { name: "Products", icon: Package },
  { name: "Categories", icon: Tags },
  { name: "Orders", icon: ClipboardList },
  { name: "Payments", icon: CreditCard },
  { name: "Storefront", icon: PanelsTopLeft },
  { name: "Policies", icon: FileText },
];
const storefrontNavigation: { id: StorefrontPanel; label: string }[] = [
  { id: "hero", label: "Page hero" },
  { id: "promotions", label: "Promotions" },
  { id: "categories", label: "Category sections" },
  { id: "products", label: "Product sections" },
];
const EMPTY_CATEGORIES: Category[] = [];
const EMPTY_PRODUCTS: Product[] = [];

function formatPrice(price: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(price);
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}

function AdminBrandMark() {
  return (
    <span aria-hidden="true" className="brand-mark">
      <Image
        alt=""
        className="site-logo-image"
        height={1048}
        sizes="128px"
        src="/image/logo/webstaurantstore.shop_logo.jpg"
        width={1024}
      />
    </span>
  );
}

async function readResponse(response: Response): Promise<ApiResponse> {
  const body: unknown = await response.json().catch(() => null);
  if (!body || typeof body !== "object") {
    throw new Error("The server returned an invalid response.");
  }
  return body as ApiResponse;
}

function flattenCategories(categories: Category[]) {
  const flattened: { category: Category; depth: number }[] = [];

  function addChildren(parentId: string | null, depth: number) {
    categories
      .filter((category) => category.parentId === parentId)
      .sort((left, right) => left.name.localeCompare(right.name))
      .forEach((category) => {
        flattened.push({ category, depth });
        addChildren(category.id, depth + 1);
      });
  }

  addChildren(null, 0);
  return flattened;
}

export default function CatalogAdmin() {
  const [section, setSection] = useState<Section>("Dashboard");
  const [storefrontPanel, setStorefrontPanel] = useState<StorefrontPanel>("hero");
  const [authReady, setAuthReady] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [authConfigured, setAuthConfigured] = useState(false);
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All products");
  const [modal, setModal] = useState<ModalState>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/catalog", { cache: "no-store" });
      const body = await readResponse(response);
      if (!response.ok || !body.catalog) {
        throw new Error(body.error ?? "Could not load catalog data.");
      }
      setCatalog(body.catalog);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Could not load catalog data.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function checkSession() {
      try {
        const response = await fetch("/api/admin/session", {
          cache: "no-store",
        });
        const body = await readResponse(response);
        if (!active) return;
        setAuthConfigured(Boolean(body.configured));
        setAuthenticated(Boolean(body.authenticated));
        if (body.authenticated) await loadCatalog();
      } catch (sessionError) {
        if (!active) return;
        setError(
          sessionError instanceof Error
            ? sessionError.message
            : "Could not check the admin session.",
        );
      } finally {
        if (active) setAuthReady(true);
      }
    }

    void checkSession();
    return () => {
      active = false;
    };
  }, [loadCatalog]);

  const products = catalog?.products ?? EMPTY_PRODUCTS;
  const categories = catalog?.categories ?? EMPTY_CATEGORIES;
  const connectionNeedsSetup = !catalog && !loading;
  const categoryTree = useMemo(
    () => flattenCategories(categories),
    [categories],
  );
  const productCategories = useMemo(() => {
    const parentIds = new Set(
      categories.flatMap((category) =>
        category.parentId ? [category.parentId] : [],
      ),
    );
    return categories.filter((category) => !parentIds.has(category.id));
  }, [categories]);

  const visibleProducts = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return products.filter((product) => {
      const matchesQuery =
        !normalizedQuery ||
        [product.name, product.sku, product.categoryName]
          .join(" ")
          .toLowerCase()
          .includes(normalizedQuery);
      const matchesStatus =
        statusFilter === "All products" || product.status === statusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [products, query, statusFilter]);

  const visibleCategories = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return categoryTree.filter(({ category }) =>
      [category.name, category.description]
        .join(" ")
        .toLowerCase()
        .includes(normalizedQuery),
    );
  }, [categoryTree, query]);

  async function submitLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    const formData = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/admin/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: formData.get("password") }),
      });
      const body = await readResponse(response);
      if (!response.ok || !body.authenticated) {
        throw new Error(body.error ?? "Unable to sign in.");
      }
      setAuthenticated(true);
      await loadCatalog();
    } catch (loginError) {
      setError(
        loginError instanceof Error ? loginError.message : "Unable to sign in.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function signOut() {
    setError("");
    try {
      const response = await fetch("/api/admin/session", { method: "DELETE" });
      const body = await readResponse(response);
      if (!response.ok) {
        throw new Error(body.error ?? "Unable to sign out.");
      }
      setAuthenticated(false);
      setCatalog(null);
      setNotice("");
    } catch (signOutError) {
      setError(
        signOutError instanceof Error
          ? signOutError.message
          : "Unable to sign out.",
      );
    }
  }

  async function saveRecord(
    method: "POST" | "PUT" | "DELETE",
    payload: Record<string, unknown>,
    successMessage: string,
  ) {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/catalog", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await readResponse(response);
      if (!response.ok || !body.catalog) {
        if (response.status === 401) setAuthenticated(false);
        throw new Error(body.error ?? "Unable to save catalog changes.");
      }
      setCatalog(body.catalog);
      setModal(null);
      setNotice(successMessage);
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Unable to save catalog changes.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function submitProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (modal?.type !== "product") return;
    const formData = new FormData(event.currentTarget);
    const product = {
      id: modal.product?.id,
      name: String(formData.get("name") ?? "").trim(),
      sku: String(formData.get("sku") ?? "").trim(),
      description: String(formData.get("description") ?? "").trim(),
      features: String(formData.get("features") ?? "").trim(),
      specifications: formData.get("includeSpecifications") === "on"
        ? String(formData.get("specifications") ?? "")
        .split(/\r?\n/)
        .map((line) => {
          const separator = line.indexOf(":");
          return separator < 0
            ? { name: line.trim(), value: "" }
            : { name: line.slice(0, separator).trim(), value: line.slice(separator + 1).trim() };
        })
        .filter((spec) => spec.name || spec.value)
        : [],
      price: Number(formData.get("price")),
      imageUrl: String(formData.get("imageUrl") ?? ""),
      categoryId: String(formData.get("categoryId") ?? ""),
      status: String(formData.get("status") ?? "Draft"),
      keywords: String(formData.get("keywords") ?? "").trim(),
      seoTitle: String(formData.get("seoTitle") ?? "").trim(),
      seoDescription: String(formData.get("seoDescription") ?? "").trim(),
      seoIndexable: formData.get("seoIndexable") === "true",
    };
    await saveRecord(
      modal.product ? "PUT" : "POST",
      { entity: "product", ...product },
      modal.product ? "Product updated." : "Product added to your catalog.",
    );
  }

  async function submitCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (modal?.type !== "category") return;
    const formData = new FormData(event.currentTarget);
    const category = {
      id: modal.category?.id,
      name: String(formData.get("name") ?? "").trim(),
      description: String(formData.get("description") ?? "").trim(),
      imageUrl: String(formData.get("imageUrl") ?? "").trim(),
      parentId: String(formData.get("parentId") ?? "") || null,
      seoTitle: String(formData.get("seoTitle") ?? "").trim(),
      seoDescription: String(formData.get("seoDescription") ?? "").trim(),
      seoIndexable: formData.get("seoIndexable") === "true",
    };
    await saveRecord(
      modal.category ? "PUT" : "POST",
      { entity: "category", ...category },
      modal.category ? "Category updated." : "Category created.",
    );
  }

  function requestDeleteProduct(product: Product) {
    if (
      window.confirm(
        `Delete "${product.name}" from the catalog? This cannot be undone.`,
      )
    ) {
      void saveRecord(
        "DELETE",
        { entity: "product", id: product.id },
        "Product deleted.",
      );
    }
  }

  function requestDeleteCategory(category: Category) {
    const hasChildren = categories.some(
      (child) => child.parentId === category.id,
    );
    const hasProducts = products.some(
      (product) => product.categoryId === category.id,
    );
    if (hasChildren || hasProducts) return;
    if (
      window.confirm(
        `Delete "${category.name}"? This category is empty and cannot be restored.`,
      )
    ) {
      void saveRecord(
        "DELETE",
        { entity: "category", id: category.id },
        "Category deleted.",
      );
    }
  }

  if (!authReady) {
    return (
      <main className="auth-screen">
        <div className="auth-loading" role="status">
          <span className="loading-dot" />
          Checking admin access…
        </div>
      </main>
    );
  }

  if (!authenticated) {
    return (
      <main className="auth-screen">
        <section className="auth-card">
          <div className="auth-brand">
            <AdminBrandMark />
            <span>
              <strong>webstaurantstore.shop</strong>
              <small>CATALOG ADMIN</small>
            </span>
          </div>
          <div className="auth-card-body">
            <span className="auth-icon"><ShieldCheck size={23} /></span>
            <h1>Welcome back</h1>
            <p>Sign in to manage your restaurant supply catalog.</p>
            {error && <div className="notice notice-error">{error}</div>}
            {!authConfigured ? (
              <div className="setup-notice">
                <strong>Admin sign-in needs setup</strong>
                <p>
                  Add <code>ADMIN_PASSWORD</code> and a 32-character{" "}
                  <code>ADMIN_SESSION_SECRET</code> to your local{" "}
                  <code>.env</code>, then restart the dev server.
                </p>
              </div>
            ) : (
              <form className="stacked-form" onSubmit={submitLogin}>
                <label htmlFor="admin-password">Admin password</label>
                <input
                  autoComplete="current-password"
                  id="admin-password"
                  name="password"
                  placeholder="Enter your admin password"
                  required
                  type="password"
                />
                <button className="button button-primary auth-submit" disabled={saving} type="submit">
                  {saving ? "Signing in…" : "Sign in"}
                  <ArrowRight size={16} />
                </button>
              </form>
            )}
          </div>
          <div className="auth-footnote">
            <ShieldCheck size={14} /> Your catalog is stored in Neon PostgreSQL
          </div>
        </section>
      </main>
    );
  }

  const pageTitle =
    section === "Dashboard"
      ? "Dashboard"
      : section === "Products"
        ? "Products"
        : section === "Categories"
          ? "Categories"
          : section === "Orders"
            ? "Orders"
          : section === "Storefront"
            ? storefrontNavigation.find((item) => item.id === storefrontPanel)?.label ?? "Storefront"
            : section === "Policies"
              ? "Policies"
              : section === "Payments"
                ? "Payment methods"
            : "Storefront";

  return (
    <div className="admin-shell">
      <aside className="sidebar">
        <Link aria-label="webstaurantstore.shop catalog admin home" className="brand" href="/admin">
          <AdminBrandMark />
          <span>
            <strong>webstaurantstore.shop</strong>
            <small>CATALOG ADMIN</small>
          </span>
        </Link>
        <div className="sidebar-label">WORKSPACE</div>
        <nav aria-label="Main navigation" className="side-nav">
          {navigation.map(({ name, icon: Icon }) => name === "Storefront" ? (
            <div className="side-nav-group" key={name}>
              <button
                aria-expanded={section === "Storefront"}
                className={`side-link ${section === name ? "is-active" : ""}`}
                onClick={() => {
                  setSection(name);
                  setStorefrontPanel("hero");
                  setQuery("");
                  setNotice("");
                  setError("");
                }}
                type="button"
              >
                <Icon size={18} strokeWidth={1.9} />
                <span>{name}</span>
                {section === name ? <ChevronDown className="side-expand-icon" size={15} /> : <ChevronRight className="side-expand-icon" size={15} />}
              </button>
              {section === "Storefront" && (
                <div className="side-subnav" aria-label="Storefront pages">
                  {storefrontNavigation.map((item) => (
                    <button
                      aria-current={storefrontPanel === item.id ? "page" : undefined}
                      className={`side-sub-link ${storefrontPanel === item.id ? "is-active" : ""}`}
                      key={item.id}
                      onClick={() => setStorefrontPanel(item.id)}
                      type="button"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <button
              aria-current={section === name ? "page" : undefined}
              className={`side-link ${section === name ? "is-active" : ""}`}
              key={name}
              onClick={() => {
                setSection(name);
                setQuery("");
                setNotice("");
                setError("");
              }}
              type="button"
            >
              <Icon size={18} strokeWidth={1.9} />
              <span>{name}</span>
              {name === "Products" && (
                <span className="side-count">{products.length}</span>
              )}
            </button>
          ))}
        </nav>
        <div className="sidebar-spacer" />
        <div className="sidebar-help">
          <span className="help-icon"><CircleHelp size={17} /></span>
          <div>
            <strong>Need a hand?</strong>
            <span>Catalog help</span>
          </div>
          <ChevronRight size={15} />
        </div>
        <div className="sidebar-user">
          <div className="avatar">A</div>
          <div className="user-copy">
            <strong>Store admin</strong>
            <span>Administrator</span>
          </div>
          <button
            aria-label="Sign out"
            className="icon-button sidebar-logout"
            onClick={() => void signOut()}
            title="Sign out"
            type="button"
          >
            <LogOut size={17} />
          </button>
        </div>
      </aside>

      <div className="main-panel">
        <header className="topbar">
          <div className="mobile-brand">
            <AdminBrandMark />
            <strong>webstaurantstore.shop</strong>
          </div>
          <div className="breadcrumbs">
            <span>Store management</span>
            <ChevronRight size={14} />
            <strong>{pageTitle}</strong>
          </div>
          <div className="topbar-actions">
            <span
              className={`connection-pill ${connectionNeedsSetup ? "is-warning" : ""}`}
            >
              <span
                className={`connection-dot ${connectionNeedsSetup ? "disconnected" : ""}`}
              />
              {catalog
                ? "Neon connected"
                : loading
                  ? "Connecting to Neon"
                  : "Neon not connected"}
            </span>
            <button
              aria-label="Sign out"
              className="icon-button topbar-logout"
              onClick={() => void signOut()}
              title="Sign out"
              type="button"
            >
              <LogOut size={18} />
            </button>
          </div>
        </header>

        <main className="content">
          <div className="page-heading">
            <div>
              <div className="eyebrow">{section === "Storefront" ? "SITE CONTENT" : section === "Policies" ? "CUSTOMER INFORMATION" : section === "Payments" ? "CHECKOUT SETTINGS" : "YOUR STORE, AT A GLANCE"}</div>
              <h1>{pageTitle}</h1>
              <p>
                {section === "Dashboard" &&
                  "Manage products and organize your equipment categories."}
                {section === "Products" &&
                  "Add products, set prices, and keep descriptions up to date."}
                {section === "Categories" &&
                  "Build a clear hierarchy customers can browse with confidence."}
                {section === "Storefront" && `Manage ${storefrontNavigation.find((item) => item.id === storefrontPanel)?.label.toLowerCase() ?? "storefront content"} for any page.`}
                {section === "Policies" && "Edit the policy pages customers can read on your storefront."}
                {section === "Orders" && "Review guest order requests, update order status, and add carrier tracking details."}
                {section === "Payments" && "Set shipping prices, tax rules, and the payment methods customers can use at checkout."}
              </p>
            </div>
            <div className="heading-actions">
              {section === "Storefront" || section === "Policies" || section === "Orders" || section === "Payments" ? null : section === "Categories" ? (
                <button
                  className="button button-primary"
                  onClick={() => setModal({ type: "category" })}
                  type="button"
                >
                  <Plus size={17} /> Add category
                </button>
              ) : (
                <button
                  className="button button-primary"
                  onClick={() => setModal({ type: "product" })}
                  type="button"
                >
                  <Plus size={17} /> Add product
                </button>
              )}
            </div>
          </div>

          {error && (
            <div className="notice notice-error" role="alert">
              <span>{error}</span>
              {error.includes("DATABASE_URL") ||
              error.includes("does not exist") ? (
                <span className="notice-detail">
                  See the Neon setup steps in the project README.
                </span>
              ) : null}
            </div>
          )}
          {notice && (
            <div className="notice notice-success" role="status">
              <Check size={16} /> {notice}
            </div>
          )}

          {loading && !catalog ? (
            <div className="empty-panel" role="status">
              <span className="loading-dot" />
              Connecting to your catalog…
            </div>
          ) : section === "Dashboard" ? (
            <DashboardView
              categories={categories}
              loading={loading}
              onAddCategory={() => setModal({ type: "category" })}
              onAddProduct={() => setModal({ type: "product" })}
              onEditProduct={(product) => setModal({ type: "product", product })}
              products={products}
              setSection={setSection}
            />
          ) : section === "Products" ? (
            <ProductsView
              onAdd={() => setModal({ type: "product" })}
              onDelete={requestDeleteProduct}
              onEdit={(product) => setModal({ type: "product", product })}
              onSearch={setQuery}
              onStatusChange={setStatusFilter}
              products={visibleProducts}
              query={query}
              statusFilter={statusFilter}
            />
          ) : section === "Categories" ? (
            <CategoriesView
              categories={categories}
              onAdd={() => setModal({ type: "category" })}
              onDelete={requestDeleteCategory}
              onEdit={(category) => setModal({ type: "category", category })}
              onSearch={setQuery}
              products={products}
              query={query}
              visibleCategories={visibleCategories}
            />
          ) : section === "Policies" ? (
            <PolicyContentAdmin />
          ) : section === "Orders" ? (
            <OrdersAdmin />
          ) : section === "Payments" ? (
            <div className="payments-admin-stack">
              <CheckoutPricingAdmin />
              <PaymentMethodsAdmin />
            </div>
          ) : (
            <StorefrontContentAdmin categories={categories} panel={storefrontPanel} products={products} />
          )}

          <footer className="content-footer">
            <span>
              <ShieldCheck size={14} />
              {catalog
                ? "Catalog data is saved in Neon."
                : "Catalog changes save to Neon after setup."}
            </span>
            <span>{section === "Storefront" ? "Uploaded images are saved in the site’s public/uploads folder."             : section === "Policies" ? "Saved policy text is published on its corresponding storefront page." : section === "Payments" ? "Shipping, tax, and payment settings affect new orders; existing orders keep their saved breakdown." : "Manage product photos from each product record."}</span>
          </footer>
        </main>
      </div>

      {modal?.type === "product" && (
        <ProductModal
          categories={productCategories}
          onClose={() => setModal(null)}
          onSubmit={submitProduct}
          product={modal.product}
          saving={saving}
        />
      )}
      {modal?.type === "category" && (
        <CategoryModal
          categories={categories}
          onClose={() => setModal(null)}
          onSubmit={submitCategory}
          category={modal.category}
          saving={saving}
        />
      )}
    </div>
  );
}

function DashboardView({
  products,
  categories,
  loading,
  onAddProduct,
  onAddCategory,
  onEditProduct,
  setSection,
}: {
  products: Product[];
  categories: Category[];
  loading: boolean;
  onAddProduct: () => void;
  onAddCategory: () => void;
  onEditProduct: (product: Product) => void;
  setSection: (section: Section) => void;
}) {
  const activeCount = products.filter(
    (product) => product.status === "Active",
  ).length;
  const draftCount = products.length - activeCount;

  return (
    <>
      <section aria-label="Catalog summary" className="stats-grid">
        <StatCard
          accent="green"
          icon={<Package size={18} />}
          label="Total products"
          value={products.length}
          detail="In your catalog"
        />
        <StatCard
          accent="blue"
          icon={<FolderTree size={18} />}
          label="Categories"
          value={categories.length}
          detail="Across your store"
        />
        <StatCard
          accent="green"
          icon={<Check size={18} />}
          label="Active products"
          value={activeCount}
          detail="Available to publish"
        />
        <StatCard
          accent="purple"
          icon={<Pencil size={18} />}
          label="Drafts"
          value={draftCount}
          detail="Still being prepared"
        />
      </section>

      <section className="dashboard-grid">
        <div className="panel recent-panel">
          <div className="panel-heading">
            <div>
              <h2>Products in your catalog</h2>
              <p>A quick look at the latest items you manage.</p>
            </div>
            <button
              className="text-button"
              onClick={() => setSection("Products")}
              type="button"
            >
              All products <ArrowRight size={15} />
            </button>
          </div>
          {products.length === 0 && !loading ? (
            <div className="inline-empty">
              <Package size={22} />
              <strong>Your catalog is ready for its first product</strong>
              <span>Add a product with a price and category to get started.</span>
              <button
                className="button button-secondary"
                onClick={onAddProduct}
                type="button"
              >
                <Plus size={16} /> Add first product
              </button>
            </div>
          ) : (
            <div className="table-scroll">
              <table className="data-table compact-table">
                <thead>
                  <tr>
                    <th>PRODUCT</th>
                    <th>CATEGORY</th>
                    <th>PRICE</th>
                    <th>STATUS</th>
                    <th aria-label="Actions" />
                  </tr>
                </thead>
                <tbody>
                  {products.slice(0, 5).map((product, index) => (
                    <ProductRow
                      index={index}
                      key={product.id}
                      onEdit={() => onEditProduct(product)}
                      product={product}
                      showDelete={false}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <aside className="panel quick-panel">
          <div className="panel-heading">
            <div>
              <h2>Quick actions</h2>
              <p>Keep your catalog moving.</p>
            </div>
          </div>
          <button className="quick-action" onClick={onAddProduct} type="button">
            <span className="quick-action-icon green-soft"><Plus size={18} /></span>
            <span><strong>Add a product</strong><small>Set a price and description</small></span>
            <ChevronRight size={16} />
          </button>
          <button className="quick-action" onClick={onAddCategory} type="button">
            <span className="quick-action-icon blue-soft"><FolderTree size={18} /></span>
            <span><strong>Create a category</strong><small>Organize your equipment</small></span>
            <ChevronRight size={16} />
          </button>
          <div className="catalog-tip">
            <span className="tip-mark">i</span>
            <p>
              Categories support parent and child relationships, so shoppers
              can follow the same structure as your store.
            </p>
          </div>
        </aside>
      </section>
    </>
  );
}

function StatCard({
  icon,
  label,
  value,
  detail,
  accent,
}: {
  icon: ReactNode;
  label: string;
  value: number;
  detail: string;
  accent: string;
}) {
  return (
    <article className="stat-card">
      <div className={`stat-icon ${accent}`}>{icon}</div>
      <div className="stat-copy">
        <span>{label}</span>
        <strong>{value}</strong>
        <small>{detail}</small>
      </div>
      <ArrowDownUp className="stat-decoration" size={16} />
    </article>
  );
}

function ProductsView({
  products,
  query,
  statusFilter,
  onSearch,
  onStatusChange,
  onAdd,
  onEdit,
  onDelete,
}: {
  products: Product[];
  query: string;
  statusFilter: string;
  onSearch: (value: string) => void;
  onStatusChange: (value: string) => void;
  onAdd: () => void;
  onEdit: (product: Product) => void;
  onDelete: (product: Product) => void;
}) {
  return (
    <section className="panel listing-panel">
      <div className="listing-toolbar">
        <div className="segmented-control" aria-label="Filter products by status">
          {["All products", "Active", "Draft"].map((filter) => (
            <button
              aria-pressed={statusFilter === filter}
              className={statusFilter === filter ? "selected" : ""}
              key={filter}
              onClick={() => onStatusChange(filter)}
              type="button"
            >
              {filter}
            </button>
          ))}
        </div>
        <div className="toolbar-actions">
          <label className="search-field">
            <Search size={16} />
            <input
              aria-label="Search products"
              onChange={(event) => onSearch(event.target.value)}
              placeholder="Search products..."
              value={query}
            />
          </label>
          <button
            className="button button-secondary add-small"
            onClick={onAdd}
            type="button"
          >
            <Plus size={16} /> Add product
          </button>
        </div>
      </div>
      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              <th className="check-column"><span className="fake-checkbox" /></th>
              <th>PRODUCT</th>
              <th>CATEGORY</th>
              <th>PRICE</th>
              <th>STATUS</th>
              <th>ADDED</th>
              <th aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {products.map((product, index) => (
              <ProductRow
                index={index}
                key={product.id}
                onDelete={() => onDelete(product)}
                onEdit={() => onEdit(product)}
                product={product}
              />
            ))}
          </tbody>
        </table>
        {products.length === 0 && (
          <div className="inline-empty table-empty">
            <Package size={25} />
            <strong>No products found</strong>
            <span>
              {query
                ? "Try another search or clear the current status filter."
                : "Add a product to get started."}
            </span>
            {!query && (
              <button className="button button-secondary" onClick={onAdd} type="button">
                <Plus size={16} /> Add product
              </button>
            )}
          </div>
        )}
      </div>
      <div className="table-footer">
        <span>Showing <strong>{products.length}</strong> product{products.length === 1 ? "" : "s"}</span>
        <span>Prices shown in USD</span>
      </div>
    </section>
  );
}

function ProductRow({
  product,
  index,
  onEdit,
  onDelete,
  showDelete = true,
}: {
  product: Product;
  index: number;
  onEdit: () => void;
  onDelete?: () => void;
  showDelete?: boolean;
}) {
  return (
    <tr>
      <td className="check-column"><span className="fake-checkbox" /></td>
      <td>
        <div className="product-cell">
          <div className={`product-thumb tone-${index % 4}`} aria-hidden="true">
            <Package size={19} strokeWidth={1.8} />
          </div>
          <div className="product-title">
            <strong>{product.name}</strong>
            <span>SKU: {product.sku}</span>
          </div>
        </div>
      </td>
      <td><span className="category-chip">{product.categoryName}</span></td>
      <td className="price-cell">{formatPrice(product.price)}</td>
      <td><span className={`status-badge ${product.status.toLowerCase()}`}>{product.status}</span></td>
      <td className="date-cell">{formatDate(product.createdAt)}</td>
      <td>
        <div className="row-actions">
          <button
            aria-label={`Edit ${product.name}`}
            className="icon-button"
            onClick={onEdit}
            title="Edit product"
            type="button"
          >
            <Pencil size={15} />
          </button>
          {showDelete && onDelete && (
            <button
              aria-label={`Delete ${product.name}`}
              className="icon-button danger-hover"
              onClick={onDelete}
              title="Delete product"
              type="button"
            >
              <Trash2 size={15} />
            </button>
          )}
        </div>
      </td>
    </tr>
  );
}

function CategoriesView({
  categories,
  products,
  visibleCategories,
  query,
  onSearch,
  onAdd,
  onEdit,
  onDelete,
}: {
  categories: Category[];
  products: Product[];
  visibleCategories: { category: Category; depth: number }[];
  query: string;
  onSearch: (value: string) => void;
  onAdd: () => void;
  onEdit: (category: Category) => void;
  onDelete: (category: Category) => void;
}) {
  return (
    <section className="panel listing-panel">
      <div className="category-summary">
        <div className="category-summary-icon"><FolderTree size={20} /></div>
        <div>
          <strong>{categories.length} categories</strong>
          <span>Parent and child categories build your store navigation.</span>
        </div>
      </div>
      <div className="listing-toolbar category-toolbar">
        <div className="toolbar-caption">CATEGORY STRUCTURE</div>
        <div className="toolbar-actions">
          <label className="search-field">
            <Search size={16} />
            <input
              aria-label="Search categories"
              onChange={(event) => onSearch(event.target.value)}
              placeholder="Search categories..."
              value={query}
            />
          </label>
          <button className="button button-secondary add-small" onClick={onAdd} type="button">
            <Plus size={16} /> Add category
          </button>
        </div>
      </div>
      <div className="table-scroll">
        <table className="data-table category-table">
          <thead>
            <tr>
              <th>CATEGORY</th>
              <th>PARENT CATEGORY</th>
              <th>PRODUCTS</th>
              <th>CHILD CATEGORIES</th>
              <th>CREATED</th>
              <th aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {visibleCategories.map(({ category, depth }) => {
              const parent = categories.find((item) => item.id === category.parentId);
              const productCount = products.filter(
                (product) => product.categoryId === category.id,
              ).length;
              const childCount = categories.filter(
                (item) => item.parentId === category.id,
              ).length;
              const isEmpty = productCount === 0 && childCount === 0;
              return (
                <tr key={category.id}>
                  <td>
                    <div className="category-name-cell" style={{ paddingLeft: depth * 25 }}>
                      <span className={`tree-marker ${depth === 0 ? "root-marker" : ""}`}>
                        {depth === 0 ? <FolderTree size={16} /> : <ChevronRight size={15} />}
                      </span>
                      <span>
                        <strong>{category.name}</strong>
                        <small>{category.description || "No description yet"}</small>
                      </span>
                    </div>
                  </td>
                  <td className="muted-cell">{parent?.name ?? <span className="root-label">Top level</span>}</td>
                  <td><span className="count-pill">{productCount}</span></td>
                  <td><span className="count-pill">{childCount}</span></td>
                  <td className="date-cell">{formatDate(category.createdAt)}</td>
                  <td>
                    <div className="row-actions">
                      <button
                        aria-label={`Edit ${category.name}`}
                        className="icon-button"
                        onClick={() => onEdit(category)}
                        title="Edit category"
                        type="button"
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        aria-label={`Delete ${category.name}${isEmpty ? "" : " (not empty)"}`}
                        className="icon-button danger-hover"
                        disabled={!isEmpty}
                        onClick={() => onDelete(category)}
                        title={isEmpty ? "Delete category" : "Move its products and child categories first"}
                        type="button"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {visibleCategories.length === 0 && (
          <div className="inline-empty table-empty">
            <FolderTree size={25} />
            <strong>{query ? "No matching categories" : "No categories yet"}</strong>
            <span>{query ? "Try a different search." : "Create your first store category."}</span>
            {!query && (
              <button className="button button-secondary" onClick={onAdd} type="button">
                <Plus size={16} /> Add category
              </button>
            )}
          </div>
        )}
      </div>
      <div className="table-footer">
        <span>Showing <strong>{visibleCategories.length}</strong> of {categories.length} categories</span>
        <span>Categories with products or children can’t be deleted.</span>
      </div>
    </section>
  );
}

function ProductModal({
  product,
  categories,
  saving,
  onClose,
  onSubmit,
}: {
  product?: Product;
  categories: Category[];
  saving: boolean;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  const [imageUrl, setImageUrl] = useState(product?.imageUrl ?? "");
  const [includeSpecifications, setIncludeSpecifications] = useState(Boolean(product?.specifications.length));
  const [specificationsText, setSpecificationsText] = useState(
    product?.specifications.map((spec) => `${spec.name}: ${spec.value}`).join("\n") ?? "",
  );

  return (
    <ModalShell
      onClose={onClose}
      subtitle={product ? "Update product details, pricing, and category." : "Add an item to your restaurant supply catalog."}
      title={product ? "Edit product" : "Add a product"}
    >
      <form className="modal-form" onSubmit={onSubmit}>
        <div className="form-grid">
          <label className="form-field full">
            <span>Product name <em>*</em></span>
            <input defaultValue={product?.name} maxLength={160} name="name" placeholder="e.g. Countertop Commercial Mixer" required />
          </label>
          <label className="form-field">
            <span>SKU <em>*</em></span>
            <input autoComplete="off" defaultValue={product?.sku} maxLength={80} name="sku" placeholder="e.g. MIX-220" required />
          </label>
          <label className="form-field">
            <span>Price (USD) <em>*</em></span>
            <div className="price-input">
              <span>$</span>
              <input defaultValue={product?.price ?? ""} min="0" name="price" placeholder="0.00" required step="0.01" type="number" />
            </div>
          </label>
          <label className="form-field">
            <span>Category <em>*</em></span>
            <select defaultValue={product?.categoryId ?? ""} name="categoryId" required>
              <option disabled value="">Choose a category</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>{category.name}</option>
              ))}
            </select>
          </label>
          <label className="form-field">
            <span>Status</span>
            <select defaultValue={product?.status ?? "Active"} name="status">
              <option value="Active">Active</option>
              <option value="Draft">Draft</option>
            </select>
          </label>
          <label className="form-field full">
            <span>Full product description</span>
            <textarea defaultValue={product?.description} maxLength={5000} name="description" placeholder="Describe the product, its use, materials, and important details..." rows={6} />
            <small className="field-note">This appears in the Product Overview section on the product page.</small>
          </label>
          <label className="form-field full">
            <span>Advantages and key features</span>
            <textarea defaultValue={product?.features} maxLength={5000} name="features" placeholder={"Enter one feature or advantage per line.\nExample: Durable stainless steel construction"} rows={5} />
            <small className="field-note">Each non-empty line appears as a bullet under Features and Benefits.</small>
          </label>
          <div className="form-field full">
            <label className="specification-toggle">
              <input
                checked={includeSpecifications}
                name="includeSpecifications"
                onChange={(event) => setIncludeSpecifications(event.target.checked)}
                type="checkbox"
              />
              <span>Add specifications for this product</span>
            </label>
            {includeSpecifications && (
              <label className="form-field full specification-input">
                <span>Specifications</span>
                <textarea
                  maxLength={12000}
                  name="specifications"
                  onChange={(event) => setSpecificationsText(event.target.value)}
                  placeholder={"Enter one specification per line as Name: Value.\nQuantity: 1/Each\nWidth: 60 Inches\nPower Type: Natural Gas"}
                  rows={8}
                  value={specificationsText}
                />
                <small className="field-note">Each line appears in the Specs table on the product page.</small>
              </label>
            )}
          </div>
          <div className="form-field full">
            <AdminImageUpload
              hint="Upload a product photo or paste an image path. Images up to 12 MB are supported."
              label="Product image"
              onChange={setImageUrl}
              value={imageUrl}
            />
            <input name="imageUrl" type="hidden" value={imageUrl} />
          </div>
          <div className="form-field full seo-fields-panel">
            <strong>Search engine settings</strong>
            <small className="field-note">Leave title and description blank to use the product name and description.</small>
            <div className="form-grid">
              <label className="form-field full">
                <span>SEO title</span>
                <input defaultValue={product?.seoTitle ?? ""} maxLength={70} name="seoTitle" placeholder="Search result title" />
              </label>
              <label className="form-field full">
                <span>Meta description</span>
                <textarea defaultValue={product?.seoDescription ?? ""} maxLength={320} name="seoDescription" placeholder="A concise, accurate summary of this product" rows={3} />
              </label>
              <label className="form-field full">
                <span>Keywords</span>
                <input defaultValue={product?.keywords ?? ""} maxLength={500} name="keywords" placeholder="e.g. commercial range, 6 burner stove, natural gas range" />
                <small className="field-note">Comma-separated terms used for storefront search and SEO metadata.</small>
              </label>
              <label className="form-field full">
                <span>Search indexing</span>
                <select defaultValue={product?.seoIndexable === false ? "false" : "true"} name="seoIndexable">
                  <option value="true">Allow search engines to index</option>
                  <option value="false">Do not index this page</option>
                </select>
              </label>
            </div>
          </div>
        </div>
        <div className="modal-actions">
          <button className="button button-secondary" onClick={onClose} type="button">Cancel</button>
          <button className="button button-primary" disabled={saving || categories.length === 0} type="submit">
            {saving ? "Saving…" : product ? "Save changes" : "Add product"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

function CategoryModal({
  category,
  categories,
  saving,
  onClose,
  onSubmit,
}: {
  category?: Category;
  categories: Category[];
  saving: boolean;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  const [imageUrl, setImageUrl] = useState(category?.imageUrl ?? "");

  return (
    <ModalShell
      onClose={onClose}
      subtitle={category ? "Update this category’s name, image, and description." : "Create a category in your store hierarchy."}
      title={category ? "Edit category" : "Create a category"}
    >
      <form className="modal-form" onSubmit={onSubmit}>
        <div className="form-grid">
          <label className="form-field full">
            <span>Category name <em>*</em></span>
            <input defaultValue={category?.name} maxLength={120} name="name" placeholder="e.g. Commercial Restaurant Ranges" required />
          </label>
          {!category && (
            <label className="form-field full">
              <span>Parent category</span>
              <select defaultValue="" name="parentId">
                <option value="">No parent (top-level category)</option>
                {categories.map((item) => (
                  <option key={item.id} value={item.id}>{item.name}</option>
                ))}
              </select>
              <small className="field-note">Choose a parent to nest this under an existing category.</small>
            </label>
          )}
          <label className="form-field full">
            <span>Description</span>
            <textarea defaultValue={category?.description} maxLength={1000} name="description" placeholder="A short overview of what belongs in this category..." rows={4} />
          </label>
          <div className="form-field full">
            <AdminImageUpload
              hint="Upload a representative image for this category or subcategory, or paste an image path."
              label="Category / subcategory image"
              onChange={setImageUrl}
              value={imageUrl}
            />
            <input name="imageUrl" type="hidden" value={imageUrl} />
          </div>
          <div className="form-field full seo-fields-panel">
            <strong>Search engine settings</strong>
            <small className="field-note">Leave title and description blank to use the category name and description.</small>
            <div className="form-grid">
              <label className="form-field full">
                <span>SEO title</span>
                <input defaultValue={category?.seoTitle ?? ""} maxLength={70} name="seoTitle" placeholder="Search result title" />
              </label>
              <label className="form-field full">
                <span>Meta description</span>
                <textarea defaultValue={category?.seoDescription ?? ""} maxLength={320} name="seoDescription" placeholder="A concise, accurate summary of this category" rows={3} />
              </label>
              <label className="form-field full">
                <span>Search indexing</span>
                <select defaultValue={category?.seoIndexable === false ? "false" : "true"} name="seoIndexable">
                  <option value="true">Allow search engines to index</option>
                  <option value="false">Do not index this page</option>
                </select>
              </label>
            </div>
          </div>
        </div>
        <div className="modal-actions">
          <button className="button button-secondary" onClick={onClose} type="button">Cancel</button>
          <button className="button button-primary" disabled={saving} type="submit">
            {saving ? "Saving…" : category ? "Save changes" : "Create category"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

function ModalShell({
  title,
  subtitle,
  onClose,
  children,
}: {
  title: string;
  subtitle: string;
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section aria-labelledby="modal-title" aria-modal="true" className="modal-card" role="dialog">
        <header className="modal-header">
          <div>
            <span className="eyebrow">CATALOG MANAGEMENT</span>
            <h2 id="modal-title">{title}</h2>
            <p>{subtitle}</p>
          </div>
          <button aria-label="Close dialog" className="icon-button modal-close" onClick={onClose} type="button">
            <X size={19} />
          </button>
        </header>
        {children}
      </section>
    </div>
  );
}
