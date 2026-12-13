"use client";

import { useState, type FormEvent } from "react";
import type { EquipmentInput, MedicineInput, PartnerEquipment, PartnerMedicine } from "@health-aid/types";
import { Alert, Button, PageHeader, cn, formatNaira } from "@health-aid/ui";
import { field, fieldLabel } from "@/features/admin/admin";
import { Empty, Loaded, PartnerScope, Pill, Stat, useLoad } from "@/features/workspace/workspace";
import { api } from "@/lib/api";
import { apiErrorMessage } from "@/lib/api-errors";

const kobo = (naira: string) => Math.round(Number(naira.replace(/[,\s₦]/g, "")) * 100);
const naira = (minor: number) => String(minor / 100);
const saveError = (e: unknown) =>
  apiErrorMessage(e, {
    FORBIDDEN: "Adding or changing products needs a partner manager or vendor account for this organisation.",
    CONFLICT: "That product code is already used, or the product changed in the meantime. Reload and try again.",
    INVALID_REQUEST: "Check the details: prices must be at least ₦0.01 and stock a whole number.",
  });

function Input({ label, ...props }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className={fieldLabel}>{label}</span>
      <input className={field} {...props} />
    </label>
  );
}
function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} /> {label}</label>;
}

function MedicineForm({ org, item, onDone }: { org: string; item?: PartnerMedicine; onDone: () => void }) {
  const [f, setF] = useState({
    sku: item?.sku ?? "", name: item?.name ?? "", strength: item?.strength ?? "", price: item ? naira(item.priceMinor) : "", stock: String(item?.stock ?? 0),
    prescriptionRequired: item?.prescriptionRequired ?? false, restricted: item?.restricted ?? false, coldChain: item?.coldChain ?? false, active: item?.active ?? true,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof f) => (v: string | boolean) => setF((x) => ({ ...x, [k]: v }));
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const body: MedicineInput = {
      sku: f.sku.trim(), name: f.name.trim(), strength: f.strength.trim(), priceMinor: kobo(f.price), stock: Number(f.stock),
      prescriptionRequired: f.prescriptionRequired, restricted: f.restricted, coldChain: f.coldChain, active: f.active, ...(item ? { version: item.version } : {}),
    };
    try {
      await api.workspace.partner.saveMedicine(org, body, item?.id);
      onDone();
    } catch (caught) {
      setError(saveError(caught));
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className="space-y-3 rounded-2xl bg-surface-muted p-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Input label="Product code" value={f.sku} onChange={(e) => set("sku")(e.target.value)} required maxLength={60} />
        <Input label="Name" value={f.name} onChange={(e) => set("name")(e.target.value)} required maxLength={160} />
        <Input label="Strength" value={f.strength} onChange={(e) => set("strength")(e.target.value)} placeholder="500 mg" required maxLength={100} />
        <Input label="Price (₦)" value={f.price} onChange={(e) => set("price")(e.target.value)} inputMode="decimal" required />
        <Input label="In stock" value={f.stock} onChange={(e) => set("stock")(e.target.value)} inputMode="numeric" required />
      </div>
      <div className="flex flex-wrap gap-4">
        <Check label="Needs a prescription" checked={f.prescriptionRequired} onChange={set("prescriptionRequired")} />
        <Check label="Restricted medicine" checked={f.restricted} onChange={set("restricted")} />
        <Check label="Keep cold" checked={f.coldChain} onChange={set("coldChain")} />
        <Check label="Show to patients" checked={f.active} onChange={set("active")} />
      </div>
      {error && <Alert tone="danger" title="Couldn't save">{error}</Alert>}
      <Button type="submit" size="sm" disabled={busy}>{item ? "Save changes" : "Add medicine"}</Button>
    </form>
  );
}

function EquipmentForm({ org, item, onDone }: { org: string; item?: PartnerEquipment; onDone: () => void }) {
  const [f, setF] = useState({
    sku: item?.sku ?? "", name: item?.name ?? "", category: item?.category ?? "other", price: item ? naira(item.priceMinor) : "", rental: item ? naira(item.rentalDailyMinor) : "0",
    deposit: item ? naira(item.depositMinor) : "0", stock: String(item?.stock ?? 0), warranty: String(item?.warrantyMonths ?? 12), certificationReference: item?.certificationReference ?? "",
    usageGuide: item?.usageGuide ?? "", returnsPolicy: item?.returnsPolicy ?? "", installationAvailable: item?.installationAvailable ?? false, active: item?.active ?? true,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof f) => (v: string | boolean) => setF((x) => ({ ...x, [k]: v }));
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const body: EquipmentInput = {
      sku: f.sku.trim(), name: f.name.trim(), category: f.category, specifications: item?.specifications ?? {}, certificationReference: f.certificationReference.trim(),
      warrantyMonths: Number(f.warranty), usageGuide: f.usageGuide.trim(), returnsPolicy: f.returnsPolicy.trim(), priceMinor: kobo(f.price), rentalDailyMinor: kobo(f.rental || "0"),
      depositMinor: kobo(f.deposit || "0"), stock: Number(f.stock), installationAvailable: f.installationAvailable, active: f.active, ...(item ? { version: item.version } : {}),
    };
    try {
      await api.workspace.partner.saveEquipment(org, body, item?.id);
      onDone();
    } catch (caught) {
      setError(saveError(caught));
    } finally {
      setBusy(false);
    }
  }
  const categories = ["mobility", "monitoring", "respiratory", "beds_furniture", "consumables", "hygiene_supplies", "mother_baby", "other"];
  return (
    <form onSubmit={submit} className="space-y-3 rounded-2xl bg-surface-muted p-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Input label="Product code" value={f.sku} onChange={(e) => set("sku")(e.target.value)} required />
        <Input label="Name" value={f.name} onChange={(e) => set("name")(e.target.value)} required />
        <label className="block"><span className={fieldLabel}>Category</span>
          <select className={field} value={f.category} onChange={(e) => set("category")(e.target.value)}>{categories.map((c) => <option key={c} value={c}>{c.replace("_", " & ")}</option>)}</select>
        </label>
        <Input label="Certification reference" value={f.certificationReference} onChange={(e) => set("certificationReference")(e.target.value)} placeholder="e.g. NAFDAC or SON number" required />
        <Input label="Price to buy (₦)" value={f.price} onChange={(e) => set("price")(e.target.value)} inputMode="decimal" required />
        <Input label="Rent per day (₦, 0 = not for rent)" value={f.rental} onChange={(e) => set("rental")(e.target.value)} inputMode="decimal" />
        <Input label="Rental deposit (₦)" value={f.deposit} onChange={(e) => set("deposit")(e.target.value)} inputMode="decimal" />
        <Input label="In stock" value={f.stock} onChange={(e) => set("stock")(e.target.value)} inputMode="numeric" required />
        <Input label="Warranty (months)" value={f.warranty} onChange={(e) => set("warranty")(e.target.value)} inputMode="numeric" required />
      </div>
      <label className="block"><span className={fieldLabel}>How to use it</span><textarea className={cn(field, "h-20 py-2")} value={f.usageGuide} onChange={(e) => set("usageGuide")(e.target.value)} required /></label>
      <label className="block"><span className={fieldLabel}>Returns policy</span><textarea className={cn(field, "h-16 py-2")} value={f.returnsPolicy} onChange={(e) => set("returnsPolicy")(e.target.value)} required /></label>
      <div className="flex flex-wrap gap-4">
        <Check label="We can install it" checked={f.installationAvailable} onChange={set("installationAvailable")} />
        <Check label="Show to patients (after Health Aid approves it)" checked={f.active} onChange={set("active")} />
      </div>
      {error && <Alert tone="danger" title="Couldn't save">{error}</Alert>}
      <Button type="submit" size="sm" disabled={busy}>{item ? "Save changes" : "Add equipment"}</Button>
    </form>
  );
}

function Lists({ org }: { org: string }) {
  const state = useLoad(() => api.workspace.partner.inventory(org), [org]);
  const [editing, setEditing] = useState<string | null>(null);
  const done = () => {
    setEditing(null);
    state.reload();
  };
  return (
    <Loaded state={state}>
      {({ medicines, equipment }) => (
        <div className="space-y-8">
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat label="Medicines" value={medicines.length} tone={0} />
            <Stat label="Equipment" value={equipment.length} tone={1} />
            <Stat label="Out of stock" value={[...medicines, ...equipment].filter((p) => p.stock === 0).length} tone={4} />
          </div>
          <section className="space-y-3">
            <div className="flex items-center justify-between"><h2 className="text-lg font-semibold">Medicines</h2><Button size="sm" variant="secondary" onClick={() => setEditing(editing === "new-med" ? null : "new-med")}>Add medicine</Button></div>
            {editing === "new-med" && <MedicineForm org={org} onDone={done} />}
            {medicines.length === 0 ? <Empty title="No medicines" description="Pharmacies add their medicines here." /> : (
              <ul className="divide-y divide-border overflow-hidden rounded-2xl bg-surface ring-1 ring-border">
                {medicines.map((m) => (
                  <li key={m.id} className="space-y-2 p-3">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="font-semibold">{m.name}</span><span className="text-text-muted">{m.strength} · {m.sku}</span>
                      {m.prescriptionRequired && <Pill tone="bg-peach-200/70 text-text">Prescription</Pill>}
                      {!m.active && <Pill>Hidden</Pill>}
                      {m.stock === 0 && <Pill tone="bg-danger-50 text-danger-600">Out of stock</Pill>}
                      <span className="ml-auto tabular-nums">{formatNaira(m.priceMinor)} · {m.stock} left</span>
                      <Button size="sm" variant="ghost" onClick={() => setEditing(editing === m.id ? null : m.id)}>Edit</Button>
                    </div>
                    {editing === m.id && <MedicineForm org={org} item={m} onDone={done} />}
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className="space-y-3">
            <div className="flex items-center justify-between"><h2 className="text-lg font-semibold">Equipment & consumables</h2><Button size="sm" variant="secondary" onClick={() => setEditing(editing === "new-eq" ? null : "new-eq")}>Add equipment</Button></div>
            {editing === "new-eq" && <EquipmentForm org={org} onDone={done} />}
            {equipment.length === 0 ? <Empty title="No equipment" description="Equipment shops add products here. Health Aid checks each one before patients can see it." /> : (
              <ul className="divide-y divide-border overflow-hidden rounded-2xl bg-surface ring-1 ring-border">
                {equipment.map((m) => (
                  <li key={m.id} className="space-y-2 p-3">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="font-semibold">{m.name}</span><span className="text-text-muted">{m.sku}</span>
                      {m.complianceApproved ? <Pill tone="bg-success-50 text-success-700">Approved</Pill> : <Pill tone="bg-warning-50 text-warning-700">Waiting for approval</Pill>}
                      {m.rentalDailyMinor > 0 && <Pill tone="bg-sky-100 text-sky-800">For rent</Pill>}
                      {!m.active && <Pill>Hidden</Pill>}
                      <span className="ml-auto tabular-nums">{formatNaira(m.priceMinor)} · {m.stock} left</span>
                      <Button size="sm" variant="ghost" onClick={() => setEditing(editing === m.id ? null : m.id)}>Edit</Button>
                    </div>
                    {editing === m.id && <EquipmentForm org={org} item={m} onDone={done} />}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </Loaded>
  );
}

export function InventoryScreen() {
  return (
    <div>
      <PageHeader title="Inventory" description="Your medicines and equipment: prices, stock, and whether patients can see them." />
      <PartnerScope>{(org) => <Lists org={org.id} />}</PartnerScope>
    </div>
  );
}
