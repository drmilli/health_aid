/**
 * SYNTHETIC SAMPLE RECORDS for demo mode only. Not real patient data, prescriptions or results.
 * Reference ranges vary by laboratory; the real module will display the issuing lab's own range.
 */
import { addDays, lagosToday } from "@/features/providers/api";

const today = lagosToday();

export interface Visit { id: string; date: string; title: string; provider: string; kind: "Telehealth" | "In person" | "Home visit"; summary: string; enhancedPrivacy?: boolean }
export interface Prescription { id: string; date: string; prescriber: string; items: { name: string; instructions: string }[]; status: "active" | "completed"; refillable: boolean }
export interface ResultPoint { date: string; value: number }
export interface LabResult { id: string; name: string; lab: string; unit: string; range: { low: number; high: number }; points: ResultPoint[]; status: "ready" | "processing"; kind: "lab" | "imaging"; report?: string }
export interface Vaccination { id: string; name: string; dose: string; date: string | null; due?: string; person: string }

export const visits: Visit[] = [
  { id: "v1", date: addDays(today, -12), title: "Skin consultation", provider: "Dr. Chinedu Eze", kind: "Telehealth", summary: "Sample visit summary. Discussed a skin concern; follow-up suggested in two weeks." },
  { id: "v2", date: addDays(today, -45), title: "Annual health check", provider: "Demo Family Clinic", kind: "In person", summary: "Sample visit summary. Routine check-up; screening tests ordered." },
  { id: "v3", date: addDays(today, -70), title: "Counselling session", provider: "Ngozi Obi", kind: "Telehealth", summary: "Private record. Visible only to you unless you share it.", enhancedPrivacy: true },
];

export const prescriptions: Prescription[] = [
  { id: "rx1", date: addDays(today, -12), prescriber: "Dr. Chinedu Eze", items: [{ name: "Sample topical cream", instructions: "As directed by your doctor" }], status: "active", refillable: true },
  { id: "rx2", date: addDays(today, -45), prescriber: "Dr. Adaeze Okonkwo", items: [{ name: "Sample tablets", instructions: "As directed by your doctor" }], status: "completed", refillable: false },
];

export const results: LabResult[] = [
  { id: "r1", name: "Fasting blood glucose", lab: "Demo Diagnostics Lab", unit: "mg/dL", range: { low: 70, high: 99 }, kind: "lab", status: "ready", points: [{ date: addDays(today, -300), value: 104 }, { date: addDays(today, -200), value: 98 }, { date: addDays(today, -110), value: 95 }, { date: addDays(today, -45), value: 91 }] },
  { id: "r2", name: "Haemoglobin", lab: "Demo Diagnostics Lab", unit: "g/dL", range: { low: 12, high: 15.5 }, kind: "lab", status: "ready", points: [{ date: addDays(today, -200), value: 11.6 }, { date: addDays(today, -110), value: 12.4 }, { date: addDays(today, -45), value: 12.9 }] },
  { id: "r3", name: "Chest X-ray", lab: "Demo Imaging Centre", unit: "", range: { low: 0, high: 0 }, kind: "imaging", status: "ready", points: [{ date: addDays(today, -45), value: 0 }], report: "Sample report text. The imaging specialist's report and an image link appear here." },
  { id: "r4", name: "Lipid profile", lab: "Demo Diagnostics Lab", unit: "", range: { low: 0, high: 0 }, kind: "lab", status: "processing", points: [] },
];
export const resultById = (id: string) => results.find((item) => item.id === id);

export const vaccinations: Vaccination[] = [
  { id: "vx1", name: "Hepatitis B", dose: "Dose 1 of 3", date: addDays(today, -60), person: "Amaka Demo" },
  { id: "vx2", name: "Hepatitis B", dose: "Dose 2 of 3", date: addDays(today, -30), person: "Amaka Demo" },
  { id: "vx3", name: "Hepatitis B", dose: "Dose 3 of 3", date: null, due: addDays(today, 120), person: "Amaka Demo" },
  { id: "vx4", name: "Measles (sample)", dose: "Booster", date: null, due: addDays(today, 21), person: "Chidi Demo" },
];
