"use client";

import { useEffect, useState } from "react";
import { Check, Save } from "lucide-react";
import {
  parseCheckoutSettings,
  type CheckoutSettings,
} from "@/lib/checkout-pricing";

type ApiResponse = {
  settings?: CheckoutSettings;
  configured?: boolean;
  error?: string;
};

export function CheckoutPricingAdmin() {
  const [settings, setSettings] = useState<CheckoutSettings | null>(null);
  const [configured, setConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/admin/checkout-settings", { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json() as ApiResponse;
        if (!response.ok || !result.settings) {
          throw new Error(result.error || "Unable to load checkout settings.");
        }
        if (active) {
          setSettings(parseCheckoutSettings(result.settings));
          setConfigured(result.configured === true);
        }
      })
      .catch((loadError: unknown) => {
        if (active) setError(loadError instanceof Error ? loadError.message : "Unable to load checkout settings.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  function update(patch: Partial<CheckoutSettings>) {
    setSettings((current) => current ? { ...current, ...patch } : current);
    setError("");
    setNotice("");
  }

  function updateShippingRate(method: "standard" | "express", value: string) {
    if (!settings) return;
    const amount = value === "" ? 0 : Number(value);
    update({ shippingRates: { ...settings.shippingRates, [method]: amount } });
  }

  async function save() {
    if (!settings) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const validated = parseCheckoutSettings(settings);
      const response = await fetch("/api/admin/checkout-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settings: validated }),
      });
      const result = await response.json() as ApiResponse;
      if (!response.ok || !result.settings) {
        throw new Error(result.error || "Unable to save checkout settings.");
      }
      setSettings(parseCheckoutSettings(result.settings));
      setConfigured(result.configured === true);
      setNotice("Shipping and tax settings saved. New checkout sessions will use these prices.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save checkout settings.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="panel checkout-pricing-admin">
      <div className="storefront-editor-heading">
        <div>
          <span className="eyebrow">SHIPPING &amp; TAX</span>
          <h2>Manage shipping prices and tax</h2>
          <p>Customers choose Standard or Express shipping. A single tax rate applies to every order and is calculated on items and shipping.</p>
        </div>
        <button className="button button-primary" disabled={saving || loading || !settings} onClick={() => void save()} type="button">
          <Save size={16} /> {saving ? "Saving…" : "Save shipping & tax"}
        </button>
      </div>

      <p className="checkout-pricing-admin-note">
        {configured
          ? "Shipping prices entered here are tax-inclusive when tax is set to included. Existing orders keep their saved totals."
          : "Shipping and tax settings have not been saved. Both shipping prices and the tax rate start at $0; checkout stays disabled until you save these settings."}
      </p>
      {error && <div className="notice notice-error" role="alert">{error}</div>}
      {notice && <div className="notice notice-success" role="status"><Check size={16} /> {notice}</div>}

      {loading ? <div className="empty-panel" role="status">Loading shipping and tax settings…</div> : settings && (
        <div className="checkout-pricing-fields">
          <label className="form-field">
            <span>Standard shipping price (USD)</span>
            <input
              min="0"
              onChange={(event) => updateShippingRate("standard", event.currentTarget.value)}
              step="0.01"
              type="number"
              value={settings.shippingRates.standard}
            />
          </label>
          <label className="form-field">
            <span>Express shipping price (USD)</span>
            <input
              min="0"
              onChange={(event) => updateShippingRate("express", event.currentTarget.value)}
              step="0.01"
              type="number"
              value={settings.shippingRates.express}
            />
          </label>
          <label className="form-field">
            <span>Tax rate (%)</span>
            <input
              max="100"
              min="0"
              onChange={(event) => update({ taxRatePercent: event.currentTarget.value === "" ? 0 : Number(event.currentTarget.value) })}
              step="0.01"
              type="number"
              value={settings.taxRatePercent}
            />
          </label>
          <label className="form-field">
            <span>Tax price mode</span>
            <select
              onChange={(event) => update({ taxPriceMode: event.currentTarget.value === "included" ? "included" : "excluded" })}
              value={settings.taxPriceMode}
            >
              <option value="included">Tax included in prices</option>
              <option value="excluded">Add tax at checkout</option>
            </select>
          </label>
        </div>
      )}
    </section>
  );
}
