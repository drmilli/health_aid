"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { pharmacyApi, type FormularyEntry, type PharmacyProduct } from "@health-aid/types";
import { Alert, Button, cn, EmptyState, PageHeader, Spinner, TextField, formatDateTime } from "@health-aid/ui";
import { CheckIcon, PlusIcon } from "@health-aid/ui/icons";
import { adminError, caseHint, chip, field, fieldLabel, panel } from "@/features/admin/admin";
import { api, apiClient } from "@/lib/api";

const pharmacy = pharmacyApi(apiClient);
type Draft = { code: string; name: string; strength: string; enabled: boolean; isNew: boolean };
const blank: Draft = { code: "", name: "", strength: "", enabled: true, isNew: true };
const CODE = /^[A-Za-z0-9_-]{1,60}$/;

/** Up to 500 pharmacy products, to match medicines with what patients can order. */
async function loadCatalogue(): Promise<PharmacyProduct[]> {
  const all: PharmacyProduct[] = [];
  for (let offset = 0; offset < 500; offset += 50) {
    const page = await pharmacy.catalogue(offset);
    all.push(...page.items);
    if (page.items.length < page.limit) break;
  }
  return all;
}

/** The medicines clinicians can choose from when they prescribe. */
export function MedicinesScreen() {
  const [items, setItems] = useState<FormularyEntry[] | null>(null);
  const [products, setProducts] = useState<PharmacyProduct[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setItems((await api.clinical.formularyList()).items);
    } catch (caught) {
      setError(adminError(caught));
    }
  }, []);
  useEffect(() => {
    api.clinical.formularyList().then((page) => setItems(page.items), (caught) => setError(adminError(caught)));
    loadCatalogue().then(setProducts, () => setProducts([]));
  }, []);

  const skus = useMemo(() => new Set(products.map((product) => product.sku)), [products]);
  // Prescription-only products not on the list yet, one per SKU.
  const suggestions = useMemo(() => {
    const listed = new Set(items?.map((item) => item.code));
    const seen = new Map<string, PharmacyProduct>();
    for (const product of products) if (product.prescription_required && !listed.has(product.sku) && !seen.has(product.sku)) seen.set(product.sku, product);
    return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [products, items]);

  async function save() {
    if (!draft) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await api.clinical.setFormulary(draft.code.trim(), {
        name: draft.name.trim(),
        strength: draft.strength.trim(),
        enabled: draft.enabled,
        restricted: false,
        evidenceReference: reference.trim(),
      });
      setNotice(`${draft.name.trim()} saved.`);
      setDraft(null);
      setReference("");
      await load();
    } catch (caught) {
      setError(adminError(caught));
    } finally {
      setBusy(false);
    }
  }

  const valid = draft && CODE.test(draft.code.trim()) && draft.name.trim() && draft.strength.trim() && reference.trim();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Medicines list"
        description="Clinicians who are allowed to prescribe can only choose medicines that are switched on here. Use the pharmacy product code, so patients can order what's prescribed."
        actions={!draft && <Button className="whitespace-nowrap" onClick={() => { setDraft(blank); setNotice(null); }}><PlusIcon className="size-4" />Add medicine</Button>}
      />
      <Alert tone="info">Controlled and restricted medicines can&apos;t be added yet.</Alert>
      {error && <Alert tone="danger">{error}</Alert>}
      {notice && <Alert tone="success">{notice}</Alert>}

      {draft && (
        <section className={panel}>
          <h2 className="font-semibold text-text">{draft.isNew ? "Add a medicine" : `Change ${draft.name}`}</h2>
          {draft.isNew && suggestions.length > 0 && (
            <label className="mt-4 block max-w-md">
              <span className={fieldLabel}>Start from a pharmacy product (prescription only)</span>
              <select
                className={field}
                value=""
                onChange={(event) => {
                  const product = suggestions.find((item) => item.sku === event.target.value);
                  if (product) setDraft({ ...draft, code: product.sku, name: product.name, strength: product.strength });
                }}
              >
                <option value="">Choose a product…</option>
                {suggestions.map((product) => <option key={product.sku} value={product.sku}>{product.name} {product.strength} ({product.sku})</option>)}
              </select>
            </label>
          )}
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <TextField label="Product code" hint="Letters, numbers, - and _" value={draft.code} disabled={!draft.isNew} maxLength={60} onChange={(event) => setDraft({ ...draft, code: event.target.value })} />
            <TextField label="Name" value={draft.name} maxLength={100} onChange={(event) => setDraft({ ...draft, name: event.target.value })} />
            <TextField label="Strength and form" hint="e.g. 500 mg tablets" value={draft.strength} maxLength={100} onChange={(event) => setDraft({ ...draft, strength: event.target.value })} />
          </div>
          {draft.code.trim() && products.length > 0 && !skus.has(draft.code.trim()) && (
            <Alert tone="warning" className="mt-4">No pharmacy sells a product with this code, so patients won&apos;t be able to order it.</Alert>
          )}
          <label className="mt-4 flex items-center gap-2 text-sm text-text">
            <input type="checkbox" checked={draft.enabled} onChange={(event) => setDraft({ ...draft, enabled: event.target.checked })} className="size-4" />
            Clinicians can prescribe this
          </label>
          <div className="mt-4 max-w-md"><TextField label="Case reference" hint={caseHint} value={reference} maxLength={200} onChange={(event) => setReference(event.target.value)} /></div>
          <div className="mt-4 flex gap-2">
            <Button loading={busy} disabled={!valid || busy} onClick={() => void save()}>Save</Button>
            <Button variant="ghost" disabled={busy} onClick={() => { setDraft(null); setReference(""); }}>Cancel</Button>
          </div>
        </section>
      )}

      {!items && !error ? (
        <div className="grid place-items-center py-16"><Spinner label="Loading medicines" /></div>
      ) : items && items.length === 0 ? (
        <EmptyState title="No medicines yet" description="Add the medicines clinicians may prescribe." />
      ) : items ? (
        <div className="overflow-x-auto rounded-2xl bg-surface ring-1 ring-border">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border text-xs text-text-muted">
              <tr><th className="px-4 py-3 font-medium">Medicine</th><th className="px-4 py-3 font-medium">Product code</th><th className="px-4 py-3 font-medium">In a pharmacy</th><th className="px-4 py-3 font-medium">Status</th><th className="px-4 py-3 font-medium">Changed</th><th className="px-4 py-3" /></tr>
            </thead>
            <tbody className="divide-y divide-border">
              {items.map((item) => (
                <tr key={item.code}>
                  <td className="px-4 py-3"><p className="font-medium text-text">{item.name}</p><p className="text-text-muted">{item.strength}</p></td>
                  <td className="px-4 py-3 font-mono text-xs text-text">{item.code}</td>
                  <td className="px-4 py-3">{skus.has(item.code) ? <span className="inline-flex items-center gap-1 text-success-700"><CheckIcon className="size-4" />Yes</span> : <span className="text-text-muted">No</span>}</td>
                  <td className="px-4 py-3"><span className={cn(chip, item.enabled ? "bg-success-50 text-success-700" : "bg-surface-muted text-text-muted")}>{item.enabled ? "On" : "Off"}</span></td>
                  <td className="px-4 py-3 text-text-muted">{formatDateTime(item.updatedAt)}</td>
                  <td className="px-4 py-3 text-right"><Button size="sm" variant="secondary" onClick={() => { setDraft({ code: item.code, name: item.name, strength: item.strength, enabled: item.enabled, isNew: false }); setNotice(null); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Change</Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}
