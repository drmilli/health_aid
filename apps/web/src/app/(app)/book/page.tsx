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
  const valid = availability.some((day) => day.date === date && day.times.some((slot) => slot.time === time && slot.available));
  if (!valid) notFound();
  return <CheckoutScreen provider={provider} date={date} time={time} />;
}
