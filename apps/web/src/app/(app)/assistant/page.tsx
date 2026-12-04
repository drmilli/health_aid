import type { Metadata } from "next";
import { AssistantScreen } from "./assistant-screen";

export const metadata: Metadata = { title: "AI assistant" };

export default function Page() {
  return <AssistantScreen />;
}
