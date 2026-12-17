"use client";

import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ArrowLeft, Check, CreditCard, Heart, Landmark, LockKeyhole, ShoppingCart, Trash2 } from "lucide-react";
import type { CatalogProduct } from "@/lib/catalog-db";
import {
  calculateCheckoutTotals,
  type CheckoutSettings,
  type CheckoutTotals,
  type ShippingMethod,
  type TaxPriceMode,
} from "@/lib/checkout-pricing";
import { formatPrice } from "@/lib/format-price";
import { findActivePaymentMethod, paymentMethodLabel, type StorePaymentMethod, type StoredPaymentMethod } from "@/lib/payment-methods";
import { useStorefrontState } from "./storefront-state";

export function CartPageContent({ products }: { products: CatalogProduct[] }) {
  const { cart, removeFromCart, updateCartQuantity } = useStorefrontState();
  const productsById = new Map(products.map((product) => [product.id, product]));
  const items = cart.flatMap((line) => {
    const product = productsById.get(line.productId);
    return product ? [{ ...line, product }] : [];
  });
  const unavailableCount = cart.length - items.length;
  const subtotal = items.reduce(
    (total, item) => total + item.product.price * item.quantity,
    0,
  );

  return (
    <div className="store-content store-shopping-page">
      <header className="store-shopping-heading">
        <span className="store-eyebrow">YOUR ORDER</span>
        <h1>Your Cart</h1>
      </header>
      {unavailableCount > 0 && (
        <p className="store-shopping-notice" role="status">
          {unavailableCount} saved {unavailableCount === 1 ? "item is" : "items are"} no longer active in the catalog.
        </p>
      )}
      {items.length ? (
        <div className="store-cart-layout">
          <div className="store-cart-items">
            {items.map((item) => (
              <article className="store-cart-item" key={item.productId}>
                <Link
                  aria-label={`View ${item.product.name}`}
                  className="store-cart-thumbnail"
                  href={`/products/${encodeURIComponent(item.product.id)}`}
                >
                  {item.product.imageUrl ? (
                    <Image
                      alt={item.product.name}
                      fill
                      sizes="84px"
                      src={item.product.imageUrl}
                    />
                  ) : <ShoppingCart size={23} aria-hidden="true" />}
                </Link>
                <div className="store-cart-item-info">
                  <span>{item.product.categoryName}</span>
                  <h2><Link href={`/products/${encodeURIComponent(item.product.id)}`}>{item.product.name}</Link></h2>
                  <small>Item #: {item.product.sku}</small>
                  <strong>{formatPrice(item.product.price)} each</strong>
                  <button
                    className="store-remove-item"
                    onClick={() => removeFromCart(item.productId)}
                    type="button"
                  >
                    <Trash2 size={15} aria-hidden="true" />
                    Remove
                  </button>
                </div>
                <div className="store-quantity-control" aria-label={`Quantity for ${item.product.name}`}>
                  <button
                    aria-label={`Decrease ${item.product.name} quantity`}
                    disabled={item.quantity <= 1}
                    onClick={() => updateCartQuantity(item.productId, item.quantity - 1)}
                    type="button"
                  >
                    -
                  </button>
                  <span aria-live="polite">{item.quantity}</span>
                  <button
                    aria-label={`Increase ${item.product.name} quantity`}
                    onClick={() => updateCartQuantity(item.productId, item.quantity + 1)}
                    type="button"
                  >
                    +
                  </button>
                </div>
                <strong className="store-cart-line-total">
                  {formatPrice(item.product.price * item.quantity)}
                </strong>
              </article>
            ))}
          </div>
          <aside className="store-cart-summary">
            <h2>Order Summary</h2>
            <div><span>Subtotal</span><strong>{formatPrice(subtotal)}</strong></div>
            <p>Choose your shipping method and see the full total at checkout.</p>
            <Link className="store-checkout-button" href="/checkout">Continue to Checkout</Link>
            <Link className="store-continue-shopping-button" href="/categories/restaurant-equipment">Continue shopping</Link>
          </aside>
        </div>
      ) : (
        <div className="store-shopping-empty">
          <span><ShoppingCart size={28} aria-hidden="true" /></span>
          <h2>Your cart is empty</h2>
          <p>Add products to your cart and they will appear here.</p>
          <Link className="store-primary-button" href="/categories/restaurant-equipment">
            Browse equipment
          </Link>
        </div>
      )}
    </div>
  );
}

export function WishlistPageContent({ products }: { products: CatalogProduct[] }) {
  const { wishlist, toggleWishlist, addToCart } = useStorefrontState();
  const productsById = new Map(products.map((product) => [product.id, product]));
  const items = wishlist.flatMap((productId) => {
    const product = productsById.get(productId);
    return product ? [product] : [];
  });

  return (
    <div className="store-content store-shopping-page">
      <header className="store-shopping-heading">
        <span className="store-eyebrow">SAVED PRODUCTS</span>
        <h1>Wish List</h1>
      </header>
      {items.length ? (
        <div className="store-wishlist-grid">
          {items.map((product) => (
            <article className="store-wishlist-item" key={product.id}>
              <Link href={`/products/${encodeURIComponent(product.id)}`} className="store-wishlist-item-name">
                {product.name}
              </Link>
              <span>{formatPrice(product.price)}</span>
              <div>
                <button className="store-add-to-cart" onClick={() => addToCart(product.id)} type="button">
                  <ShoppingCart size={16} aria-hidden="true" /> Add to cart
                </button>
                <button className="store-remove-item" onClick={() => toggleWishlist(product.id)} type="button">
                  <Trash2 size={15} aria-hidden="true" /> Remove
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="store-shopping-empty">
          <span><Heart size={27} aria-hidden="true" /></span>
          <h2>Your wish list is empty</h2>
          <p>Save products from their detail pages to keep them here.</p>
          <Link className="store-primary-button" href="/categories/restaurant-equipment">Browse equipment</Link>
        </div>
      )}
    </div>
  );
}

export function CheckoutPageContent({ products, paymentMethods, checkoutSettings, checkoutPricingConfigured }: {
  products: CatalogProduct[];
  paymentMethods: StorePaymentMethod[];
  checkoutSettings: CheckoutSettings;
  checkoutPricingConfigured: boolean;
}) {
  const { cart, clearCart } = useStorefrontState();
  const [billingSameAsShipping, setBillingSameAsShipping] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [orderNumber, setOrderNumber] = useState("");
  const [orderEmail, setOrderEmail] = useState("");
  const [orderEmailWarning, setOrderEmailWarning] = useState("");
  const [confirmedItems, setConfirmedItems] = useState<{ productId: string; quantity: number; product: CatalogProduct }[]>([]);
  const [confirmedTotals, setConfirmedTotals] = useState<CheckoutTotals | null>(null);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [paymentMethod, setPaymentMethod] = useState(paymentMethods[0]?.value ?? "");
  const [shippingMethod, setShippingMethod] = useState<ShippingMethod>("standard");
  const [confirmedPaymentMethodLabel, setConfirmedPaymentMethodLabel] = useState("");
  const [checkoutDetails, setCheckoutDetails] = useState<CheckoutDetails | null>(null);
  const productsById = new Map(products.map((product) => [product.id, product]));
  const items = cart.flatMap((line) => {
    const product = productsById.get(line.productId);
    return product ? [{ ...line, product }] : [];
  });
  const subtotal = items.reduce((total, item) => total + item.product.price * item.quantity, 0);
  const selectedPaymentMethod = paymentMethods.find((method) => method.value === paymentMethod);

  function continueToReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const readAddress = (prefix: "shipping" | "billing"): CheckoutAddress => {
      const locationType = formData.get(`${prefix}LocationType`);
      return {
        firstName: String(formData.get(`${prefix}FirstName`) ?? "").trim(),
        lastName: String(formData.get(`${prefix}LastName`) ?? "").trim(),
        phone: String(formData.get(`${prefix}Phone`) ?? "").trim(),
        address1: String(formData.get(`${prefix}Address1`) ?? "").trim(),
        address2: String(formData.get(`${prefix}Address2`) ?? "").trim(),
        city: String(formData.get(`${prefix}City`) ?? "").trim(),
        state: String(formData.get(`${prefix}State`) ?? "").trim(),
        postalCode: String(formData.get(`${prefix}PostalCode`) ?? "").trim(),
        country: String(formData.get(`${prefix}Country`) ?? "United States").trim(),
        locationType: locationType === "Residential" ? "Residential" : "Business",
      };
    };
    const email = String(formData.get("email") ?? "").trim();
    const sameAddress = billingSameAsShipping;
    const shippingAddress = readAddress("shipping");
    setCheckoutDetails({
      email,
      shippingAddress,
      billingSameAsShipping: sameAddress,
      billingAddress: sameAddress ? shippingAddress : readAddress("billing"),
    });
    setError("");
    setStep(2);
  }

  async function submitOrderRequest() {
    if (!checkoutDetails) {
      setError("Enter your shipping and billing details before continuing.");
      setStep(1);
      return;
    }
    if (!findActivePaymentMethod(paymentMethod, paymentMethods)) {
      setError("Choose an available payment method before continuing.");
      return;
    }
    setSubmitting(true);
    setError("");
    setOrderEmailWarning("");
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: checkoutDetails.email,
          items: cart,
          shippingAddress: checkoutDetails.shippingAddress,
          billingSameAsShipping: checkoutDetails.billingSameAsShipping,
          billingAddress: checkoutDetails.billingAddress,
          paymentMethod,
          shippingMethod,
        }),
      });
      const result = await response.json() as { orderNumber?: string; totals?: CheckoutTotals; error?: string; emailWarning?: string };
      if (!response.ok || !result.orderNumber || !result.totals) throw new Error(result.error || "Unable to submit your order request.");
      setOrderEmail(checkoutDetails.email);
      setOrderNumber(result.orderNumber);
      setOrderEmailWarning(result.emailWarning ?? "");
      setConfirmedPaymentMethodLabel(selectedPaymentMethod?.label ?? paymentMethodLabel(paymentMethod));
      setConfirmedItems(items);
      setConfirmedTotals(result.totals);
      clearCart();
      setStep(3);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Unable to submit your order request.");
    } finally {
      setSubmitting(false);
    }
  }

  if (step === 3 && orderNumber && confirmedTotals) {
    const trackingHref = `/track-order?orderNumber=${encodeURIComponent(orderNumber)}&email=${encodeURIComponent(orderEmail)}`;
    return (
      <div className="store-content store-shopping-page">
        <CheckoutProgress step={3} />
        <section className="store-checkout-success">
          <span className="store-checkout-success-icon"><Check size={26} aria-hidden="true" /></span>
          <span className="store-eyebrow">ORDER CONFIRMATION</span>
          <h1>Thank you for your order request</h1>
          <p>We received your order request. Your order number is <strong>{orderNumber}</strong>.</p>
          {orderEmailWarning && <p className="store-checkout-email-warning" role="alert">{orderEmailWarning}</p>}
          <dl className="store-checkout-confirmation-details">
            <div><dt>Contact email</dt><dd>{orderEmail}</dd></div>
            <div><dt>Preferred payment method</dt><dd>{confirmedPaymentMethodLabel}</dd></div>
            <div><dt>Subtotal{confirmedTotals.taxPriceMode === "included" ? " (tax included)" : ""}</dt><dd>{formatPrice(confirmedTotals.subtotal)}</dd></div>
            <div><dt>{shippingLabel(confirmedTotals.shippingMethod)} shipping</dt><dd>{formatPrice(confirmedTotals.shippingCost)}</dd></div>
            <div><dt>{taxLabel(confirmedTotals.taxPriceMode)} ({confirmedTotals.taxRatePercent}%)</dt><dd>{formatPrice(confirmedTotals.taxAmount)}</dd></div>
            <div><dt>Order total</dt><dd>{formatPrice(confirmedTotals.total)}</dd></div>
          </dl>
          <section className="store-checkout-confirmed-items" aria-label="Items in your order">
            {confirmedItems.map((item) => (
              <div className="store-checkout-line" key={item.productId}>
                <span>{item.quantity} × {item.product.name}</span>
                <strong>{formatPrice(item.product.price * item.quantity)}</strong>
              </div>
            ))}
          </section>
          <p className="store-checkout-payment-note">No payment has been collected. The total includes your selected shipping and applicable tax; payment instructions will be confirmed before processing.</p>
          <Link className="store-checkout-button store-checkout-confirmation-button" href={trackingHref}>View order status</Link>
        </section>
      </div>
    );
  }

  return (
    <div className="store-content store-shopping-page">
      <CheckoutProgress step={step} />
      <header className="store-shopping-heading">
        <span className="store-eyebrow">SECURE GUEST CHECKOUT</span>
        <h1>Checkout with WebstaurantStore</h1>
        <p>{step === 1 ? "Enter your contact and delivery details to continue." : "Review your order and choose your preferred payment method."}</p>
      </header>
      {items.length ? (
        step === 1 ? (
          <form className="store-checkout-layout" onSubmit={continueToReview}>
            <div className="store-checkout-fields">
              <section className="store-checkout-panel">
                <h2>Contact information</h2>
                <label className="store-checkout-field">
                  <span>Email address</span>
                  <input autoComplete="email" defaultValue={checkoutDetails?.email} name="email" required type="email" />
                </label>
              </section>
              <AddressFields prefix="shipping" title="Shipping address" address={checkoutDetails?.shippingAddress} />
              <section className="store-checkout-panel">
                <label className="store-checkout-checkbox">
                  <input checked={billingSameAsShipping} onChange={(event) => setBillingSameAsShipping(event.target.checked)} type="checkbox" />
                  <span>Billing address is the same as shipping</span>
                </label>
              </section>
              {!billingSameAsShipping && <AddressFields prefix="billing" title="Billing address" address={checkoutDetails?.billingAddress} />}
              {error && <p className="store-checkout-error" role="alert">{error}</p>}
            </div>
            <OrderSummary
              checkoutSettings={checkoutSettings}
              pricingConfigured={checkoutPricingConfigured}
              items={items}
              onShippingMethodChange={setShippingMethod}
              shippingMethod={shippingMethod}
              subtotal={subtotal}
            >
              <button className="store-checkout-button" disabled={!checkoutPricingConfigured} type="submit">Continue to Review &amp; Payment</button>
              <Link href="/cart">Return to cart</Link>
            </OrderSummary>
          </form>
        ) : (
          <div className="store-checkout-layout">
            <div className="store-checkout-fields">
              <section className="store-checkout-panel store-checkout-review-panel">
                <div className="store-checkout-panel-heading">
                  <h2>Shipping &amp; billing</h2>
                  <button className="store-checkout-edit" onClick={() => setStep(1)} type="button">Edit</button>
                </div>
                {checkoutDetails && (
                  <>
                    <p><strong>{checkoutDetails.email}</strong></p>
                    <AddressSummary address={checkoutDetails.shippingAddress} title="Ship to" />
                    {!checkoutDetails.billingSameAsShipping && <AddressSummary address={checkoutDetails.billingAddress} title="Bill to" />}
                  </>
                )}
              </section>
              <section className="store-checkout-panel">
                <h2>Payment method</h2>
                <p className="store-payment-intro">Choose how you’d prefer to pay. We’ll confirm your order and send payment instructions after review.</p>
                <fieldset className="store-payment-options">
                  <legend className="store-visually-hidden">Choose a preferred payment method</legend>
                  {paymentMethods.map((method) => (
                    <label className={`store-payment-option${paymentMethod === method.value ? " is-selected" : ""}`} key={method.value}>
                      <input
                        checked={paymentMethod === method.value}
                        name="paymentMethod"
                        onChange={() => setPaymentMethod(method.value)}
                        type="radio"
                        value={method.value}
                      />
                      <span className="store-payment-option-content">
                        <span className="store-payment-option-heading">
                          <PaymentMethodMark method={method.value} />
                          <strong>{method.label}</strong>
                        </span>
                        {method.value === "card" ? (
                          <CardBrandLogos />
                        ) : (
                          <span className="store-payment-brand-subtitle">{method.value === "bank-transfer" ? "Direct transfer from your bank" : `Pay with ${method.label}`}</span>
                        )}
                        {paymentMethod === method.value && (
                          <span className="store-payment-instructions">{method.instructions}</span>
                        )}
                      </span>
                    </label>
                  ))}
                </fieldset>
                {paymentMethods.length === 0 && (
                  <p className="store-checkout-error" role="status">No payment methods are currently available. Please contact us for assistance.</p>
                )}
                <p className="store-checkout-payment-note">Payment is not collected on this page. Please do not enter card numbers, bank details, or account passwords here.</p>
              </section>
              {error && <p className="store-checkout-error" role="alert">{error}</p>}
            </div>
            <OrderSummary
              checkoutSettings={checkoutSettings}
              pricingConfigured={checkoutPricingConfigured}
              items={items}
              onShippingMethodChange={setShippingMethod}
              shippingMethod={shippingMethod}
              subtotal={subtotal}
            >
              <button className="store-checkout-button" disabled={submitting || paymentMethods.length === 0 || !checkoutPricingConfigured} onClick={() => void submitOrderRequest()} type="button">
                <LockKeyhole size={16} aria-hidden="true" />
                {submitting ? "Submitting order…" : "Submit Order Request"}
              </button>
              <button className="store-checkout-back" onClick={() => setStep(1)} type="button"><ArrowLeft size={15} aria-hidden="true" /> Back to Shipping &amp; Billing</button>
            </OrderSummary>
          </div>
        )
      ) : (
        <div className="store-shopping-empty">
          <span><ShoppingCart size={28} aria-hidden="true" /></span>
          <h2>Your cart is empty</h2>
          <p>Add products to your cart before checking out.</p>
          <Link className="store-primary-button" href="/categories/restaurant-equipment">Browse equipment</Link>
        </div>
      )}
    </div>
  );
}

type CheckoutAddress = {
  firstName: string;
  lastName: string;
  phone: string;
  address1: string;
  address2: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  locationType: "Business" | "Residential";
};

type CheckoutDetails = {
  email: string;
  shippingAddress: CheckoutAddress;
  billingSameAsShipping: boolean;
  billingAddress: CheckoutAddress;
};

function CheckoutProgress({ step }: { step: 1 | 2 | 3 }) {
  const steps = ["Shipping & Billing", "Review & Payment", "Order Confirmation"];
  return (
    <nav className="store-checkout-progress" aria-label="Checkout progress">
      <div className="store-checkout-progress-track" role="progressbar" aria-valuemin={1} aria-valuemax={3} aria-valuenow={step} aria-valuetext={`Step ${step} of 3: ${steps[step - 1]}`}>
        <span style={{ width: `${(step / 3) * 100}%` }} />
      </div>
      <ol>
        {steps.map((label, index) => {
          const itemStep = index + 1;
          return (
            <li className={itemStep === step ? "is-current" : itemStep < step ? "is-complete" : ""} key={label} aria-current={itemStep === step ? "step" : undefined}>
              {itemStep < step && <Check size={13} aria-hidden="true" />}
              <span>{label}</span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function OrderSummary({
  items,
  subtotal,
  checkoutSettings,
  pricingConfigured,
  shippingMethod,
  onShippingMethodChange,
  children,
}: {
  items: { productId: string; quantity: number; product: CatalogProduct }[];
  subtotal: number;
  checkoutSettings: CheckoutSettings;
  pricingConfigured: boolean;
  shippingMethod: ShippingMethod;
  onShippingMethodChange: (method: ShippingMethod) => void;
  children: React.ReactNode;
}) {
  const totals = calculateCheckoutTotals(subtotal, shippingMethod, checkoutSettings);
  return (
    <aside className="store-checkout-summary">
      <h2>Order summary</h2>
      {items.map((item) => (
        <div className="store-checkout-line" key={item.productId}>
          <span>{item.quantity} × {item.product.name}</span>
          <strong>{formatPrice(item.product.price * item.quantity)}</strong>
        </div>
      ))}
      <fieldset className="store-shipping-options">
        <legend>Choose shipping</legend>
        {(["standard", "express"] as const).map((method) => (
          <label className={`store-shipping-option${shippingMethod === method ? " is-selected" : ""}`} key={method}>
            <input
              checked={shippingMethod === method}
              name="shippingMethod"
              onChange={() => onShippingMethodChange(method)}
              type="radio"
              value={method}
            />
            <span>{shippingLabel(method)}</span>
            <strong>{formatPrice(checkoutSettings.shippingRates[method])}</strong>
          </label>
        ))}
      </fieldset>
      <div className="store-checkout-breakdown">
        <div><span>Subtotal{totals.taxPriceMode === "included" ? " (tax included)" : ""}</span><strong>{formatPrice(totals.subtotal)}</strong></div>
        <div><span>{shippingLabel(totals.shippingMethod)} shipping</span><strong>{formatPrice(totals.shippingCost)}</strong></div>
        <div><span>{taxLabel(totals.taxPriceMode)} ({totals.taxRatePercent}%)</span><strong>{formatPrice(totals.taxAmount)}</strong></div>
        <div className="store-checkout-grand-total"><span>Total</span><strong>{formatPrice(totals.total)}</strong></div>
      </div>
      <p>Tax applies to items and shipping. {totals.taxPriceMode === "included" ? "The tax amount shown is included in the item and shipping prices." : "Tax is added to the total at checkout."}</p>
      {!pricingConfigured && (
        <p className="store-checkout-error" role="alert">Shipping and tax prices are not configured yet. Please contact the store before placing an order.</p>
      )}
      {children}
    </aside>
  );
}

function shippingLabel(method: ShippingMethod) {
  return method === "express" ? "Express" : "Standard";
}

function taxLabel(mode: TaxPriceMode) {
  return mode === "included" ? "Sales tax included" : "Sales tax";
}

function PaymentMethodMark({ method }: { method: string }) {
  if (method === "card") return <span className="store-payment-method-mark store-payment-card-mark"><CreditCard size={19} aria-hidden="true" /></span>;
  if (method === "bank-transfer") return <span className="store-payment-method-mark store-payment-bank-mark"><Landmark size={19} aria-hidden="true" /></span>;
  if (method === "paypal") {
    return (
      <span className="store-payment-method-mark store-payment-logo">
        <Image alt="" height={48} src="/image/logo/Paypal,webstaurantstore.shop.jpg" width={48} />
      </span>
    );
  }
  if (method === "zelle") {
    return (
      <span className="store-payment-method-mark store-payment-logo">
        <Image alt="" height={48} src="/image/logo/Zelle-westaurantstore.shop.png" width={48} />
      </span>
    );
  }
  if (method === "cash-app") return (
    <span className="store-payment-method-mark store-payment-logo">
      <Image alt="" height={48} src="/image/logo/Cash_App-Logo.webstaurantstore.shop.png" width={48} />
    </span>
  );
  return <span className="store-payment-method-mark store-payment-card-mark"><CreditCard size={19} aria-hidden="true" /></span>;
}

function CardBrandLogos() {
  return (
    <span className="store-card-brand-logos" aria-label="Visa, Mastercard, American Express, and Discover">
      <span className="store-card-brand store-card-visa" aria-hidden="true">VISA</span>
      <span className="store-card-brand store-card-mastercard" aria-hidden="true"><i /><i /><b>mastercard</b></span>
      <span className="store-card-brand store-card-amex" aria-hidden="true">AMEX</span>
      <span className="store-card-brand store-card-discover" aria-hidden="true">DISCOVER</span>
    </span>
  );
}

function AddressSummary({ address, title }: { address: CheckoutAddress; title: string }) {
  return (
    <div className="store-checkout-address-summary">
      <strong>{title}</strong>
      <span>{address.firstName} {address.lastName}</span>
      <span>{address.address1}{address.address2 ? `, ${address.address2}` : ""}</span>
      <span>{address.city}, {address.state} {address.postalCode}</span>
      <span>{address.country} · {address.phone}</span>
    </div>
  );
}

type TrackedOrder = {
  orderNumber: string;
  status: string;
  paymentMethod: StoredPaymentMethod;
  paymentMethodLabel: string;
  paymentReceived: boolean;
  shippingMethod: ShippingMethod;
  shippingCost: number;
  taxRatePercent: number;
  taxPriceMode: TaxPriceMode;
  taxAmount: number;
  total: number;
  pricingCalculated: boolean;
  trackingNumber: string | null;
  createdAt: string;
  items: { name: string; sku: string; quantity: number; unitPrice: number }[];
  subtotal: number;
};

export function TrackOrderPageContent() {
  const params = useSearchParams();
  const [orderNumber, setOrderNumber] = useState(params.get("orderNumber") ?? "");
  const [email, setEmail] = useState(params.get("email") ?? "");
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function lookupOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setOrder(null);
    try {
      const query = new URLSearchParams({ orderNumber: orderNumber.trim(), email: email.trim() });
      const response = await fetch(`/api/orders?${query.toString()}`);
      const result = await response.json() as { order?: TrackedOrder; error?: string };
      if (!response.ok || !result.order) throw new Error(result.error || "Unable to find that order.");
      setOrder(result.order);
    } catch (lookupError) {
      setError(lookupError instanceof Error ? lookupError.message : "Unable to look up that order.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="store-content store-shopping-page store-track-page">
      <header className="store-shopping-heading">
        <span className="store-eyebrow">ORDER STATUS</span>
        <h1>Track your order</h1>
        <p>{order ? "Order details are shown below." : "Enter the order number and email address used when you submitted the order."}</p>
      </header>
      {!order && (
        <form className="store-track-form" onSubmit={lookupOrder}>
          <label className="store-checkout-field">
            <span>Order number</span>
            <input autoComplete="off" onChange={(event) => setOrderNumber(event.target.value)} required value={orderNumber} />
          </label>
          <label className="store-checkout-field">
            <span>Email address</span>
            <input autoComplete="email" onChange={(event) => setEmail(event.target.value)} required type="email" value={email} />
          </label>
          <button className="store-checkout-button" disabled={loading} type="submit">{loading ? "Looking up…" : "Find Order"}</button>
        </form>
      )}
      {error && <p className="store-checkout-error" role="alert">{error}</p>}
      {order && (
        <section className="store-tracked-order" aria-live="polite">
          <div>
            <span>Order number</span>
            <strong>{order.orderNumber}</strong>
          </div>
          <div>
            <span>Status</span>
            <strong>{order.status}</strong>
          </div>
          {(order.paymentReceived || ["Confirmed", "Processing", "Shipped", "Delivered"].includes(order.status)) && (
            <div className="store-tracked-payment-status">
              <span>Payment status</span>
              <strong className={order.paymentReceived ? "is-received" : "is-pending"}>
                {order.paymentReceived ? "Payment received" : "Order confirmed — payment pending"}
              </strong>
            </div>
          )}
          <div>
            <span>Preferred payment method</span>
            <strong>{order.paymentMethodLabel || paymentMethodLabel(order.paymentMethod)}</strong>
          </div>
          <div>
            <span>Submitted</span>
            <strong>{new Date(order.createdAt).toLocaleDateString()}</strong>
          </div>
          {order.trackingNumber && <div><span>Carrier tracking number</span><strong>{order.trackingNumber}</strong></div>}
          <h2>Items</h2>
          {order.items.map((item) => (
            <div className="store-tracked-order-item" key={`${item.sku}-${item.name}`}>
              <span>{item.quantity} × {item.name}</span>
              <strong>{formatPrice(item.unitPrice * item.quantity)}</strong>
            </div>
          ))}
          <div className="store-tracked-order-total">
            <span>Subtotal{order.pricingCalculated && order.taxPriceMode === "included" ? " (tax included)" : ""}</span>
            <strong>{formatPrice(order.subtotal)}</strong>
          </div>
          {order.pricingCalculated ? (
            <>
              <div className="store-tracked-order-total"><span>{shippingLabel(order.shippingMethod)} shipping</span><strong>{formatPrice(order.shippingCost)}</strong></div>
              <div className="store-tracked-order-total"><span>{taxLabel(order.taxPriceMode)} ({order.taxRatePercent}%)</span><strong>{formatPrice(order.taxAmount)}</strong></div>
              <div className="store-tracked-order-total"><span>Order total</span><strong>{formatPrice(order.total)}</strong></div>
            </>
          ) : (
            <p>Shipping and tax have not been confirmed yet. The subtotal above is not the final order total.</p>
          )}
          {!order.trackingNumber && <p>Carrier tracking details will appear here once they are added to the order.</p>}
        </section>
      )}
    </div>
  );
}

function AddressFields({
  prefix,
  title,
  address,
}: {
  prefix: "shipping" | "billing";
  title: string;
  address?: CheckoutAddress;
}) {
  const field = (key: string, valueKey: Exclude<keyof CheckoutAddress, "locationType">, label: string, autoComplete: string, required = true) => (
    <label className="store-checkout-field" key={key}>
      <span>{label}</span>
      <input autoComplete={autoComplete} defaultValue={address?.[valueKey]} name={`${prefix}${key}`} required={required} />
    </label>
  );
  return (
    <section className="store-checkout-panel">
      <h2>{title}</h2>
      <div className="store-checkout-grid">
        {field("FirstName", "firstName", "First name", `${prefix} given-name`)}
        {field("LastName", "lastName", "Last name", `${prefix} family-name`)}
        {field("Phone", "phone", "Phone number", `${prefix} tel`)}
        {field("Address1", "address1", "Street address", `${prefix} address-line1`)}
        {field("Address2", "address2", "Apartment, suite, etc. (optional)", `${prefix} address-line2`, false)}
        {field("City", "city", "City", `${prefix} address-level2`)}
        {field("State", "state", "State / Province", `${prefix} address-level1`)}
        {field("PostalCode", "postalCode", "ZIP / Postal code", `${prefix} postal-code`)}
        <label className="store-checkout-field">
          <span>Country</span>
          <input autoComplete={`${prefix} country-name`} defaultValue={address?.country ?? "United States"} name={`${prefix}Country`} required />
        </label>
        <label className="store-checkout-field">
          <span>Address type</span>
          <select defaultValue={address?.locationType ?? "Business"} name={`${prefix}LocationType`}>
            <option>Business</option>
            <option>Residential</option>
          </select>
        </label>
      </div>
    </section>
  );
}

