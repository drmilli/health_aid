import type { Metadata } from "next";
import { EquipmentScreen } from "./equipment-screen";

export const metadata: Metadata = { title: "Medical equipment & supplies" };

export default function Page() {
  return <EquipmentScreen />;
}
