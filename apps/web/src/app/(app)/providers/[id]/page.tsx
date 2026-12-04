import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAvailability, getProvider } from "@/features/providers/api";
import { ProviderScreen } from "./provider-screen";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const provider = await getProvider((await params).id);
  return { title: provider?.name ?? "Provider" };
}

export default async function ProviderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const provider = await getProvider(id);
  if (!provider) notFound();
  const availability = await getAvailability(provider);
  return <ProviderScreen provider={provider} availability={availability} />;
}
