"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, RefreshCw } from "lucide-react";
import { formatPrice } from "@/lib/format-price";
import { paymentMethodLabel, type StoredPaymentMethod } from "@/lib/payment-methods";

type OrderItem = { name: string; sku: string; quantity: number; unitPrice: number };
type Order = {
  orderNumber: string;
  email: string;
  status: string;
  paymentMethod: StoredPaymentMethod;
  paymentMethodLabel: string;
  trackingNumber: string;
  createdAt: string;
  items: OrderItem[];
  subtotal: number;
};

const statuses = ["Order received", "Processing", "Shipped", "Delivered", "Cancelled"];

export function OrdersAdmin() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [drafts, setDrafts] = useState<Record<string, { status: string; trackingNumber: string }>>({});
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
            const draft = drafts[order.orderNumber] ?? { status: order.status, trackingNumber: order.trackingNumber };
            return (
              <article className="orders-admin-card" key={order.orderNumber}>
                <header>
                  <div><strong>{order.orderNumber}</strong><span>{new Date(order.createdAt).toLocaleString()}</span></div>
                  <span>{order.email}</span>
                </header>
                <ul>
                  {order.items.map((item) => <li key={`${item.sku}-${item.name}`}>{item.quantity} × {item.name} <span>({formatPrice(item.unitPrice * item.quantity)})</span></li>)}
                </ul>
                <strong className="orders-admin-subtotal">Subtotal: {formatPrice(order.subtotal)}</strong>
                <p className="orders-admin-payment-method">Preferred payment: {order.paymentMethodLabel || paymentMethodLabel(order.paymentMethod)}</p>
                <div className="orders-admin-controls">
                  <label><span>Status</span><select value={draft.status} onChange={(event) => setDrafts((current) => ({ ...current, [order.orderNumber]: { ...draft, status: event.target.value } }))}>{statuses.map((status) => <option key={status}>{status}</option>)}</select></label>
                  <label><span>Carrier tracking number</span><input maxLength={120} onChange={(event) => setDrafts((current) => ({ ...current, [order.orderNumber]: { ...draft, trackingNumber: event.target.value } }))} placeholder="Add after shipment" value={draft.trackingNumber} /></label>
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
