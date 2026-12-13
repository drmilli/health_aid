import type { Metadata } from "next";
import { ServicesScreen } from "./screen";

export const metadata: Metadata = { title: "Services & prices" };

export default function Page() {
  return <ServicesScreen />;
}
