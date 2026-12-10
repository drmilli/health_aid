import type { Metadata } from "next";
import { OrdersScreen } from "../orders-screen";

export const metadata: Metadata = { title: "Order" };

/** The orders list with this order opened (used after placing or paying for an order). */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <OrdersScreen openId={id} />;
}
