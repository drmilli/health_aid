import type { Metadata } from "next";
import { HygieneQueueScreen } from "./hygiene-screen";

export const metadata: Metadata = { title: "Fumigation & hygiene requests" };

export default function Page() {
  return <HygieneQueueScreen />;
}
