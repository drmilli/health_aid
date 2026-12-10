import type { Metadata } from "next";
import { LabBookScreen } from "./lab-book-screen";

export const metadata: Metadata = { title: "Book a test" };

export default async function Page({ searchParams }: { searchParams: Promise<{ service?: string }> }) {
  const { service = "" } = await searchParams;
  return <LabBookScreen key={service} serviceId={service} />;
}
