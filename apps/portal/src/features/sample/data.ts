/**
 * SYNTHETIC SAMPLE DATA for the portal demo only. Every person, organisation, licence number,
 * amount and event here is invented. Pages render it only when NEXT_PUBLIC_DEMO_MODE=true.
 */
import { formatNaira } from "@health-aid/ui";

export const naira = (kobo: number) => formatNaira(kobo).replace(/\.00$/, "");

/* ------------------------------------------------------------------ partner */

export const partnerServices = [
  { id: "s1", name: "Full blood count", category: "Lab test", priceKobo: 800000, homeFeeKobo: 300000, turnaround: "24 hours", active: true, bookings30d: 42 },
  { id: "s2", name: "Malaria parasite test", category: "Lab test", priceKobo: 500000, homeFeeKobo: 300000, turnaround: "Same day", active: true, bookings30d: 61 },
  { id: "s3", name: "Lipid profile", category: "Lab test", priceKobo: 1200000, homeFeeKobo: 300000, turnaround: "24 hours", active: true, bookings30d: 18 },
  { id: "s4", name: "Fasting blood glucose", category: "Lab test", priceKobo: 400000, homeFeeKobo: 300000, turnaround: "Same day", active: true, bookings30d: 27 },
  { id: "s5", name: "Basic wellness screen", category: "Package", priceKobo: 3500000, homeFeeKobo: 300000, turnaround: "48 hours", active: true, bookings30d: 14 },
  { id: "s6", name: "Thyroid panel", category: "Lab test", priceKobo: 1500000, homeFeeKobo: null, turnaround: "72 hours", active: false, bookings30d: 0 },
];

export const partnerBookings = [
  { id: "BK-3201", patient: "A. Demo", service: "Basic wellness screen", when: "Today · 08:00", mode: "Home collection", status: "collector_en_route" },
  { id: "BK-3202", patient: "T. Sample", service: "Malaria parasite test", when: "Today · 09:30", mode: "At centre", status: "checked_in" },
  { id: "BK-3203", patient: "K. Example", service: "Full blood count", when: "Today · 11:00", mode: "At centre", status: "confirmed" },
  { id: "BK-3204", patient: "F. Test", service: "Lipid profile", when: "Today · 13:00", mode: "Home collection", status: "confirmed" },
  { id: "BK-3198", patient: "O. Demo", service: "Fasting blood glucose", when: "Yesterday · 08:30", mode: "At centre", status: "result_pending" },
  { id: "BK-3190", patient: "B. Sample", service: "Full blood count", when: "2 days ago", mode: "Home collection", status: "completed" },
] as const;

export const partnerOrders = [
  { id: "HA-1042", patient: "A. Demo", items: "Amoxicillin 500 mg ×1, Paracetamol ×2", rx: "E-prescription", fulfilment: "Delivery", status: "pharmacist_review", totalKobo: 560000 },
  { id: "HA-1045", patient: "C. Sample", items: "Amlodipine 5 mg ×1", rx: "Uploaded photo", fulfilment: "Pickup", status: "pharmacist_review", totalKobo: 350000 },
  { id: "HA-1046", patient: "E. Example", items: "Hand sanitiser ×2", rx: "Not required", fulfilment: "Delivery", status: "packing", totalKobo: 710000 },
  { id: "HA-1039", patient: "G. Test", items: "Insulin pen ×1 (cold chain)", rx: "E-prescription", fulfilment: "Delivery", status: "out_for_delivery", totalKobo: 1350000 },
] as const;

export const inventory = [
  { sku: "MED-0001", name: "Paracetamol 500 mg tablets ×24", stock: 340, reorder: 100, coldChain: false, controlled: false },
  { sku: "MED-0004", name: "Amoxicillin 500 mg capsules ×15", stock: 38, reorder: 50, coldChain: false, controlled: false },
  { sku: "MED-0006", name: "Insulin pen", stock: 12, reorder: 10, coldChain: true, controlled: false },
  { sku: "MED-0009", name: "Sample controlled medicine", stock: 5, reorder: 5, coldChain: false, controlled: true },
  { sku: "HYG-0001", name: "Hand sanitiser 500 ml", stock: 0, reorder: 40, coldChain: false, controlled: false },
];

export const payouts = [
  { id: "PO-0412", period: "16–30 Nov", grossKobo: 182500000, commissionKobo: 18250000, status: "paid", date: "2 Dec" },
  { id: "PO-0398", period: "1–15 Nov", grossKobo: 164000000, commissionKobo: 16400000, status: "paid", date: "17 Nov" },
  { id: "PO-0383", period: "16–31 Oct", grossKobo: 151200000, commissionKobo: 15120000, status: "paid", date: "2 Nov" },
];

export const weeklyBookings = [
  { label: "W1", value: 96 }, { label: "W2", value: 104 }, { label: "W3", value: 118 }, { label: "W4", value: 111 },
  { label: "W5", value: 129 }, { label: "W6", value: 142 }, { label: "W7", value: 137 }, { label: "W8", value: 158 },
];

/* ------------------------------------------------------------------ provider */

export const todayAppointments = [
  { id: "c1", time: "09:00", patient: "Amaka D.", age: 34, reason: "Follow-up: blood pressure readings", format: "Video", status: "done", consent: true },
  { id: "c2", time: "10:00", patient: "Tunde S.", age: 41, reason: "Cough for a week", format: "Audio", status: "waiting", consent: true },
  { id: "c3", time: "11:00", patient: "Kemi E.", age: 28, reason: "Skin rash (photos attached)", format: "Video", status: "upcoming", consent: true },
  { id: "c4", time: "13:00", patient: "Femi T.", age: 52, reason: "Medication review", format: "Chat", status: "upcoming", consent: false },
  { id: "c5", time: "15:00", patient: "Ngozi D.", age: 70, reason: "Booked by family member", format: "Video", status: "upcoming", consent: true },
] as const;

export const onDemandQueue = [
  { id: "q1", patient: "Patient in queue", waiting: "4 min", reason: "Fever since yesterday" },
  { id: "q2", patient: "Patient in queue", waiting: "9 min", reason: "Headache" },
];

export const patients = [
  { id: "pt1", name: "Amaka D.", age: 34, lastVisit: "Today", conditions: ["Hypertension"], allergies: ["Penicillin"], consent: "Shared until 10 Dec" },
  { id: "pt2", name: "Tunde S.", age: 41, lastVisit: "Today", conditions: [], allergies: [], consent: "This consultation only" },
  { id: "pt3", name: "Kemi E.", age: 28, lastVisit: "12 Nov", conditions: [], allergies: ["Sulfa"], consent: "This consultation only" },
  { id: "pt4", name: "Femi T.", age: 52, lastVisit: "3 Oct", conditions: ["Type 2 diabetes"], allergies: [], consent: "Not shared" },
];

export const prescriptions = [
  { id: "RX-8801", patient: "Amaka D.", date: "Today", items: "Sample medicine", status: "sent", pharmacy: "Demo Care Pharmacy" },
  { id: "RX-8795", patient: "Kemi E.", date: "12 Nov", items: "Sample topical cream", status: "dispensed", pharmacy: "Demo Care Pharmacy" },
  { id: "RX-8790", patient: "Femi T.", date: "3 Oct", items: "Sample tablets", status: "expired", pharmacy: "—" },
];

export const referrals = [
  { id: "RF-221", patient: "Kemi E.", to: "Demo Eye & Dental Clinic", reason: "In-person examination", date: "12 Nov", status: "booked" },
  { id: "RF-219", patient: "Femi T.", to: "Demo Diagnostics Lab", reason: "HbA1c and lipid profile", date: "3 Oct", status: "completed" },
  { id: "RF-224", patient: "Amaka D.", to: "Demo General Hospital", reason: "Cardiology opinion", date: "Today", status: "sent" },
];

export const programmes = [
  { id: "PG-31", patient: "Bisi S.", plan: "Back care programme", progress: 4, total: 6, nextSession: "Mon, 7 Dec", adherence: 83 },
  { id: "PG-28", patient: "Chuka D.", plan: "Knee rehabilitation", progress: 2, total: 8, nextSession: "Tue, 8 Dec", adherence: 64 },
  { id: "PG-25", patient: "Dayo E.", plan: "Post-surgery mobility", progress: 8, total: 8, nextSession: "Completed", adherence: 95 },
];

export const weeklyEarnings = [
  { label: "W1", value: 9600000 }, { label: "W2", value: 11200000 }, { label: "W3", value: 10400000 }, { label: "W4", value: 12800000 },
  { label: "W5", value: 13600000 }, { label: "W6", value: 12000000 }, { label: "W7", value: 14400000 }, { label: "W8", value: 15200000 },
];

/* ------------------------------------------------------------------ admin */

export const verificationQueue = [
  { id: "VR-551", name: "Demo Wellness Clinic", type: "Partner · Clinic", submitted: "2 h ago", docs: ["CAC certificate", "Facility licence", "Bank details"], status: "pending", risk: "low" },
  { id: "VR-549", name: "Dr. Sample Practitioner", type: "Provider · Psychiatry", submitted: "5 h ago", docs: ["Practising licence", "Specialist certificate", "ID"], status: "pending", risk: "medium" },
  { id: "VR-547", name: "Demo Medical Supplies", type: "Vendor · Equipment", submitted: "Yesterday", docs: ["Device approvals", "Supplier documents"], status: "info_requested", risk: "medium" },
  { id: "VR-540", name: "Demo Care Pharmacy", type: "Partner · Pharmacy", submitted: "3 days ago", docs: ["Pharmacy licence", "Superintendent pharmacist"], status: "pending", risk: "low" },
  { id: "VR-512", name: "Dr. Example Surgeon", type: "Provider · Surgery", submitted: "Re-validation due", docs: ["Licence renewal"], status: "expiring", risk: "high" },
];

export const users = [
  { id: "U-10421", name: "Amaka Demo", role: "Patient", joined: "1 Nov 2026", status: "active", mfa: "—" },
  { id: "U-10388", name: "Dr. Adaeze Okonkwo", role: "Provider", joined: "20 Oct 2026", status: "active", mfa: "On" },
  { id: "U-10377", name: "Lab Manager (Demo Diagnostics)", role: "Partner admin", joined: "18 Oct 2026", status: "active", mfa: "On" },
  { id: "U-10301", name: "Sample Patient", role: "Patient", joined: "2 Oct 2026", status: "suspended", mfa: "—" },
  { id: "U-10250", name: "Support Agent 1", role: "Support", joined: "15 Sep 2026", status: "active", mfa: "On" },
];

export const adminOrders = [
  { id: "HA-1046", type: "Pharmacy order", party: "Demo Care Pharmacy", amountKobo: 710000, status: "packing", date: "Today" },
  { id: "BK-3201", type: "Lab booking", party: "Demo Diagnostics Lab", amountKobo: 3850000, status: "in_progress", date: "Today" },
  { id: "CN-7712", type: "Consultation", party: "Dr. Adaeze Okonkwo", amountKobo: 1250000, status: "completed", date: "Today" },
  { id: "HA-1031", type: "Equipment order", party: "Demo Medical Supplies", amountKobo: 2650000, status: "delivered", date: "25 Nov" },
  { id: "CN-7698", type: "Consultation", party: "Ngozi Obi", amountKobo: 1250000, status: "refunded", date: "22 Nov" },
];

export const disputes = [
  { id: "DS-118", ref: "HA-1040", patient: "A. Demo", partner: "Demo Care Pharmacy", reason: "Item missing from delivery", amountKobo: 120000, status: "open", age: "1 day" },
  { id: "DS-116", ref: "CN-7690", patient: "S. Sample", partner: "Dr. Sample Practitioner", reason: "Clinician did not join", amountKobo: 1500000, status: "open", age: "2 days" },
  { id: "DS-112", ref: "BK-3150", patient: "E. Example", partner: "Demo Diagnostics Lab", reason: "Late home collection", amountKobo: 300000, status: "escalated", age: "5 days" },
];

export const commissionRules = [
  { category: "Telehealth consultations", rate: 15, note: "Platform share of consultation fee" },
  { category: "Lab & imaging bookings", rate: 10, note: "Including home-collection fee" },
  { category: "Pharmacy orders", rate: 8, note: "Excludes delivery fee" },
  { category: "Equipment & consumables", rate: 12, note: "Rentals billed monthly" },
  { category: "Beauty & wellness", rate: 18, note: "Separate catalogue" },
];

export const moderationQueue = [
  { id: "MD-77", kind: "Review", subject: "Review of Dr. Tunde Bakare", excerpt: "Very helpful, explained everything clearly…", flag: "Contains a phone number", status: "pending" },
  { id: "MD-76", kind: "Listing", subject: "New service: Detox wellness programme", excerpt: "Claims to cure…", flag: "Possible medical claim in wellness listing", status: "pending" },
  { id: "MD-75", kind: "Review", subject: "Review of Demo Care Pharmacy", excerpt: "Delivery was late but…", flag: "Reported by partner", status: "pending" },
  { id: "MD-74", kind: "Article", subject: "Guide: Getting ready for a video consultation", excerpt: "A quiet spot, a charged phone…", flag: "Awaiting clinical review", status: "pending" },
];

export const auditLogs = [
  { at: "Today 10:42", actor: "Support Agent 1", action: "Viewed order", target: "HA-1042", ip: "Sample IP" },
  { at: "Today 10:15", actor: "Ops Admin", action: "Approved verification", target: "VR-538", ip: "Sample IP" },
  { at: "Today 09:58", actor: "Dr. Adaeze Okonkwo", action: "Opened patient record (consented)", target: "Patient pt1", ip: "Sample IP" },
  { at: "Today 09:30", actor: "Finance Admin", action: "Changed commission rate", target: "Pharmacy orders 7% → 8%", ip: "Sample IP" },
  { at: "Yesterday 18:04", actor: "Ops Admin", action: "Suspended user", target: "U-10301", ip: "Sample IP" },
  { at: "Yesterday 16:21", actor: "Support Agent 1", action: "Issued refund", target: "CN-7698", ip: "Sample IP" },
];

export const roles = [
  { role: "Super admin", members: 2, perms: { verification: true, users: true, finance: true, content: true, audit: true } },
  { role: "Operations", members: 5, perms: { verification: true, users: true, finance: false, content: true, audit: false } },
  { role: "Finance", members: 3, perms: { verification: false, users: false, finance: true, content: false, audit: true } },
  { role: "Support", members: 12, perms: { verification: false, users: true, finance: false, content: false, audit: false } },
  { role: "Clinical reviewer", members: 4, perms: { verification: true, users: false, finance: false, content: true, audit: false } },
];

export const monthlyGmv = [
  { label: "Jul", value: 1820000000 }, { label: "Aug", value: 2140000000 }, { label: "Sep", value: 2610000000 },
  { label: "Oct", value: 3050000000 }, { label: "Nov", value: 3480000000 }, { label: "Dec", value: 1290000000 },
];
export const monthlyConsults = [
  { label: "Jul", value: 1240 }, { label: "Aug", value: 1510 }, { label: "Sep", value: 1880 }, { label: "Oct", value: 2210 }, { label: "Nov", value: 2590 }, { label: "Dec", value: 940 },
];
