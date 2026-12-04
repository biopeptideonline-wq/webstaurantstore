"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Check, Plus, Save, Trash2 } from "lucide-react";
import { parsePaymentMethods, type StorePaymentMethod } from "@/lib/payment-methods";

type ApiResponse = {
  paymentMethods?: StorePaymentMethod[];
  error?: string;
};

export function PaymentMethodsAdmin() {
  const [methods, setMethods] = useState<StorePaymentMethod[]>([]);
  const [newLabel, setNewLabel] = useState("");
  const [newInstructions, setNewInstructions] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/admin/payment-methods", { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json() as ApiResponse;
        if (!response.ok || !result.paymentMethods) {
          throw new Error(result.error || "Unable to load payment methods.");
        }
        if (active) setMethods(result.paymentMethods);
      })
      .catch((loadError: unknown) => {
        if (active) setError(loadError instanceof Error ? loadError.message : "Unable to load payment methods.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  function updateMethod(index: number, patch: Partial<StorePaymentMethod>) {
    setMethods((current) => current.map((method, methodIndex) =>
      methodIndex === index ? { ...method, ...patch } : method,
    ));
    setNotice("");
    setError("");
  }

  function addMethod(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const label = newLabel.trim();
    const instructions = newInstructions.trim();
    if (!label || !instructions) {
      setError("Enter a method name and customer instructions.");
      return;
    }
    const slug = label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "custom";
    const baseId = `custom-${slug}`;
    const existingIds = new Set(methods.map((method) => method.value));
    let value = baseId;
    let suffix = 2;
    while (existingIds.has(value)) {
      value = `${baseId}-${suffix}`;
      suffix += 1;
    }
    if (methods.length >= 50) {
      setError("You can configure up to 50 payment methods.");
      return;
    }
    setMethods((current) => [...current, { value, label, instructions, active: true }]);
    setNewLabel("");
    setNewInstructions("");
    setError("");
    setNotice("");
  }

  async function save() {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const validatedMethods = parsePaymentMethods(methods);
      const response = await fetch("/api/admin/payment-methods", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentMethods: validatedMethods }),
      });
      const result = await response.json() as ApiResponse;
      if (!response.ok || !result.paymentMethods) {
        throw new Error(result.error || "Unable to save payment methods.");
      }
      setMethods(result.paymentMethods);
      setNotice("Payment methods saved. Active methods are now available at checkout.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save payment methods.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="panel payment-methods-admin">
      <div className="storefront-editor-heading">
        <div>
          <span className="eyebrow">CHECKOUT SETTINGS</span>
          <h2>Manage payment methods</h2>
          <p>Choose which methods appear at checkout and write the instructions customers see when they select one.</p>
        </div>
        <button className="button button-primary" disabled={saving || loading} onClick={() => void save()} type="button">
          <Save size={16} /> {saving ? "Saving…" : "Save payment methods"}
        </button>
      </div>

      <p className="payment-methods-admin-note">
        Instructions are shown to customers in checkout. Don’t include passwords, card details, or other secrets.
      </p>
      {error && <div className="notice notice-error" role="alert">{error}</div>}
      {notice && <div className="notice notice-success" role="status"><Check size={16} /> {notice}</div>}

      {loading ? <div className="empty-panel" role="status">Loading payment methods…</div> : (
        <>
          <div className="payment-methods-admin-list">
            {methods.map((method, index) => (
              <article className={`payment-method-admin-card${method.active ? "" : " is-inactive"}`} key={method.value}>
                <div className="payment-method-admin-heading">
                  <div>
                    <strong>{method.label}</strong>
                    <code>{method.value}</code>
                  </div>
                  <button
                    className={method.active ? "button button-secondary payment-method-toggle" : "button button-primary payment-method-toggle"}
                    onClick={() => updateMethod(index, { active: !method.active })}
                    type="button"
                  >
                    {method.active ? <><Trash2 size={15} /> Remove from checkout</> : <><Plus size={15} /> Restore to checkout</>}
                  </button>
                </div>
                <div className="payment-method-admin-fields">
                  <label className="form-field">
                    <span>Method name</span>
                    <input
                      maxLength={100}
                      onChange={(event) => updateMethod(index, { label: event.currentTarget.value })}
                      value={method.label}
                    />
                  </label>
                  <label className="form-field">
                    <span>Availability</span>
                    <span className="payment-method-status">{method.active ? "Available to customers" : "Removed from checkout"}</span>
                  </label>
                  <label className="form-field full">
                    <span>Customer instructions</span>
                    <textarea
                      maxLength={4000}
                      onChange={(event) => updateMethod(index, { instructions: event.currentTarget.value })}
                      rows={3}
                      value={method.instructions}
                    />
                    <small className="field-note">{method.instructions.length.toLocaleString()} / 4,000 characters</small>
                  </label>
                </div>
              </article>
            ))}
          </div>

          <form className="payment-method-add-form" onSubmit={addMethod}>
            <div className="panel-heading">
              <div>
                <h2>Add a payment method</h2>
                <p>New methods are added to the checkout list after you save.</p>
              </div>
            </div>
            <div className="payment-method-admin-fields">
              <label className="form-field">
                <span>Method name</span>
                <input maxLength={100} onChange={(event) => setNewLabel(event.currentTarget.value)} required value={newLabel} />
              </label>
              <div className="payment-method-add-action">
                <button className="button button-secondary" type="submit"><Plus size={16} /> Add method</button>
              </div>
              <label className="form-field full">
                <span>Customer instructions</span>
                <textarea
                  maxLength={4000}
                  onChange={(event) => setNewInstructions(event.currentTarget.value)}
                  required
                  rows={3}
                  value={newInstructions}
                />
              </label>
            </div>
          </form>

          <div className="payment-methods-admin-footer">
            <span>{methods.filter((method) => method.active).length} active / {methods.length} configured</span>
            <button className="button button-primary" disabled={saving} onClick={() => void save()} type="button">
              <Save size={16} /> {saving ? "Saving…" : "Save payment methods"}
            </button>
          </div>
        </>
      )}
    </section>
  );
}
