import { redirect } from "next/navigation";

// Visit summaries live in health records once the clinician has reviewed them.
export default function Page() {
  redirect("/records");
}
