"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, RefreshCw } from "lucide-react";
import { formatPrice } from "@/lib/format-price";
import type { ShippingMethod, TaxPriceMode } from "@/lib/checkout-pricing";
import type { OrderAddress } from "@/lib/orders-db";
import { paymentMethodLabel, type StoredPaymentMethod } from "@/lib/payment-methods";

type OrderItem = { name: string; sku: string; quantity: number; unitPrice: number };
type Order = {
  orderNumber: string;
  email: string;
  status: string;
  paymentMethod: StoredPaymentMethod;
  paymentMethodLabel: string;
  paymentReceived: boolean;
  shippingMethod: ShippingMethod;
  shippingCost: number;
  taxRatePercent: number;
  taxPriceMode: TaxPriceMode;
  taxAmount: number;
  pricingCalculated: boolean;
  trackingNumber: string;
  createdAt: string;
  items: OrderItem[];
  subtotal: number;
  total: number;
  shippingAddress: OrderAddress;
};

const statuses = ["Order received", "Confirmed", "Processing", "Shipped", "Delivered", "Cancelled"];

export function OrdersAdmin() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [drafts, setDrafts] = useState<Record<string, { status: string; trackingNumber: string; paymentReceived: boolean }>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/orders", { cache: "no-store" });
      const result = await response.json() as { orders?: Order[]; error?: string };
      if (!response.ok) throw new Error(result.error || "Unable to load orders.");
      setOrders(result.orders ?? []);
      setDrafts(Object.fromEntries((result.orders ?? []).map((order) => [order.orderNumber, {
        status: order.status,
        trackingNumber: order.trackingNumber,
        paymentReceived: order.paymentReceived === true,
      }])));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load orders.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadOrders(); }, [loadOrders]);

  async function saveOrder(orderNumber: string) {
    const draft = drafts[orderNumber];
    if (!draft) return;
    setSaving(orderNumber);
    setNotice("");
    setError("");
    try {
      const response = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderNumber, ...draft }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "Unable to save order.");
      setOrders((current) => current.map((order) => order.orderNumber === orderNumber
        ? { ...order, ...draft }
        : order));
      setNotice(`Order ${orderNumber} updated.`);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save order.");
    } finally {
      setSaving(null);
    }
  }

  return (
    <section className="orders-admin">
      <div className="orders-admin-toolbar">
        <p>Update order status and add carrier tracking details for customers.</p>
        <button className="button button-secondary" onClick={() => void loadOrders()} type="button"><RefreshCw size={15} /> Refresh</button>
      </div>
      {error && <div className="notice notice-error" role="alert">{error}</div>}
      {notice && <div className="notice notice-success" role="status"><Check size={16} /> {notice}</div>}
      {loading ? <div className="empty-panel">Loading orders…</div> : orders.length ? (
        <div className="orders-admin-list">
          {orders.map((order) => {
            const draft = drafts[order.orderNumber] ?? {
              status: order.status,
              trackingNumber: order.trackingNumber,
              paymentReceived: order.paymentReceived === true,
            };
            const customerName = `${order.shippingAddress.firstName} ${order.shippingAddress.lastName}`.trim();
            const shippingCity = [order.shippingAddress.city, order.shippingAddress.state, order.shippingAddress.postalCode]
              .filter(Boolean)
              .join(" ");
            return (
              <article className="orders-admin-card" key={order.orderNumber}>
                <header className="orders-admin-card-header">
                  <div>
                    <h2>{order.status} <strong>#{order.orderNumber}</strong></h2>
                    <p>{customerName || order.email} <span aria-hidden="true">·</span> {new Date(order.createdAt).toLocaleString()}</p>
                  </div>
                  <div className="orders-admin-header-summary">
                    <strong className="orders-admin-header-total">{order.pricingCalculated ? formatPrice(order.total) : "Price pending"}</strong>
                    <span className={`orders-admin-payment-badge ${order.paymentReceived ? "is-received" : ""}`}>
                      {order.paymentReceived ? "Payment received" : "Payment pending"}
                    </span>
                  </div>
                </header>
                <div className="orders-admin-card-content">
                  <div className="orders-admin-table-wrap">
                    <table className="orders-admin-items-table">
                      <thead>
                        <tr><th scope="col">Product</th><th scope="col">Qty</th><th scope="col">Price</th></tr>
                      </thead>
                      <tbody>
                        {order.items.map((item) => (
                          <tr key={`${item.sku}-${item.name}`}>
                            <td>{item.name}</td>
                            <td data-label="Qty">{item.quantity}</td>
                            <td data-label="Price">{formatPrice(item.unitPrice * item.quantity)}</td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr><th colSpan={2} scope="row">Subtotal{order.taxPriceMode === "included" ? " (tax included)" : ""}</th><td>{formatPrice(order.subtotal)}</td></tr>
                        {order.pricingCalculated ? (
                          <>
                            <tr><th colSpan={2} scope="row">{order.shippingMethod === "express" ? "Express" : "Standard"} shipping</th><td>{formatPrice(order.shippingCost)}</td></tr>
                            <tr><th colSpan={2} scope="row">{order.taxPriceMode === "included" ? "Sales tax (included)" : "Sales tax"} ({order.taxRatePercent}%)</th><td>{formatPrice(order.taxAmount)}</td></tr>
                          </>
                        ) : (
                          <tr><th colSpan={2} scope="row">Shipping &amp; tax</th><td>To be confirmed</td></tr>
                        )}
                        <tr><th colSpan={2} scope="row">Payment</th><td>{order.paymentMethodLabel || paymentMethodLabel(order.paymentMethod)}</td></tr>
                        <tr className="orders-admin-total-row">
                          <th colSpan={2} scope="row">{order.pricingCalculated ? "Order total" : "Subtotal (not final)"}</th>
                          <td>{formatPrice(order.pricingCalculated ? order.total : order.subtotal)}</td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                  <section className="orders-admin-shipping">
                    <h3>Customer &amp; shipping</h3>
                    {customerName && <p>{customerName}</p>}
                    <a href={`mailto:${order.email}`}>{order.email}</a>
                    {order.shippingAddress.phone && <a href={`tel:${order.shippingAddress.phone}`}>{order.shippingAddress.phone}</a>}
                    <address>
                      {order.shippingAddress.address1 && <span>{order.shippingAddress.address1}</span>}
                      {order.shippingAddress.address2 && <span>{order.shippingAddress.address2}</span>}
                      {(shippingCity || order.shippingAddress.country) && (
                        <span>{[shippingCity, order.shippingAddress.country].filter(Boolean).join(", ")}</span>
                      )}
                    </address>
                    <span className="orders-admin-location-type">{order.shippingAddress.locationType} address</span>
                  </section>
                </div>
                <div className="orders-admin-controls">
                  <label><span>Status</span><select value={draft.status} onChange={(event) => setDrafts((current) => ({ ...current, [order.orderNumber]: { ...draft, status: event.target.value } }))}>{statuses.map((status) => <option key={status}>{status}</option>)}</select></label>
                  <label><span>Carrier tracking number</span><input maxLength={120} onChange={(event) => setDrafts((current) => ({ ...current, [order.orderNumber]: { ...draft, trackingNumber: event.target.value } }))} placeholder="Add after shipment" value={draft.trackingNumber} /></label>
                  <label><span>Payment status</span><select value={draft.paymentReceived ? "received" : "pending"} onChange={(event) => setDrafts((current) => ({ ...current, [order.orderNumber]: { ...draft, paymentReceived: event.target.value === "received" } }))}><option value="pending">Payment pending</option><option value="received">Payment received</option></select></label>
                  <button className="button button-primary" disabled={saving === order.orderNumber} onClick={() => void saveOrder(order.orderNumber)} type="button">{saving === order.orderNumber ? "Saving…" : "Save updates"}</button>
                </div>
              </article>
            );
          })}
        </div>
      ) : <div className="empty-panel">No customer orders yet. Guest checkout orders will appear here.</div>}
    </section>
  );
}
