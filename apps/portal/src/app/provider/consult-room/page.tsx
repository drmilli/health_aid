import type { Metadata } from "next";
import { DemoGate } from "@/components/kit";
import { ConsultRoom } from "./consult-room";

export const metadata: Metadata = { title: "Consult room" };

export default function Page() {
  return (
    <DemoGate title="Consult room" description="Video, audio and chat consultations with clinical tools." todo="Consult room with a certified WebRTC provider.">
      <ConsultRoom />
    </DemoGate>
  );
}
