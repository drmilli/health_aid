import type { Metadata } from "next";
import { CheckIcon, MinusIcon } from "@health-aid/ui/icons";
import { DemoGate, PageHeader, Panel, SampleNote, Table, Td, btn } from "@/components/kit";
import { roles } from "@/features/sample/data";

export const metadata: Metadata = { title: "Roles & access" };

const columns = [
  { key: "verification", label: "Verification" },
  { key: "users", label: "Users" },
  { key: "finance", label: "Finance & refunds" },
  { key: "content", label: "Content" },
  { key: "audit", label: "Audit logs" },
] as const;

export default function Page() {
  return (
    <DemoGate title="Roles & access" description="Role-based access control." todo="RBAC management with MFA enforcement.">
      <PageHeader title="Roles & access" description="Least-privilege roles. MFA is required for every staff account." actions={<button type="button" className={btn}>Invite staff</button>} />
      <Panel>
        <Table head={["Role", "Members", ...columns.map((column) => column.label)]} caption="Role permissions">
          {roles.map((row) => (
            <tr key={row.role}>
              <Td className="font-medium">{row.role}</Td>
              <Td>{row.members}</Td>
              {columns.map((column) => (
                <Td key={column.key}>{row.perms[column.key] ? <CheckIcon className="size-4 text-success-700" aria-label="Allowed" /> : <MinusIcon className="size-4 text-text-muted" aria-label="Not allowed" />}</Td>
              ))}
            </tr>
          ))}
        </Table>
        <p className="mt-4 text-xs text-text-muted">No staff role can read patient health records. Clinicians see records only with patient consent, and every access is logged.</p>
      </Panel>
      <SampleNote />
    </DemoGate>
  );
}
