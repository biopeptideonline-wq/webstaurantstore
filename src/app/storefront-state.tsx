"use client";

import Link from "next/link";
import Image from "next/image";
import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { FormEvent } from "react";
import { Check, Heart, Package, ShoppingCart, Zap } from "lucide-react";
import type { CatalogProduct } from "@/lib/catalog-db";
import { formatPrice } from "@/lib/format-price";

const CART_KEY = "supplydesk-cart-v1";
const WISHLIST_KEY = "supplydesk-wishlist-v1";

type CartLine = {
  productId: string;
  quantity: number;
};

type StoreState = {
  cart: CartLine[];
  wishlist: string[];
  storageError: string | null;
};

type StoreContextValue = StoreState & {
  addToCart: (productId: string, quantity?: number, productName?: string) => void;
  updateCartQuantity: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
};

const emptyState: StoreState = {
  cart: [],
  wishlist: [],
  storageError: null,
};

let stateSnapshot = emptyState;
let cachedCartRaw: string | null | undefined;
let cachedWishlistRaw: string | null | undefined;
const listeners = new Set<() => void>();
const StoreContext = createContext<StoreContextValue | null>(null);

function isCartLine(value: unknown): value is CartLine {
  return (
    typeof value === "object" &&
    value !== null &&
    "productId" in value &&
    typeof value.productId === "string" &&
    "quantity" in value &&
    typeof value.quantity === "number" &&
    Number.isInteger(value.quantity) &&
    value.quantity > 0
  );
}

function parseCart(raw: string | null): CartLine[] {
  if (!raw) return [];
  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed) || !parsed.every(isCartLine)) {
    throw new Error("Saved cart data is invalid.");
  }
  return parsed;
}

function parseWishlist(raw: string | null): string[] {
  if (!raw) return [];
  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed) || !parsed.every((id) => typeof id === "string")) {
    throw new Error("Saved wish list data is invalid.");
  }
  return [...new Set(parsed)];
}

function getSnapshot(): StoreState {
  if (typeof window === "undefined") return emptyState;

  try {
    const cartRaw = window.localStorage.getItem(CART_KEY);
    const wishlistRaw = window.localStorage.getItem(WISHLIST_KEY);
    if (cartRaw === cachedCartRaw && wishlistRaw === cachedWishlistRaw) {
      return stateSnapshot;
    }

    cachedCartRaw = cartRaw;
    cachedWishlistRaw = wishlistRaw;
    stateSnapshot = {
      cart: parseCart(cartRaw),
      wishlist: parseWishlist(wishlistRaw),
      storageError: null,
    };
  } catch {
    stateSnapshot = {
      ...stateSnapshot,
      storageError: "Unable to read the saved cart from this browser.",
    };
  }

  return stateSnapshot;
}

function saveWishlist(wishlist: string[]) {
  try {
    window.localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist));
    cachedWishlistRaw = JSON.stringify(wishlist);
    stateSnapshot = { ...getSnapshot(), wishlist, storageError: null };
  } catch {
    stateSnapshot = {
      ...getSnapshot(),
      storageError: "Your wish list could not be saved in this browser.",
    };
  }
  notifyListeners();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function notifyListeners() {
  listeners.forEach((listener) => listener());
}

function saveCart(cart: CartLine[]) {
  try {
    window.localStorage.setItem(CART_KEY, JSON.stringify(cart));
    cachedCartRaw = JSON.stringify(cart);
    const latest = getSnapshot();
    stateSnapshot = { ...latest, cart, storageError: null };
  } catch {
    stateSnapshot = {
      ...getSnapshot(),
      storageError: "Your cart could not be saved in this browser.",
    };
  }
  notifyListeners();
}

export function StorefrontStateProvider({ children }: { children: React.ReactNode }) {
  const state = useSyncExternalStore(subscribe, getSnapshot, () => emptyState);
  const [cartNotice, setCartNotice] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const value: StoreContextValue = {
    ...state,
    addToCart(productId, quantity = 1, productName) {
      const cart = getSnapshot().cart;
      const existing = cart.find((line) => line.productId === productId);
      saveCart(
        existing
          ? cart.map((line) =>
              line.productId === productId
                ? { ...line, quantity: line.quantity + quantity }
                : line,
            )
          : [...cart, { productId, quantity }],
      );
      setCartNotice(
        productName
          ? `Added ${quantity} × ${productName} to cart.`
          : `Added ${quantity} item${quantity === 1 ? "" : "s"} to cart.`,
      );
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(() => setCartNotice(null), 3500);
    },
    updateCartQuantity(productId, quantity) {
      const safeQuantity = Number.isFinite(quantity)
        ? Math.max(1, Math.floor(quantity))
        : 1;
      saveCart(
        getSnapshot().cart.map((line) =>
          line.productId === productId
            ? { ...line, quantity: safeQuantity }
            : line,
        ),
      );
    },
    removeFromCart(productId) {
      saveCart(getSnapshot().cart.filter((line) => line.productId !== productId));
    },
    clearCart() {
      saveCart([]);
    },
    toggleWishlist(productId) {
      const wishlist = getSnapshot().wishlist;
      saveWishlist(
        wishlist.includes(productId)
          ? wishlist.filter((id) => id !== productId)
          : [...wishlist, productId],
      );
    },
  };

  return (
    <StoreContext.Provider value={value}>
      {children}
      {cartNotice && (
        <div className="store-cart-toast" role="status" aria-live="polite">
          <span>{cartNotice}</span>
          <Link className="store-cart-toast-link" href="/cart" onClick={() => setCartNotice(null)}>
            View cart
          </Link>
        </div>
      )}
      {state.storageError && (
        <div className="store-storage-alert" role="alert">
          {state.storageError}
        </div>
      )}
    </StoreContext.Provider>
  );
}

export function useStorefrontState() {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error("Storefront controls must be used inside StorefrontStateProvider.");
  }
  return context;
}

export function StoreHeaderActions() {
  const { cart } = useStorefrontState();
  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);

  return (
    <div className="store-header-actions">
      <Link aria-label="Returns & Orders" className="store-returns-orders" href="/track-order">
        <Package size={17} aria-hidden="true" />
        <span className="store-returns-orders-label">
          <span>Returns &amp;</span>
          <span>Orders</span>
        </span>
      </Link>
      <Link
        className="store-cart-action"
        href="/cart"
        aria-label={`Cart, ${cartCount} items`}
      >
        <span className="store-cart-icon"><ShoppingCart size={20} aria-hidden="true" /></span>
        <span className="store-header-count">{cartCount}</span>
      </Link>
    </div>
  );
}

export function StoreProductCard({ product }: { product: CatalogProduct }) {
  const productHref = `/products/${encodeURIComponent(product.id)}`;
  const voltage = product.specifications.find((specification) =>
    /voltage|electrical/i.test(specification.name),
  )?.value;

  return (
    <article className="store-product-card">
      {product.imageUrl ? (
        <Link aria-label={`View ${product.name}`} className="store-product-image" href={productHref}>
          <Image
            alt={product.name}
            fill
            sizes="(max-width: 700px) 50vw, (max-width: 1100px) 33vw, 25vw"
            src={product.imageUrl}
          />
        </Link>
      ) : (
        <Link
          aria-label={`View ${product.name}; product photo not available`}
          className="store-product-placeholder"
          href={productHref}
        >
          <span>Product photo not supplied</span>
        </Link>
      )}
      <div className="store-product-details">
        {voltage && (
          <div className="store-product-voltage">
            <Zap size={14} fill="currentColor" aria-hidden="true" />
            <span>{voltage}</span>
          </div>
        )}
        <h3><Link href={productHref}>{product.name}</Link></h3>
        <div className="store-product-sku">#{product.sku}</div>
        <div className="store-product-price-line">
          <strong className="store-product-price">{formatPrice(product.price)}</strong>
          <span>Each</span>
        </div>
        <StoreProductActions product={product} showQuantity />
      </div>
    </article>
  );
}

export function StoreProductActions({
  product,
  showQuantity = false,
}: {
  product: CatalogProduct;
  showQuantity?: boolean;
}) {
  const { addToCart } = useStorefrontState();
  const [justAdded, setJustAdded] = useState(false);
  const addedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (addedTimerRef.current !== null) window.clearTimeout(addedTimerRef.current);
    };
  }, []);

  function triggerAdd(quantity = 1) {
    addToCart(product.id, quantity, product.name);
    setJustAdded(true);
    if (addedTimerRef.current !== null) window.clearTimeout(addedTimerRef.current);
    addedTimerRef.current = window.setTimeout(() => setJustAdded(false), 1800);
  }

  const addButton = (
    <button
      className={`store-add-to-cart${justAdded ? " is-added" : ""}`}
      onClick={showQuantity ? undefined : () => triggerAdd(1)}
      type={showQuantity ? "submit" : "button"}
    >
      {justAdded ? <Check size={17} aria-hidden="true" /> : <ShoppingCart size={17} aria-hidden="true" />}
      {justAdded ? "Added" : "Add to Cart"}
    </button>
  );

  function addSelectedQuantity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const quantityInput = event.currentTarget.elements.namedItem("quantity");
    if (!(quantityInput instanceof HTMLInputElement)) {
      throw new Error("Product quantity input is missing.");
    }

    const quantity = quantityInput.valueAsNumber;
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 999) {
      quantityInput.setCustomValidity("Enter a quantity from 1 to 999.");
      quantityInput.reportValidity();
      return;
    }

    triggerAdd(quantity);
  }

  if (showQuantity) {
    return (
      <form className="store-product-actions store-product-card-actions" onSubmit={addSelectedQuantity}>
        <label className="store-product-quantity">
          <span className="store-visually-hidden">Quantity for {product.name}</span>
          <input
            aria-label={`Quantity for ${product.name}`}
            defaultValue={1}
            max={999}
            min={1}
            name="quantity"
            onChange={(event) => event.currentTarget.setCustomValidity("")}
            required
            step={1}
            type="number"
          />
        </label>
        {addButton}
      </form>
    );
  }

  return (
    <div className="store-product-actions">
      {addButton}
    </div>
  );
}

export function StoreProductWishlistAction({ productId }: { productId: string }) {
  const { wishlist, toggleWishlist } = useStorefrontState();
  const isSaved = wishlist.includes(productId);

  return (
    <div className="store-product-wishlist">
      <button
        aria-pressed={isSaved}
        className={isSaved ? "is-saved" : ""}
        onClick={() => toggleWishlist(productId)}
        type="button"
      >
        <Heart size={17} fill={isSaved ? "currentColor" : "none"} aria-hidden="true" />
        {isSaved ? "Added to Wish List" : "Add to Wish List"}
      </button>
      {isSaved && <Link href="/wishlist">View Wish List</Link>}
    </div>
  );
}
