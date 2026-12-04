"use client";

import { useState } from "react";
import { cn } from "@health-aid/ui";
import { AlertIcon, CameraIcon, ChatIcon, CheckIcon, MicIcon, PhoneOffIcon, ShieldCheck } from "@health-aid/ui/icons";
import { Badge, Field, Panel, btn, btnSecondary, input } from "@/components/kit";
import { licence, prescribingWarnings } from "@/features/sample/prescribing";

type Tab = "notes" | "prescription" | "orders" | "referral" | "followup";
const tabs: { value: Tab; label: string }[] = [
  { value: "notes", label: "Notes" },
  { value: "prescription", label: "E-prescription" },
  { value: "orders", label: "Lab & imaging" },
  { value: "referral", label: "Referral" },
  { value: "followup", label: "Follow-up & plan" },
];
const patient = { name: "Tunde S.", age: 41, reason: "Cough for a week", allergies: ["Penicillin"], conditions: [] as string[], meds: ["None reported"] };

export function ConsultRoom() {
  const [tab, setTab] = useState<Tab>("notes");
  const [drug, setDrug] = useState("");
  const [rx, setRx] = useState<{ drug: string; instructions: string }[]>([]);
  const [instructions, setInstructions] = useState("");
  const [tests, setTests] = useState<string[]>([]);
  const [signed, setSigned] = useState(false);
  const warnings = drug ? prescribingWarnings(drug, patient.allergies) : [];
  const blocked = warnings.some((item) => item.block);

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <div className="space-y-4">
        <div className="relative aspect-video overflow-hidden rounded-2xl bg-[#0b1f2e]">
          <div className="grid h-full place-items-center text-center text-white/80">
            <div>
              <span className="mx-auto grid size-24 place-items-center rounded-full bg-white/10 text-2xl font-semibold text-white">TS</span>
              <p className="mt-3 text-sm">Patient video appears here</p>
            </div>
          </div>
          <div className="absolute bottom-4 right-4 grid h-24 w-36 place-items-center overflow-hidden rounded-xl bg-brand-800 ring-2 ring-white/20">
            <span className="text-sm font-semibold text-white">AO</span>
            <span className="absolute bottom-1 left-2 text-[11px] text-white/80">You</span>
          </div>
          <span className="absolute left-4 top-4 rounded-full bg-black/40 px-3 py-1 text-xs text-white">Preview · Recording off</span>
          <div className="absolute inset-x-0 bottom-4 flex justify-center gap-2">
            {[MicIcon, CameraIcon, ChatIcon].map((Icon, index) => <button key={index} type="button" aria-label={["Microphone", "Camera", "Chat"][index]} className="grid size-11 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25"><Icon className="size-5" /></button>)}
            <button type="button" aria-label="End consultation" className="grid size-11 place-items-center rounded-full bg-red-500 text-white"><PhoneOffIcon className="size-5" /></button>
          </div>
        </div>
        <Panel title="Patient" action={<Badge tone="success"><ShieldCheck className="size-3" />Shared with consent</Badge>}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><p className="text-lg font-semibold text-brand-900">{patient.name}, {patient.age}</p><p className="text-sm text-text-muted">Audio · booked 10:00</p></div>
            <div className="rounded-xl bg-amber-50 p-3 text-sm"><p className="text-xs font-medium text-amber-800">Reason for visit (intake)</p><p className="text-amber-900">{patient.reason}</p></div>
            <div><p className="text-xs font-medium text-text-muted">Allergies</p><div className="mt-1 flex gap-1">{patient.allergies.map((item) => <Badge key={item} tone="danger">{item}</Badge>)}</div></div>
            <div><p className="text-xs font-medium text-text-muted">Ongoing conditions</p><p className="text-sm">{patient.conditions.length ? patient.conditions.join(", ") : "None recorded"}</p></div>
          </div>
          <p className="mt-4 text-xs text-text-muted">Access is limited to this consultation and logged. Private-care records are hidden unless the patient shares them.</p>
        </Panel>
      </div>

      <Panel padded={false}>
        <div role="tablist" aria-label="Clinical tools" className="no-scrollbar flex gap-1 overflow-x-auto border-b border-border px-3 pt-3">
          {tabs.map((item) => (
            <button key={item.value} type="button" role="tab" aria-selected={tab === item.value} onClick={() => setTab(item.value)} className={cn("whitespace-nowrap border-b-2 px-3 pb-2.5 text-sm font-medium", tab === item.value ? "border-brand-600 text-brand-700" : "border-transparent text-text-muted hover:text-text")}>{item.label}</button>
          ))}
        </div>
        <div className="space-y-4 p-5">
          {tab === "notes" && (
            <>
              <Field label="Clinical notes (private to clinicians)"><textarea rows={6} className={`${input} h-auto py-2`} placeholder="History, examination, assessment" /></Field>
              <Field label="Summary for the patient" hint="Plain language. Sent to the patient's records after you sign."><textarea rows={4} className={`${input} h-auto py-2`} /></Field>
            </>
          )}
          {tab === "prescription" && (
            <>
              <p className="rounded-xl bg-surface-muted p-3 text-xs text-text-muted">Prescribing as <span className="font-medium text-text">{licence.holder}</span> · {licence.scope} · licence {licence.number}</p>
              <Field label="Medicine"><input className={input} value={drug} onChange={(event) => setDrug(event.target.value)} placeholder="Search medicine (try “amoxicillin”)" /></Field>
              <Field label="Dose & instructions"><input className={input} value={instructions} onChange={(event) => setInstructions(event.target.value)} placeholder="Written by you" /></Field>
              {warnings.map((warning) => (
                <p key={warning.message} role="alert" className={cn("flex gap-2 rounded-xl p-3 text-sm", warning.block ? "bg-red-50 text-red-800" : "bg-amber-50 text-amber-900")}><AlertIcon className="mt-0.5 size-4 shrink-0" />{warning.message}</p>
              ))}
              <button type="button" disabled={!drug || !instructions || blocked} onClick={() => { setRx((current) => [...current, { drug, instructions }]); setDrug(""); setInstructions(""); }} className={btnSecondary}>Add to prescription</button>
              {rx.length > 0 && <ul className="space-y-1 rounded-xl bg-surface-muted p-3 text-sm">{rx.map((item) => <li key={item.drug}><span className="font-medium">{item.drug}</span> · {item.instructions}</li>)}</ul>}
            </>
          )}
          {tab === "orders" && (
            <div className="grid gap-2 sm:grid-cols-2">
              {["Full blood count", "Malaria parasite test", "Chest X-ray", "Lipid profile", "Fasting blood glucose", "Urinalysis"].map((test) => (
                <label key={test} className="flex items-center gap-2 rounded-xl p-3 text-sm ring-1 ring-border has-[:checked]:bg-brand-50 has-[:checked]:ring-brand-300">
                  <input type="checkbox" checked={tests.includes(test)} onChange={(event) => setTests((current) => (event.target.checked ? [...current, test] : current.filter((item) => item !== test)))} className="size-4 accent-brand-600" />{test}
                </label>
              ))}
              <p className="text-xs text-text-muted sm:col-span-2">The patient can book these at a partner lab or with home collection, straight from their summary.</p>
            </div>
          )}
          {tab === "referral" && (
            <>
              <Field label="Refer to"><select className={input}><option>Demo General Hospital · Cardiology</option><option>Demo Eye & Dental Clinic</option><option>Demo Imaging Centre</option></select></Field>
              <Field label="Reason"><textarea rows={3} className={`${input} h-auto py-2`} /></Field>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" defaultChecked className="size-4 accent-brand-600" />Share today&apos;s summary with the facility (patient consent requested)</label>
            </>
          )}
          {tab === "followup" && (
            <>
              <Field label="Care plan"><textarea rows={4} className={`${input} h-auto py-2`} placeholder="Steps for the patient" /></Field>
              <Field label="Suggest follow-up"><select className={input}><option>In 1 week</option><option>In 2 weeks</option><option>In 1 month</option><option>Not needed</option></select></Field>
            </>
          )}
          <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
            <button type="button" onClick={() => setSigned(true)} className={btn}>{signed ? <><CheckIcon className="size-4" />Signed & sent</> : "Sign & send summary"}</button>
            <p className="text-xs text-text-muted">Signing sends the summary, prescription, orders and referral to the patient&apos;s records.</p>
          </div>
        </div>
      </Panel>
    </div>
  );
}
