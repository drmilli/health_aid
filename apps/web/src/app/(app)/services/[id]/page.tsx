import { redirect } from "next/navigation";

// Services are booked from the clinician's page; search finds them.
export default function Page() {
  redirect("/search");
}
