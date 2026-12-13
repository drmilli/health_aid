import type { Metadata } from "next";
import { CalendarScreen } from "./screen";

export const metadata: Metadata = { title: "Availability" };

export default function Page() {
  return <CalendarScreen />;
}
