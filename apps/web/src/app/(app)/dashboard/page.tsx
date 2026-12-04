import type { Metadata } from "next";
import { listProviders } from "@/features/providers/api";
import type { Provider } from "@/features/providers/types";
import { DashboardScreen } from "./dashboard-screen";

export const metadata: Metadata = { title: "Home" };

export default async function Page() {
  let providers: Provider[] = [];
  let failed = false;
  try {
    providers = (await listProviders()).slice(0, 6);
  } catch {
    failed = true;
  }
  return <DashboardScreen providers={providers} providersFailed={failed} />;
}
