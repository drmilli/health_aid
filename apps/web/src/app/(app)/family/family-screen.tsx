"use client";

import { useState } from "react";
import { EmptyState } from "@health-aid/ui";
import { InitialsAvatar } from "@/components/app/avatar";
import { PlusIcon, TrashIcon } from "@/components/app/icons";
import { Body, ChoiceChips, Field, Panel, Screen, Toggle, inputClass, secondaryButton, smallPrimary } from "@/components/app/kit";
import { ScreenHeader } from "@/components/app/screen-header";
import { useStore, type Dependant } from "@/features/commerce/store-provider";

function age(dateOfBirth: string) {
  const birth = new Date(`${dateOfBirth}T00:00:00Z`);
  const now = new Date();
  let years = now.getUTCFullYear() - birth.getUTCFullYear();
  if (now < new Date(Date.UTC(now.getUTCFullYear(), birth.getUTCMonth(), birth.getUTCDate()))) years--;
  return years;
}

const empty = { name: "", relationship: "Child", dateOfBirth: "", canBook: true, canViewRecords: true };

function DependantForm({ initial, onSave, onCancel }: { initial: Omit<Dependant, "id"> & { id?: string }; onSave: (value: Omit<Dependant, "id"> & { id?: string }) => void; onCancel: () => void }) {
  const [value, setValue] = useState(initial);
  const valid = value.name.trim().length > 1 && value.dateOfBirth;
  return (
    <form onSubmit={(event) => { event.preventDefault(); if (valid) onSave(value); }} className="space-y-4">
      <Field label="Full name"><input value={value.name} onChange={(event) => setValue({ ...value, name: event.target.value })} className={inputClass} /></Field>
      <div><p className="mb-2 text-sm font-medium">Relationship</p><ChoiceChips name="rel" value={value.relationship} onChange={(relationship) => setValue({ ...value, relationship })} options={["Child", "Son", "Daughter", "Parent", "Mother", "Father", "Spouse", "Other"].map((item) => ({ value: item, label: item }))} /></div>
      <Field label="Date of birth"><input type="date" value={value.dateOfBirth} onChange={(event) => setValue({ ...value, dateOfBirth: event.target.value })} className={inputClass} /></Field>
      <div className="divide-y divide-border rounded-2xl bg-surface-muted px-4">
        <Toggle checked={value.canBook} onChange={(canBook) => setValue({ ...value, canBook })} label="I can book care for them" />
        <Toggle checked={value.canViewRecords} onChange={(canViewRecords) => setValue({ ...value, canViewRecords })} label="I can see their records" description="Adults must give their own consent before you can see their records." />
      </div>
      <div className="flex gap-2"><button type="submit" disabled={!valid} className={smallPrimary}>Save</button><button type="button" onClick={onCancel} className={secondaryButton}>Cancel</button></div>
    </form>
  );
}

export function FamilyScreen() {
  const { dependants, saveDependant, removeDependant } = useStore();
  const [editing, setEditing] = useState<string | "new" | null>(null);

  return (
    <Screen>
      <ScreenHeader title="Family" backHref="/settings" actions={editing !== "new" ? <button type="button" onClick={() => setEditing("new")} className={smallPrimary}><PlusIcon className="size-4" />Add</button> : undefined} />
      <Body>
        <p className="text-sm text-text-muted">Book care, manage records and get reminders for the people you look after.</p>
        {editing === "new" && (
          <Panel title="Add a family member"><DependantForm initial={empty} onSave={(value) => { saveDependant(value); setEditing(null); }} onCancel={() => setEditing(null)} /></Panel>
        )}
        {dependants.length === 0 && editing !== "new" ? (
          <EmptyState title="No family members yet" description="Add children, parents or others you care for." />
        ) : (
          <ul className="space-y-3">
            {dependants.map((dependant) => (
              <li key={dependant.id} className="rounded-3xl bg-surface p-4 ring-1 ring-border">
                {editing === dependant.id ? (
                  <DependantForm initial={dependant} onSave={(value) => { saveDependant(value); setEditing(null); }} onCancel={() => setEditing(null)} />
                ) : (
                  <>
                    <div className="flex items-center gap-3">
                      <InitialsAvatar name={dependant.name} className="size-12" />
                      <div className="flex-1">
                        <p className="font-semibold text-brand-900">{dependant.name}</p>
                        <p className="text-sm text-text-muted">{dependant.relationship} · {age(dependant.dateOfBirth)} years</p>
                      </div>
                      <button type="button" onClick={() => setEditing(dependant.id)} className="text-sm font-medium text-brand-600">Edit</button>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2 text-xs">
                      <span className={`rounded-full px-2.5 py-1 ${dependant.canBook ? "bg-success-50 text-success-700" : "bg-surface-muted text-text-muted"}`}>{dependant.canBook ? "Can book care" : "No booking"}</span>
                      <span className={`rounded-full px-2.5 py-1 ${dependant.canViewRecords ? "bg-success-50 text-success-700" : "bg-surface-muted text-text-muted"}`}>{dependant.canViewRecords ? "Records visible" : "Records private"}</span>
                    </div>
                    <button type="button" onClick={() => removeDependant(dependant.id)} className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-red-700"><TrashIcon className="size-3.5" />Remove</button>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
        <p className="text-center text-xs text-text-muted">Sample family members for the demo.</p>
      </Body>
    </Screen>
  );
}
