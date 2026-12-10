import type { Metadata } from "next";
import { VisitScreen } from "./visit-screen";

export const metadata: Metadata = { title: "Online visit" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <VisitScreen id={id} />;
}
