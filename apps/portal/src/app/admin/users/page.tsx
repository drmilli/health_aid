import type { Metadata } from "next";
import { DemoGate, PageHeader, SampleNote } from "@/components/kit";
import { UsersScreen } from "./users-screen";

export const metadata: Metadata = { title: "Users" };

export default function Page() {
  return (
    <DemoGate title="Users" description="User management." todo="User management with role-based access.">
      <PageHeader title="Users" description="Search accounts, manage roles and suspend access. Health data isn't visible here." />
      <UsersScreen />
      <SampleNote />
    </DemoGate>
  );
}
