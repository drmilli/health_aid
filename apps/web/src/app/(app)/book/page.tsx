import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAvailability, getProvider } from "@/features/providers/api";
import { CheckoutScreen } from "./checkout-screen";

export const metadata: Metadata = { title: "Confirm booking" };

export default async function BookPage({
  searchParams,
}: {
  searchParams: Promise<{ provider?: string; date?: string; time?: string }>;
}) {
  const { provider: providerId = "", date = "", time = "" } = await searchParams;
  const provider = await getProvider(providerId);
  if (!provider) notFound();
  if (provider.feeKobo === null) notFound();
  const availability = await getAvailability(provider);
  const slot = availability.find((day) => day.date === date)?.times.find((item) => item.time === time && item.available);
  if (!slot) notFound();
  return <CheckoutScreen provider={provider} date={date} time={time} slotId={slot.slotId} />;
}
