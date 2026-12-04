"use client";

import { useState } from "react";
import { PlusIcon } from "@health-aid/ui/icons";
import { Badge, Field, Panel, Table, Td, btn, btnGhost, btnSecondary, input } from "@/components/kit";
import { naira, partnerServices } from "@/features/sample/data";

type Service = (typeof partnerServices)[number];

export function ServicesScreen() {
  const [items, setItems] = useState<Service[]>(partnerServices);
  const [editing, setEditing] = useState<string | null>(null);
  const [price, setPrice] = useState("");
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState({ name: "", category: "Lab test", price: "", prep: "" });

  return (
    <div className="space-y-6">
      <Panel title={`${items.length} services`} action={<button type="button" onClick={() => setAdding((value) => !value)} className={btn}><PlusIcon className="size-4" />Add service</button>}>
        {adding && (
          <form className="mb-5 grid gap-3 rounded-xl bg-surface-muted p-4 md:grid-cols-4" onSubmit={(event) => { event.preventDefault(); if (!draft.name || !Number(draft.price)) return; setItems((current) => [...current, { id: crypto.randomUUID(), name: draft.name, category: draft.category, priceKobo: Number(draft.price) * 100, homeFeeKobo: null, turnaround: "—", active: false, bookings30d: 0 }]); setAdding(false); setDraft({ name: "", category: "Lab test", price: "", prep: "" }); }}>
            <Field label="Name"><input className={input} value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} /></Field>
            <Field label="Category"><select className={input} value={draft.category} onChange={(event) => setDraft({ ...draft, category: event.target.value })}><option>Lab test</option><option>Package</option><option>Imaging</option><option>Vaccination</option></select></Field>
            <Field label="Price (₦)"><input className={input} inputMode="numeric" value={draft.price} onChange={(event) => setDraft({ ...draft, price: event.target.value.replace(/\D/g, "") })} /></Field>
            <Field label="Preparation instructions"><input className={input} value={draft.prep} onChange={(event) => setDraft({ ...draft, prep: event.target.value })} /></Field>
            <div className="flex gap-2 md:col-span-4"><button type="submit" className={btn}>Save as draft</button><button type="button" onClick={() => setAdding(false)} className={btnSecondary}>Cancel</button></div>
            <p className="text-xs text-text-muted md:col-span-4">New services are reviewed by Health Aid before going live.</p>
          </form>
        )}
        <Table head={["Service", "Category", "Price", "Home collection", "Turnaround", "Bookings (30d)", "Status", ""]} caption="Services and prices">
          {items.map((service) => (
            <tr key={service.id}>
              <Td className="font-medium">{service.name}</Td>
              <Td>{service.category}</Td>
              <Td>
                {editing === service.id ? (
                  <form className="flex gap-1" onSubmit={(event) => { event.preventDefault(); setItems((current) => current.map((item) => (item.id === service.id ? { ...item, priceKobo: Number(price) * 100 } : item))); setEditing(null); }}>
                    <input autoFocus aria-label="Price in naira" className={`${input} h-8 w-24`} value={price} onChange={(event) => setPrice(event.target.value.replace(/\D/g, ""))} />
                    <button type="submit" className={btnGhost}>Save</button>
                  </form>
                ) : naira(service.priceKobo)}
              </Td>
              <Td>{service.homeFeeKobo ? `+${naira(service.homeFeeKobo)}` : "—"}</Td>
              <Td>{service.turnaround}</Td>
              <Td>{service.bookings30d}</Td>
              <Td><Badge tone={service.active ? "success" : "muted"}>{service.active ? "Live" : "Draft"}</Badge></Td>
              <Td className="text-right">
                <button type="button" onClick={() => { setEditing(service.id); setPrice(String(service.priceKobo / 100)); }} className={btnGhost}>Edit price</button>
                <button type="button" onClick={() => setItems((current) => current.map((item) => (item.id === service.id ? { ...item, active: !item.active } : item)))} className={btnGhost}>{service.active ? "Pause" : "Publish"}</button>
              </Td>
            </tr>
          ))}
        </Table>
      </Panel>
    </div>
  );
}
