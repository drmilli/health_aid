"use client";

import { useState } from "react";
import type { PartnerOrderRow } from "@health-aid/types";
import { Alert, Button, PageHeader, cn, formatNaira } from "@health-aid/ui";
import { field } from "@/features/admin/admin";
import { Empty, Loaded, PartnerScope, Pill, stateText, stateTone, useLoad, when } from "@/features/workspace/workspace";
import { api } from "@/lib/api";
import { apiErrorMessage } from "@/lib/api-errors";

type Kind = "pharmacy" | "equipment";
type Action = { label: string; run: (ref: string) => Promise<unknown>; danger?: boolean };

function actions(kind: Kind, org: string, o: PartnerOrderRow): Action[] {
  const p = api.workspace.partner;
  const v = { version: o.version };
  if (kind === "pharmacy") {
    const t = (action: "cancel" | "ready" | "dispatch" | "complete") => (ref: string) => p.pharmacyTransition(org, o.id, { ...v, action, evidenceReference: ref });
    return (
      {
        submitted: [
          { label: "Checks done: verify", run: (ref: string) => p.pharmacyReview(org, o.id, { ...v, action: "verify", evidenceReference: ref }) },
          { label: "Reject", danger: true, run: (ref: string) => p.pharmacyReview(org, o.id, { ...v, action: "reject", evidenceReference: ref }) },
        ],
        verified: [{ label: o.mode === "delivery" ? "Packed and ready" : "Ready for pickup", run: t("ready") }, { label: "Cancel", danger: true, run: t("cancel") }],
        ready: o.mode === "delivery" ? [{ label: "Sent out", run: t("dispatch") }] : [{ label: "Collected", run: t("complete") }],
        dispatched: [{ label: "Delivered", run: t("complete") }],
      } as Record<string, Action[]>
    )[o.state] ?? [];
  }
  const t = (action: "cancel" | "dispatch" | "deliver" | "install" | "receive_return") => (ref: string) => p.equipmentTransition(org, o.id, { ...v, action, evidenceReference: ref });
  return (
    {
      paid: [{ label: "Sent out", run: t("dispatch") }, { label: "Cancel", danger: true, run: t("cancel") }],
      dispatched: [{ label: "Delivered", run: t("deliver") }],
      delivered: [{ label: "Installed", run: t("install") }],
      return_requested: [{ label: "Return received", run: t("receive_return") }],
    } as Record<string, Action[]>
  )[o.state] ?? [];
}

function Row({ kind, org, order, onDone }: { kind: Kind; org: string; order: PartnerOrderRow; onDone: () => void }) {
  const [ref, setRef] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const list = actions(kind, org, order);
  async function go(a: Action) {
    setBusy(true);
    setError(null);
    try {
      await a.run(ref.trim());
      setRef("");
      onDone();
    } catch (caught) {
      setError(apiErrorMessage(caught, { CONFLICT: "This order changed in the meantime. It has been reloaded." }));
      onDone();
    } finally {
      setBusy(false);
    }
  }
  return (
    <li className="space-y-2 p-4">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="font-semibold">{order.product_name ?? (kind === "pharmacy" ? "Medicine order" : "Equipment order")}</span>
        {order.quantity && <span className="text-text-muted">× {order.quantity}</span>}
        <Pill>{order.mode === "rental" ? `Rental, ${order.rental_days} days` : order.mode === "delivery" ? "Delivery" : order.mode === "pickup" ? "Pickup" : "Purchase"}</Pill>
        <Pill tone={stateTone(order.state)}>{stateText(order.state)}</Pill>
        <span className="ml-auto font-semibold tabular-nums">{formatNaira(order.total_minor)}</span>
      </div>
      <p className="text-xs text-text-muted">Ordered {when(order.created_at)}</p>
      {list.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <input className={cn(field, "h-9 max-w-xs")} value={ref} onChange={(e) => setRef(e.target.value)} placeholder="Reference, e.g. invoice or waybill no." aria-label="Reference" />
          {list.map((a) => (
            <Button key={a.label} size="sm" variant={a.danger ? "ghost" : "primary"} disabled={busy || ref.trim().length < 3} onClick={() => void go(a)}>{a.label}</Button>
          ))}
        </div>
      )}
      {error && <Alert tone="danger" title="Couldn't update the order">{error}</Alert>}
    </li>
  );
}

function List({ org, kind }: { org: string; kind: Kind }) {
  const state = useLoad(() => (kind === "pharmacy" ? api.workspace.partner.pharmacyOrders(org) : api.workspace.partner.equipmentOrders(org)), [org, kind]);
  return (
    <Loaded state={state}>
      {({ items }) =>
        items.length === 0 ? (
          <Empty title="No orders yet" description="New orders from patients will appear here." />
        ) : (
          <ul className="divide-y divide-border overflow-hidden rounded-2xl bg-surface ring-1 ring-border">
            {items.map((o) => <Row key={o.id} kind={kind} org={org} order={o} onDone={state.reload} />)}
          </ul>
        )
      }
    </Loaded>
  );
}

export function OrdersScreen() {
  const [kind, setKind] = useState<Kind>("pharmacy");
  return (
    <div>
      <PageHeader title="Orders" description="Move each order along as you pack, send and deliver it. Each step needs your own reference, such as an invoice or waybill number." />
      <PartnerScope>
        {(org) => (
          <div className="space-y-4">
            <div className="flex gap-2">
              {(["pharmacy", "equipment"] as const).map((k) => (
                <button key={k} type="button" onClick={() => setKind(k)} className={cn("rounded-full px-4 py-2 text-sm font-semibold", kind === k ? "bg-brand-900 text-white" : "bg-surface ring-1 ring-border")}>
                  {k === "pharmacy" ? "Medicines" : "Equipment"}
                </button>
              ))}
            </div>
            <List org={org.id} kind={kind} />
          </div>
        )}
      </PartnerScope>
    </div>
  );
}
