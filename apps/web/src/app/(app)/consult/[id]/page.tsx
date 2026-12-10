import type { Metadata } from "next";
import { ConsultScreen } from "./consult-screen";

export const metadata: Metadata = { title: "Online visit" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ConsultScreen bookingId={id} />;
}
