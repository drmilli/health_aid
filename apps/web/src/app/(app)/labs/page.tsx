import type { Metadata } from "next";
import { LabsScreen } from "./labs-screen";

export const metadata: Metadata = { title: "Labs & imaging" };

export default async function Page({ searchParams }: { searchParams: Promise<{ ordered?: string }> }) {
  const { ordered } = await searchParams;
  return <LabsScreen orderedId={ordered} />;
}
