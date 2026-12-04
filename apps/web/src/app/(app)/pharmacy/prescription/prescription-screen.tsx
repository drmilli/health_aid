"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert } from "@health-aid/ui";
import { FileIcon, ShieldCheck, UploadIcon } from "@/components/app/icons";
import { Body, ChoiceChips, Field, Panel, Screen, StickyAction, inputClass, primaryButton } from "@/components/app/kit";
import { ScreenHeader } from "@/components/app/screen-header";
import { useStore } from "@/features/commerce/store-provider";

export function PrescriptionScreen() {
  const router = useRouter();
  const { placeOrder } = useStore();
  const [file, setFile] = useState<File | null>(null);
  const [fulfilment, setFulfilment] = useState<"delivery" | "pickup">("delivery");
  const [notes, setNotes] = useState("");

  function submit() {
    // The file stays in the browser: nothing is uploaded in the preview.
    const order = placeOrder({ lines: [{ productId: "m5", qty: 1 }], fulfilment, status: "pharmacist_review", totalKobo: 0 });
    router.push(`/orders/${order.id}?placed=1`);
  }

  return (
    <Screen className="pb-36">
      <ScreenHeader title="Upload prescription" backHref="/pharmacy" />
      <Body>
        <Panel>
          <label className="flex cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed border-brand-200 bg-brand-50/50 px-6 py-10 text-center hover:bg-brand-50">
            <span className="grid size-14 place-items-center rounded-2xl bg-white text-brand-600 shadow-sm">{file ? <FileIcon className="size-7" /> : <UploadIcon className="size-7" />}</span>
            <span className="mt-4 font-semibold text-brand-900">{file ? file.name : "Take a photo or choose a file"}</span>
            <span className="mt-1 text-sm text-text-muted">{file ? "Tap to choose a different file" : "JPG, PNG or PDF. Make sure the doctor's name, date and signature are visible."}</span>
            <input type="file" accept="image/*,application/pdf" capture="environment" className="sr-only" onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
          </label>
        </Panel>
        <Panel title="How it works">
          <ol className="space-y-3 text-sm">
            {["A licensed pharmacist checks your prescription.", "They price your medicines and may suggest substitutes. You approve before paying.", "Pay, then choose delivery or pickup. Refill reminders are set for repeat prescriptions."].map((step, index) => (
              <li key={step} className="flex gap-3"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-600 text-xs font-semibold text-white">{index + 1}</span>{step}</li>
            ))}
          </ol>
        </Panel>
        <Panel title="Delivery">
          <ChoiceChips name="fulfilment" value={fulfilment} onChange={setFulfilment} options={[{ value: "delivery", label: "Home delivery" }, { value: "pickup", label: "Pickup" }]} />
          <div className="mt-4">
            <Field label="Notes for the pharmacist (optional)">
              <textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={3} className={`${inputClass} h-auto py-3`} placeholder="For example, brand preferences" />
            </Field>
          </div>
        </Panel>
        <p className="flex items-center gap-2 text-xs text-text-muted"><ShieldCheck className="size-4 text-success-700" />Only the pharmacist handling your order can see this prescription.</p>
        <Alert tone="warning" title="Preview">Nothing is uploaded. Submitting creates a sample order in this session.</Alert>
      </Body>
      <StickyAction>
        <button type="button" disabled={!file} onClick={submit} className={primaryButton}>Send to pharmacist</button>
      </StickyAction>
    </Screen>
  );
}
