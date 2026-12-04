import type { Metadata } from "next";
import { SupportScreen } from "./support-screen";

export const metadata: Metadata = { title: "Help & support" };

export default async function Page({ searchParams }: { searchParams: Promise<{ topic?: string }> }) {
  const { topic } = await searchParams;
  return <SupportScreen topic={topic ?? null} />;
}
