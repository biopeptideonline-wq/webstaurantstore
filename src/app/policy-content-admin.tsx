"use client";

import { useEffect, useMemo, useState } from "react";
import { Save } from "lucide-react";
import type { PolicyId, StorePolicy } from "@/lib/policy-content-db";

type ResponseBody = { policies?: StorePolicy[]; policy?: StorePolicy; error?: string };
const labels: Record<PolicyId, string> = {
  "terms-of-use": "Terms of Use",
  "privacy-policy": "Privacy Policy",
  "returns-policy": "Returns Policy",
  "payment-methods": "Payment Methods",
  "refund-credit": "Refund Credit",
  "shipping-policy": "Shipping Policy",
};

export function PolicyContentAdmin() {
  const [policies, setPolicies] = useState<StorePolicy[]>([]);
  const [selectedId, setSelectedId] = useState<PolicyId>("payment-methods");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const selected = useMemo(() => policies.find((policy) => policy.id === selectedId), [policies, selectedId]);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/policies", { cache: "no-store" })
      .then(async (response) => {
        const result = (await response.json()) as ResponseBody;
        if (!response.ok) throw new Error(result.error ?? "Unable to load policies.");
        if (active) setPolicies(result.policies ?? []);
      })
      .catch((loadError: unknown) => {
        if (active) setError(loadError instanceof Error ? loadError.message : "Unable to load policies.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  function update(field: "title" | "updatedAt" | "content", value: string) {
    setPolicies((current) => current.map((policy) =>
      policy.id === selectedId ? { ...policy, [field]: value } : policy,
    ));
  }

  async function save() {
    if (!selected) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/policies", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(selected),
      });
      const result = (await response.json()) as ResponseBody;
      if (!response.ok || !result.policy) throw new Error(result.error ?? "Unable to save policy.");
      setPolicies((current) => current.map((policy) => policy.id === result.policy?.id ? result.policy! : policy));
      setNotice(`${labels[selectedId]} saved and published.`);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save policy.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="panel policy-admin-panel">
      <div className="storefront-editor-heading">
        <div>
          <span className="eyebrow">CUSTOMER INFORMATION</span>
          <h2>Edit store policies</h2>
          <p>Changes publish to the matching storefront page when you save.</p>
        </div>
        <button className="button button-primary" disabled={saving || loading || !selected} onClick={() => void save()} type="button">
          <Save size={16} /> {saving ? "Saving…" : "Save and publish"}
        </button>
      </div>

      {error && <div className="notice notice-error" role="alert">{error}</div>}
      {notice && <div className="notice notice-success" role="status">{notice}</div>}

      {loading ? <div className="empty-panel" role="status">Loading policies…</div> : (
        <>
          <div aria-label="Choose a policy" className="policy-admin-tabs" role="tablist">
            {policies.map((policy) => (
              <button
                aria-selected={selectedId === policy.id}
                className={`button ${selectedId === policy.id ? "button-primary" : "button-secondary"}`}
                key={policy.id}
                onClick={() => { setSelectedId(policy.id); setError(""); setNotice(""); }}
                role="tab"
                type="button"
              >
                {labels[policy.id]}
              </button>
            ))}
          </div>
          {selected && (
            <div className="policy-admin-fields">
              <div className="form-grid">
                <label className="form-field">
                  <span>Page title</span>
                  <input maxLength={120} onChange={(event) => update("title", event.currentTarget.value)} value={selected.title} />
                </label>
                <label className="form-field">
                  <span>Last updated label</span>
                  <input maxLength={80} onChange={(event) => update("updatedAt", event.currentTarget.value)} placeholder="e.g. March 4, 2026" value={selected.updatedAt} />
                </label>
                <label className="form-field full">
                  <span>Policy content</span>
                  <textarea className="policy-content-input" maxLength={100000} onChange={(event) => update("content", event.currentTarget.value)} rows={22} value={selected.content} />
                  <small className="field-note">Plain text is displayed on the public policy page. Keep headings and paragraph breaks in the text.</small>
                </label>
              </div>
              <div className="policy-admin-bottom">
                <span>{selected.content.length.toLocaleString()} / 100,000 characters</span>
                <button className="button button-primary" disabled={saving} onClick={() => void save()} type="button">
                  <Save size={16} /> {saving ? "Saving…" : "Save and publish"}
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
