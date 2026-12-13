import type { Metadata } from "next";
import { AdminOrdersScreen } from "./screen";

export const metadata: Metadata = { title: "Orders" };

export default function Page() {
  return <AdminOrdersScreen />;
}
