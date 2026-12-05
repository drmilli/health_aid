/**
 * Copy for the About, Specialties and Contact pages, drawn from prd.md (v1.1 draft).
 * Do not add contact details, launch dates or specialty availability that has not been confirmed.
 */

export const aboutPage = {
  hero: {
    eyebrow: "About Health Aid",
    title: "One trusted place for all your healthcare",
    intro:
      "Health Aid is a digital healthcare hub connecting you to verified hospitals, clinics, laboratories, imaging centres, pharmacies, wellness providers and clinicians.",
    image: "values-care.jpg",
    imageAlt: "A nurse caring for a young child while a parent watches",
  },
  purpose: [
    { label: "Our vision", text: "One trusted place where anyone can find, book, consult, buy and pay for healthcare." },
    {
      label: "Our mission",
      text: "Make quality healthcare easier to access, more affordable to navigate and more continuous for patients and families.",
    },
  ],
  problems: {
    eyebrow: "Why we exist",
    title: "Healthcare shouldn't feel scattered",
    items: [
      { title: "No single starting point", body: "Patients move between separate facilities, pharmacies and labs, with no single record or booking point." },
      { title: "Hard to compare", body: "Finding a verified provider, comparing prices and checking availability takes too long." },
      { title: "Care gets delayed", body: "Travel, cost uncertainty and stigma lead people to put off care, especially for mental and reproductive health." },
      { title: "Unsafe sellers", body: "Buying medicines and equipment from unverified sellers carries real safety risks." },
      { title: "Lost paperwork", body: "Results, prescriptions and follow-ups end up scattered across paper and chat apps." },
    ],
  },
  journey: {
    eyebrow: "How it works",
    title: "Everything in one connected journey",
    steps: [
      { title: "Find", body: "Search verified providers and services by location, specialty, price, rating and availability." },
      { title: "Book", body: "Choose a time that suits you, at a facility or online, with clear prices up front." },
      { title: "Consult", body: "See a clinician by video, audio or chat, or in person at a partner facility." },
      { title: "Follow through", body: "Get prescriptions, results and referrals in one place, and share them with the providers you choose." },
    ],
  },
  audiences: {
    eyebrow: "Who it's for",
    title: "Built for everyone in the care journey",
    items: [
      { title: "Patients", body: "Adults looking for consultations, tests, medicines and preventive care." },
      { title: "Caregivers & families", body: "People managing care for children, elderly parents or other dependants." },
      { title: "Clinicians", body: "Doctors, specialists, dentists, counsellors, nurses and therapists delivering care." },
      { title: "Partner facilities", body: "Hospitals, clinics, labs, imaging centres and pharmacies managing listings and bookings." },
    ],
  },
  trust: {
    eyebrow: "Our commitments",
    title: "Trust is built into how Health Aid works",
    items: [
      { title: "Verified partners", body: "Providers and partners are checked, including licences, before they are listed, and re-checked over time." },
      { title: "Your records, your choice", body: "Sensitive records are visible only to you and the treating providers you consent to. You can revoke access." },
      { title: "Discreet when it matters", body: "Counselling, mental health and sexual health care get extra privacy, including discreet notifications." },
      { title: "Clear about limits", body: "Health Aid is not an emergency service, and our AI assists but never diagnoses." },
    ],
  },
};

export type Format = "Video" | "Audio" | "Chat" | "Photo upload" | "Programmes" | "Home visits" | "Booking";

export interface Specialty {
  name: string;
  formats: Format[];
  note: string;
  enhancedPrivacy?: boolean;
}

export const specialtiesPage = {
  hero: {
    eyebrow: "Specialties",
    title: "Care across the specialties you need",
    intro:
      "Consult clinicians across a wide range of specialties, each with its own intake form, so your clinician has what they need before you meet.",
    image: "service-telehealth.jpg",
    imageAlt: "A woman on a video call from home with her laptop",
  },
  // From prd.md section 6. Launch availability is still being confirmed (task.md).
  availabilityNote:
    "Specialties are rolling out in stages. You'll see which clinicians are available when you search or book.",
  clinical: [
    { name: "General care", formats: ["Video", "Audio", "Chat"], note: "Your first stop for everyday health concerns. Also called family medicine." },
    { name: "Adult general care", formats: ["Video", "Audio", "Chat"], note: "Long-term and everyday conditions in adults. Also called internal medicine." },
    { name: "Counselling", formats: ["Video", "Audio", "Chat"], note: "Talk to a counsellor, with risk screening.", enhancedPrivacy: true },
    { name: "Mental health", formats: ["Video", "Audio", "Chat"], note: "Assessment and care from a mental health doctor (psychiatrist), with prescribing limits.", enhancedPrivacy: true },
    { name: "Teeth", formats: ["Video", "Photo upload"], note: "Advice and checks from a dentist, with referral to partner dental clinics for treatment." },
    { name: "Eyes", formats: ["Video", "Photo upload"], note: "Checks from an eye doctor, with referral for tests and treatment." },
    { name: "Ear, nose & throat", formats: ["Video", "Photo upload"], note: "Ear, nose and throat problems, with referral for an in-person check. Also called ENT." },
    { name: "Skin", formats: ["Video", "Photo upload"], note: "Send photos of skin, hair or nail problems for a skin doctor to check. Also called dermatology." },
    { name: "Women's health & pregnancy", formats: ["Video", "Audio", "Chat"], note: "Women's health and care during pregnancy. Also called gynaecology and obstetrics.", enhancedPrivacy: true },
    { name: "Sexual health", formats: ["Video", "Audio", "Chat"], note: "Confidential care, kept discreet.", enhancedPrivacy: true },
    { name: "Urinary & men's health", formats: ["Video", "Audio", "Chat"], note: "Bladder, kidney-tract and men's health, with referral for an in-person check. Also called urology.", enhancedPrivacy: true },
    { name: "Brain & nerves", formats: ["Video", "Audio", "Chat"], note: "Headaches, numbness, fits and other nerve problems, with referral for tests. Also called neurology." },
    { name: "Surgery", formats: ["Video"], note: "Advice before and after an operation, and second opinions. No operations online." },
    { name: "Recovery & physio", formats: ["Video", "Programmes"], note: "Exercise plans to help you recover, and tracking your progress. Also called physiotherapy." },
    { name: "Nursing care", formats: ["Home visits"], note: "Qualified nurses who visit you at home." },
  ] satisfies Specialty[],
  wellness: {
    name: "Beauty & wellness",
    formats: ["Booking", "Video"] as Format[],
    note: "A separate catalogue from clinical care, with its own provider rules.",
  },
  referral:
    "Specialties that need a physical examination work as consultation, triage, second opinion and follow-up, with referral to a partner facility when you need to be seen in person.",
};

export const contactPage = {
  hero: {
    eyebrow: "Contact",
    title: "We're here to help",
    intro: "Whether you're a patient, a caregiver or a healthcare provider, here's how to reach the right team.",
    image: "contact-support.jpg",
    imageAlt: "A smiling support agent wearing a headset",
  },
  /** Fill in when official channels exist. Never publish placeholder numbers or addresses. */
  details: {
    email: null as string | null,
    phone: null as string | null,
    address: null as string | null,
  },
  channels: [
    {
      title: "Patients & caregivers",
      body: "Questions about a booking, payment or your account? Sign in and open Support to raise a ticket or chat with our team.",
      cta: { href: "/sign-in?next=%2Fsupport", label: "Go to support" } as { href: string; label: string } | null,
    },
    {
      title: "Hospitals, clinics, labs & pharmacies",
      body: "Join Health Aid as a partner facility. You'll upload your documents and be verified before your services are listed.",
      cta: null,
    },
    {
      title: "Clinicians",
      body: "Doctors, counsellors, nurses and therapists can join as employed or independent providers after licence checks.",
      cta: null,
    },
  ],
  faqs: [
    {
      q: "Is Health Aid an emergency service?",
      a: "No. If you or someone else is in danger or needs urgent medical help, contact your local emergency services or go to the nearest hospital immediately.",
    },
    {
      q: "Who can see my health records?",
      a: "Only you and the treating providers you give consent to. You can revoke access at any time, and sensitive records have extra protection.",
    },
    {
      q: "Are the providers verified?",
      a: "Yes. Every partner and provider is checked, including their licences, before they're listed, and they carry a verified-partner badge.",
    },
    {
      q: "Does Health Aid use AI to diagnose me?",
      a: "No. Our planned AI features help with search, suggest which kind of specialist to see and support your clinician, but they never diagnose or prescribe.",
    },
    {
      q: "How do I pay?",
      a: "You'll pay securely in naira when you book or order, and receive a receipt in your account.",
    },
  ],
};
