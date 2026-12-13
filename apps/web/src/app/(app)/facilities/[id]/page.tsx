import type { Metadata } from "next";
import { FacilityScreen } from "../facilities-screen";

export const metadata: Metadata = { title: "Facility" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <FacilityScreen id={id} />;
}
