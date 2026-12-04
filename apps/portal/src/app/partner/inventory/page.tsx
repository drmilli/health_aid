import type { Metadata } from "next";
import { RefreshIcon } from "@health-aid/ui/icons";
import { Badge, DemoGate, PageHeader, Panel, SampleNote, Table, Td, btnSecondary } from "@/components/kit";
import { inventory } from "@/features/sample/data";

export const metadata: Metadata = { title: "Inventory" };

export default function Page() {
  return (
    <DemoGate title="Inventory" description="Stock levels and sync." todo="Inventory sync for pharmacies and vendors.">
      <PageHeader title="Inventory" description="Stock syncs from your system every 15 minutes, or update it here. Out-of-stock items are hidden from patients." actions={<button type="button" className={btnSecondary}><RefreshIcon className="size-4" />Sync now</button>} />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Panel><p className="text-sm text-text-muted">Last sync</p><p className="mt-1 text-xl font-semibold text-brand-900">6 minutes ago</p><p className="text-xs text-success-700">Connected · sample integration</p></Panel>
        <Panel><p className="text-sm text-text-muted">Low or out of stock</p><p className="mt-1 text-xl font-semibold text-amber-700">{inventory.filter((item) => item.stock <= item.reorder).length} items</p></Panel>
        <Panel><p className="text-sm text-text-muted">Regulated items</p><p className="mt-1 text-xl font-semibold text-brand-900">{inventory.filter((item) => item.coldChain || item.controlled).length} items</p><p className="text-xs text-text-muted">Cold chain or controlled</p></Panel>
      </div>
      <Panel>
        <Table head={["SKU", "Product", "In stock", "Reorder at", "Handling", "Status"]} caption="Inventory">
          {inventory.map((item) => (
            <tr key={item.sku}>
              <Td className="font-mono text-xs">{item.sku}</Td>
              <Td className="font-medium">{item.name}</Td>
              <Td>{item.stock}</Td>
              <Td>{item.reorder}</Td>
              <Td>{item.coldChain ? <Badge tone="brand">Cold chain</Badge> : item.controlled ? <Badge tone="danger">Controlled · register required</Badge> : "—"}</Td>
              <Td>{item.stock === 0 ? <Badge tone="danger">Out of stock</Badge> : item.stock <= item.reorder ? <Badge tone="warning">Low</Badge> : <Badge tone="success">OK</Badge>}</Td>
            </tr>
          ))}
        </Table>
      </Panel>
      <SampleNote />
    </DemoGate>
  );
}
