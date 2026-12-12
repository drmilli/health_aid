// Demo data for testing: doctors, clinics, pharmacies, labs, imaging, equipment suppliers and help articles.
//
//   corepack pnpm db:seed-demo            add or refresh the demo data (safe to run again)
//   corepack pnpm db:seed-demo --remove   take it all out again
//
// Every record is labelled "Demo" so nobody mistakes it for a real clinician or business.
// Demo accounts use @demo.healthaid.test addresses, which can't receive email.
import { config } from "dotenv";
import { Client } from "pg";
import { createHash } from "node:crypto";

config({ path: [".env", "../../.env"], quiet: true });

const REMOVE = process.argv.includes("--remove");
const DOMAIN = "demo.healthaid.test";
const VERIFIED_UNTIL = "2028-12-31T23:00:00Z";
const LICENCE_UNTIL = "2029-12-31";

/** Stable UUID from a name, so running the script again updates the same rows. */
function id(name) {
  const h = createHash("sha256").update(`health-aid-demo:${name}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}
const naira = (n) => Math.round(n * 100);

/* ------------------------------------------------------------------ data */

const clinics = [
  { key: "clinic-lekki", name: "Lekki Family Clinic (Demo)", category: "clinic", city: "Lagos", state: "Lagos", address: "14 Admiralty Way, Lekki Phase 1" },
  { key: "hospital-ikeja", name: "Ikeja General Hospital (Demo)", category: "hospital", city: "Lagos", state: "Lagos", address: "2 Obafemi Awolowo Way, Ikeja" },
  { key: "clinic-wuse", name: "Wuse Women & Children Clinic (Demo)", category: "clinic", city: "Abuja", state: "FCT", address: "8 Aminu Kano Crescent, Wuse 2" },
  { key: "hospital-ph", name: "Garden City Specialist Hospital (Demo)", category: "hospital", city: "Port Harcourt", state: "Rivers", address: "21 Aba Road, Port Harcourt" },
  { key: "clinic-ibadan", name: "Bodija Smile & Eye Centre (Demo)", category: "clinic", city: "Ibadan", state: "Oyo", address: "5 Bodija Market Road, Ibadan" },
];

// specialty must match the medical name the web app uses (see apps/web/src/features/catalog/specialties.ts).
const doctors = [
  { key: "dr-adaeze", name: "Dr Adaeze Okafor (Demo)", specialty: "Family Medicine", clinic: "clinic-lekki", langs: ["English", "Igbo"], fee: 8000, bio: "Family doctor for everyday illnesses, check-ups and long-term conditions like high blood pressure." },
  { key: "dr-tunde", name: "Dr Tunde Bakare (Demo)", specialty: "Internal Medicine", clinic: "hospital-ikeja", langs: ["English", "Yoruba"], fee: 12000, bio: "Adult physician focused on diabetes, hypertension and complex adult care." },
  { key: "dr-hauwa", name: "Dr Hauwa Bello (Demo)", specialty: "Pediatrics", clinic: "clinic-wuse", langs: ["English", "Hausa"], fee: 10000, bio: "Children's doctor: newborn checks, fevers, growth and vaccinations." },
  { key: "dr-ngozi", name: "Dr Ngozi Eze (Demo)", specialty: "Gynecology", clinic: "clinic-wuse", langs: ["English", "Igbo"], fee: 15000, bio: "Women's health: periods, fertility, contraception and menopause." },
  { key: "dr-funke", name: "Dr Funke Adeyemi (Demo)", specialty: "Obstetrics", clinic: "hospital-ikeja", langs: ["English", "Yoruba"], fee: 15000, bio: "Pregnancy care from the first scan to after the birth." },
  { key: "dr-emeka", name: "Dr Emeka Nwosu (Demo)", specialty: "Cardiology", clinic: "hospital-ph", langs: ["English", "Igbo"], fee: 20000, bio: "Heart doctor: chest pain, palpitations, heart failure and blood pressure." },
  { key: "dr-zainab", name: "Dr Zainab Musa (Demo)", specialty: "Dermatology", clinic: "clinic-lekki", langs: ["English", "Hausa"], fee: 14000, bio: "Skin, hair and nail problems, including acne, eczema and rashes." },
  { key: "dr-kunle", name: "Dr Kunle Ogunleye (Demo)", specialty: "Psychiatry", clinic: "hospital-ikeja", langs: ["English", "Yoruba"], fee: 18000, bio: "Mental health care for anxiety, depression, sleep and stress." },
  { key: "dr-ifeoma", name: "Dr Ifeoma Chukwu (Demo)", specialty: "Ophthalmology", clinic: "clinic-ibadan", langs: ["English", "Igbo"], fee: 12000, bio: "Eye doctor: eye checks, red eyes, glaucoma and cataract assessment." },
  { key: "dr-segun", name: "Dr Segun Alabi (Demo)", specialty: "Dentistry", clinic: "clinic-ibadan", langs: ["English", "Yoruba"], fee: 9000, bio: "Dentist for toothache, fillings, scaling and polishing." },
  { key: "dr-amina", name: "Dr Amina Yusuf (Demo)", specialty: "General Dental Care", clinic: "clinic-wuse", langs: ["English", "Hausa"], fee: 7000, bio: "Routine dental check-ups, cleaning and advice for the whole family." },
  { key: "dr-chidi", name: "Dr Chidi Okeke (Demo)", specialty: "Orthopedics", clinic: "hospital-ph", langs: ["English", "Igbo"], fee: 16000, bio: "Bone and joint doctor: back pain, sports injuries and fractures." },
];

const pharmacies = [
  { key: "pharm-lekki", name: "HealthPlus Lekki Pharmacy (Demo)", city: "Lagos", state: "Lagos", address: "3 Freedom Way, Lekki" },
  { key: "pharm-yaba", name: "Yaba Community Pharmacy (Demo)", city: "Lagos", state: "Lagos", address: "41 Herbert Macaulay Way, Yaba" },
  { key: "pharm-garki", name: "Garki Medicine Store (Demo)", city: "Abuja", state: "FCT", address: "12 Ahmadu Bello Way, Garki" },
  { key: "pharm-ph", name: "Rivers Care Pharmacy (Demo)", city: "Port Harcourt", state: "Rivers", address: "9 Trans-Amadi Road, Port Harcourt" },
  { key: "pharm-kano", name: "Sabon Gari Pharmacy (Demo)", city: "Kano", state: "Kano", address: "17 Bello Road, Kano" },
];
const medicines = [
  ["Paracetamol", "500 mg tablets, pack of 24", false, 800],
  ["Ibuprofen", "400 mg tablets, pack of 24", false, 1500],
  ["Oral rehydration salts", "Sachet, pack of 10", false, 1200],
  ["Vitamin C", "1000 mg effervescent, tube of 20", false, 2500],
  ["Cetirizine", "10 mg tablets, pack of 10", false, 1100],
  ["Artemether/Lumefantrine", "80/480 mg tablets, course of 6", true, 4500],
  ["Amoxicillin", "500 mg capsules, pack of 21", true, 3500],
  ["Amlodipine", "5 mg tablets, pack of 28", true, 3000],
  ["Metformin", "500 mg tablets, pack of 56", true, 2800],
  ["Omeprazole", "20 mg capsules, pack of 14", false, 2200],
];

const labs = [
  { key: "lab-synlab", name: "ClearPath Diagnostics Lekki (Demo)", category: "laboratory", city: "Lagos", state: "Lagos", address: "22 Admiralty Road, Lekki" },
  { key: "lab-abuja", name: "Capital Lab Services (Demo)", category: "laboratory", city: "Abuja", state: "FCT", address: "6 Adetokunbo Ademola Crescent, Wuse 2" },
  { key: "lab-ibadan", name: "Oyo Medical Laboratory (Demo)", category: "laboratory", city: "Ibadan", state: "Oyo", address: "30 Ring Road, Ibadan" },
  { key: "img-ikeja", name: "Ikeja Imaging & Scan Centre (Demo)", category: "imaging", city: "Lagos", state: "Lagos", address: "11 Allen Avenue, Ikeja" },
  { key: "img-ph", name: "Port Harcourt Radiology Centre (Demo)", category: "imaging", city: "Port Harcourt", state: "Rivers", address: "4 Stadium Road, Port Harcourt" },
];
const labStaff = [
  { key: "lab-staff-1", name: "Dr Bisi Akande (Demo)", specialty: "Pathology", org: "lab-synlab" },
  { key: "lab-staff-2", name: "Dr Musa Danjuma (Demo)", specialty: "Pathology", org: "lab-abuja" },
  { key: "lab-staff-3", name: "Dr Kemi Oladipo (Demo)", specialty: "Pathology", org: "lab-ibadan" },
  { key: "lab-staff-4", name: "Dr Obinna Eze (Demo)", specialty: "Radiology", org: "img-ikeja" },
  { key: "lab-staff-5", name: "Dr Ruth Ibekwe (Demo)", specialty: "Radiology", org: "img-ph" },
];
const labTests = {
  laboratory: [
    ["Full blood count", "Checks red cells, white cells and platelets.", "No preparation needed.", 6000, "home"],
    ["Malaria test", "Rapid test and blood film for malaria parasites.", "No preparation needed.", 3500, "home"],
    ["Fasting blood sugar", "Measures blood sugar to check for diabetes.", "Don't eat for 8 hours before the test. Water is fine.", 3000, "home"],
    ["Lipid profile", "Cholesterol and other fats in the blood.", "Don't eat for 10 to 12 hours before the test.", 9000, "centre"],
    ["Kidney function test", "Checks how well your kidneys are working.", "No preparation needed.", 8500, "centre"],
  ],
  imaging: [
    ["Chest X-ray", "Picture of the lungs and heart.", "Remove jewellery and metal before the scan.", 12000, "centre"],
    ["Pelvic ultrasound", "Scan of the womb, ovaries and bladder.", "Drink 1 litre of water an hour before and don't empty your bladder.", 15000, "centre"],
    ["Abdominal ultrasound", "Scan of the liver, gallbladder, kidneys and spleen.", "Don't eat for 6 hours before the scan.", 15000, "centre"],
  ],
};
const wellness = [
  ["dr-hauwa", "Childhood vaccination visit", "vaccination", "Routine vaccines for babies and children, with a record card.", 5000],
  ["dr-adaeze", "Adult health screening", "screening", "Blood pressure, BMI, blood sugar and a talk about your results.", 15000],
  ["dr-segun", "Scale and polish", "dental", "Professional cleaning to remove plaque and stains.", 12000],
  ["dr-ifeoma", "Eye check for glasses", "eye", "Vision test and prescription for glasses.", 8000],
  ["dr-ngozi", "Cervical cancer screening", "screening", "Pap smear to check for early changes in the cervix.", 10000],
];

const vendors = [
  { key: "eq-mobility", name: "MobilityPlus Nigeria (Demo)", city: "Lagos", state: "Lagos", address: "5 Kudirat Abiola Way, Oregun" },
  { key: "eq-medsupply", name: "MedSupply Hub Abuja (Demo)", city: "Abuja", state: "FCT", address: "19 Ademola Adetokunbo Crescent, Wuse 2" },
  { key: "eq-homecare", name: "HomeCare Equipment PH (Demo)", city: "Port Harcourt", state: "Rivers", address: "7 Olu Obasanjo Road, Port Harcourt" },
  { key: "eq-hygiene", name: "CleanCare Hygiene Supplies (Demo)", city: "Lagos", state: "Lagos", address: "2 Industrial Avenue, Ilupeju" },
  { key: "eq-mother", name: "MamaBaby Medical Store (Demo)", city: "Ibadan", state: "Oyo", address: "12 Iwo Road, Ibadan" },
];
// [vendor, category, name, price ₦, rent ₦/day (0 = buy only), deposit ₦, install, warranty months, specs]
const products = [
  ["eq-mobility", "mobility", "Folding steel wheelchair", 85000, 2500, 20000, false, 12, { Weight: "16 kg", "Seat width": "46 cm", "Max load": "100 kg" }],
  ["eq-mobility", "mobility", "Aluminium walking frame", 25000, 800, 5000, false, 6, { Weight: "2.5 kg", Height: "Adjustable 78–95 cm" }],
  ["eq-mobility", "mobility", "Elbow crutches (pair)", 18000, 500, 4000, false, 6, { Material: "Aluminium", "Max load": "120 kg" }],
  ["eq-mobility", "mobility", "Shower chair with back", 22000, 0, 0, false, 6, { Height: "Adjustable", "Max load": "130 kg" }],
  ["eq-medsupply", "monitoring", "Automatic blood pressure monitor", 32000, 0, 0, false, 24, { Cuff: "22–42 cm", Memory: "60 readings" }],
  ["eq-medsupply", "monitoring", "Blood glucose meter with 50 strips", 21000, 0, 0, false, 12, { "Test time": "5 seconds", Strips: "50 included" }],
  ["eq-medsupply", "monitoring", "Fingertip pulse oximeter", 12000, 0, 0, false, 12, { Shows: "Oxygen level and pulse" }],
  ["eq-medsupply", "monitoring", "Digital thermometer", 4500, 0, 0, false, 6, { "Reading time": "10 seconds" }],
  ["eq-homecare", "respiratory", "5-litre oxygen concentrator", 650000, 15000, 150000, true, 12, { Flow: "0.5–5 L/min", Power: "350 W" }],
  ["eq-homecare", "respiratory", "Compressor nebuliser", 28000, 1000, 5000, false, 12, { "Mask sizes": "Adult and child" }],
  ["eq-homecare", "beds_furniture", "Manual hospital bed with mattress", 420000, 9000, 80000, true, 12, { Functions: "Back and knee raise", Rails: "Fold-down" }],
  ["eq-homecare", "beds_furniture", "Pressure-relief air mattress", 75000, 2000, 15000, true, 6, { Type: "Alternating air cells" }],
  ["eq-homecare", "beds_furniture", "Bedside commode", 35000, 1000, 8000, false, 6, { "Max load": "130 kg" }],
  ["eq-hygiene", "consumables", "Nitrile gloves, box of 100", 6500, 0, 0, false, 0, { Size: "Medium", Powder: "Powder-free" }],
  ["eq-hygiene", "consumables", "Sterile gauze swabs, pack of 100", 3500, 0, 0, false, 0, { Size: "10 × 10 cm" }],
  ["eq-hygiene", "consumables", "Disposable syringes 5 ml, box of 100", 7000, 0, 0, false, 0, { Needle: "23G" }],
  ["eq-hygiene", "hygiene_supplies", "Hospital-grade disinfectant, 5 litres", 12000, 0, 0, false, 0, { Kills: "99.9% of germs" }],
  ["eq-hygiene", "hygiene_supplies", "Surgical face masks, box of 50", 4000, 0, 0, false, 0, { Layers: "3-ply" }],
  ["eq-hygiene", "hygiene_supplies", "Hand sanitiser, 1 litre", 3500, 0, 0, false, 0, { Alcohol: "70%" }],
  ["eq-mother", "mother_baby", "Electric breast pump", 55000, 0, 0, false, 12, { Modes: "Massage and expression" }],
  ["eq-mother", "mother_baby", "Digital baby weighing scale", 25000, 700, 5000, false, 12, { "Max load": "20 kg" }],
  ["eq-mother", "mother_baby", "Baby nasal aspirator", 6000, 0, 0, false, 3, { Type: "Electric" }],
];

const articles = [
  ["How to book a consultation", "Open Find care, pick a specialty or doctor, choose video, voice, chat or an in-person visit, pick a time and pay. You'll find the booking under Bookings."],
  ["Paying with your Health Aid wallet", "Top up your wallet from the Wallet screen, then choose Pay from wallet at checkout. Refunds for cancelled visits go back to your wallet."],
  ["Getting your medicines delivered", "Add medicines to your basket in Pharmacy. Medicines that need a prescription are checked by a pharmacist before they're sent."],
  ["Booking a lab test or scan", "Go to Labs & imaging, choose a test and a time. Some tests can be done at home. Read the preparation notes before your test."],
  ["Requesting fumigation or cleaning", "Open Fumigation & hygiene, choose the service and tell us about the place. Our team sends you a price and calls to book the visit."],
];

/* ------------------------------------------------------------------ helpers */

/** Slot start times (UTC ISO) for the next `days` days at the given Lagos hours. Sundays are skipped. */
function slotTimes(days, hours) {
  const out = [];
  const now = new Date();
  for (let d = 1; d <= days; d++) {
    const day = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + d));
    if (day.getUTCDay() === 0) continue;
    for (const hour of hours) out.push(new Date(day.getTime() + (hour - 1) * 3600_000)); // Lagos is UTC+1
  }
  return out;
}

async function user(c, key, role) {
  const userId = id(`user:${key}`);
  await c.query(
    `INSERT INTO users(id,email,status) VALUES($1,$2,'active') ON CONFLICT (id) DO UPDATE SET status='active',updated_at=now()`,
    [userId, `${key}@${DOMAIN}`],
  );
  await c.query("INSERT INTO user_roles(user_id,role) VALUES($1,$2) ON CONFLICT DO NOTHING", [userId, role]);
  return userId;
}

async function organization(c, org, category, description) {
  const orgId = id(`org:${org.key}`);
  await c.query("INSERT INTO organizations(id,name) VALUES($1,$2) ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name,updated_at=now()", [orgId, org.name]);
  await c.query(
    `INSERT INTO partner_profiles(organization_id,category,description,address,city,state,country_code,contact_email,contact_phone,registration_number,status,verification_expires_at)
     VALUES($1,$2,$3,$4,$5,$6,'NG',$7,'+2348000000000',$8,'verified',$9)
     ON CONFLICT (organization_id) DO UPDATE SET description=EXCLUDED.description,address=EXCLUDED.address,city=EXCLUDED.city,state=EXCLUDED.state,
       status='verified',verification_expires_at=EXCLUDED.verification_expires_at,updated_at=now()`,
    [orgId, category, `${description} Demo listing for testing, not a real business.`, org.address, org.city, org.state, `${org.key}@${DOMAIN}`, `DEMO-${org.key.toUpperCase()}`, VERIFIED_UNTIL],
  );
  return orgId;
}

async function member(c, orgId, userId, role) {
  await c.query("INSERT INTO organization_memberships(organization_id,user_id,status) VALUES($1,$2,'active') ON CONFLICT (organization_id,user_id) DO UPDATE SET status='active'", [orgId, userId]);
  await c.query("INSERT INTO organization_membership_roles(organization_id,user_id,role) VALUES($1,$2,$3) ON CONFLICT DO NOTHING", [orgId, userId, role]);
}

async function provider(c, person, bio) {
  const userId = await user(c, person.key, "provider");
  const providerId = id(`provider:${person.key}`);
  await c.query(
    `INSERT INTO provider_profiles(id,user_id,display_name,biography,specialty,languages,employment_type,licence_number,licensing_body,jurisdiction,licence_expires_on,status,verification_expires_at)
     VALUES($1,$2,$3,$4,$5,$6,'independent',$7,'Medical and Dental Council of Nigeria (demo record)','NG',$8,'verified',$9)
     ON CONFLICT (id) DO UPDATE SET display_name=EXCLUDED.display_name,biography=EXCLUDED.biography,specialty=EXCLUDED.specialty,languages=EXCLUDED.languages,
       licence_expires_on=EXCLUDED.licence_expires_on,status='verified',verification_expires_at=EXCLUDED.verification_expires_at,updated_at=now()`,
    [providerId, userId, person.name, `${bio} Demo profile for testing, not a real clinician.`, person.specialty, person.langs ?? ["English"], `DEMO-MDCN-${person.key.toUpperCase()}`, LICENCE_UNTIL, VERIFIED_UNTIL],
  );
  return { userId, providerId };
}

async function service(c, key, s) {
  const serviceId = id(`service:${key}`);
  await c.query(
    `INSERT INTO directory_services(id,provider_id,organization_id,name,description,preparation,mode,category,price_minor,duration_minutes,hold_minutes,cancellation_notice_minutes,reschedule_notice_minutes,active)
     VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,15,120,120,true)
     ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name,description=EXCLUDED.description,preparation=EXCLUDED.preparation,price_minor=EXCLUDED.price_minor,active=true,updated_at=now()`,
    [serviceId, s.providerId, s.orgId, s.name, s.description, s.preparation, s.mode, s.category, naira(s.price), s.minutes ?? 30],
  );
  return serviceId;
}

async function slots(c, serviceId, providerId, hours, minutes = 30) {
  let added = 0;
  for (const start of slotTimes(14, hours)) {
    const r = await c.query(
      "INSERT INTO appointment_slots(service_id,provider_id,starts_at,ends_at) VALUES($1,$2,$3,$4) ON CONFLICT (provider_id,starts_at) DO NOTHING",
      [serviceId, providerId, start.toISOString(), new Date(start.getTime() + minutes * 60_000).toISOString()],
    );
    added += r.rowCount ?? 0;
  }
  return added;
}

/* ------------------------------------------------------------------ seed */

export async function seed(c) {
  const count = { doctors: 0, clinics: 0, services: 0, slots: 0, pharmacies: 0, medicines: 0, labs: 0, tests: 0, wellness: 0, vendors: 0, products: 0, articles: 0 };
  const orgIds = {};

  for (const clinic of clinics) {
    orgIds[clinic.key] = await organization(c, clinic, clinic.category, `${clinic.category === "hospital" ? "Hospital" : "Clinic"} in ${clinic.city}.`);
    count.clinics++;
  }

  const providerIds = {};
  for (const doctor of doctors) {
    const p = await provider(c, doctor, doctor.bio);
    providerIds[doctor.key] = p.providerId;
    const orgId = orgIds[doctor.clinic];
    await member(c, orgId, p.userId, "provider");
    const online = await service(c, `${doctor.key}:online`, {
      providerId: p.providerId, orgId, mode: "telehealth", category: "clinical", price: doctor.fee,
      name: `${doctor.specialty} online consultation`, description: `Video, voice or chat consultation with ${doctor.name}.`, preparation: "Have your medicines and any test results nearby.",
    });
    const visit = await service(c, `${doctor.key}:visit`, {
      providerId: p.providerId, orgId, mode: "in_person", category: "clinical", price: Math.round(doctor.fee * 1.5),
      name: `${doctor.specialty} clinic visit`, description: `In-person visit with ${doctor.name}.`, preparation: "Arrive 10 minutes early and bring any previous results.",
    });
    count.slots += await slots(c, online, p.providerId, [9, 11, 13, 16]);
    count.slots += await slots(c, visit, p.providerId, [10, 14]);
    count.doctors++;
    count.services += 2;
  }

  for (const [doctorKey, name, kind, description, price] of wellness) {
    const doctor = doctors.find((d) => d.key === doctorKey);
    const serviceId = await service(c, `wellness:${name}`, {
      providerId: providerIds[doctorKey], orgId: orgIds[doctor.clinic], mode: "in_person", category: "wellness", price, name, description, preparation: "No special preparation.", minutes: 30,
    });
    await c.query(
      "INSERT INTO care_offerings(service_id,kind,mode,instructions,active) VALUES($1,$2,'centre',$3,true) ON CONFLICT (service_id) DO UPDATE SET kind=EXCLUDED.kind,instructions=EXCLUDED.instructions,active=true",
      [serviceId, kind, description],
    );
    count.slots += await slots(c, serviceId, providerIds[doctorKey], [12]);
    count.wellness++;
  }

  for (const pharmacy of pharmacies) {
    const orgId = await organization(c, pharmacy, "pharmacy", `Pharmacy in ${pharmacy.city}, open daily.`);
    for (const [index, [name, strength, rx, price]] of medicines.entries()) {
      await c.query(
        `INSERT INTO pharmacy_products(id,organization_id,sku,name,strength,prescription_required,price_minor,stock,active)
         VALUES($1,$2,$3,$4,$5,$6,$7,$8,true)
         ON CONFLICT (organization_id,sku) DO UPDATE SET name=EXCLUDED.name,strength=EXCLUDED.strength,price_minor=EXCLUDED.price_minor,stock=GREATEST(pharmacy_products.stock,EXCLUDED.stock),active=true,version=pharmacy_products.version+1`,
        [id(`med:${pharmacy.key}:${index}`), orgId, `DEMO-MED-${index + 1}`, name, strength, rx, naira(price + (pharmacies.indexOf(pharmacy) * 100)), 200],
      );
      count.medicines++;
    }
    count.pharmacies++;
  }

  for (const lab of labs) {
    const orgId = await organization(c, lab, lab.category, lab.category === "imaging" ? `Scan centre in ${lab.city}.` : `Medical laboratory in ${lab.city}.`);
    const staff = labStaff.find((s) => s.org === lab.key);
    const p = await provider(c, staff, staff.specialty === "Radiology" ? "Radiologist who reports X-rays and ultrasound scans." : "Laboratory doctor who checks and signs off test results.");
    await member(c, orgId, p.userId, "provider");
    for (const [index, [name, description, preparation, price, mode]] of labTests[lab.category].entries()) {
      const serviceId = await service(c, `test:${lab.key}:${index}`, {
        providerId: p.providerId, orgId, mode: "in_person", category: "clinical", price, name, description, preparation, minutes: 30,
      });
      await c.query(
        "INSERT INTO care_offerings(service_id,kind,mode,instructions,active) VALUES($1,$2,$3,$4,true) ON CONFLICT (service_id) DO UPDATE SET kind=EXCLUDED.kind,mode=EXCLUDED.mode,instructions=EXCLUDED.instructions,active=true",
        [serviceId, lab.category, mode, preparation],
      );
      count.slots += await slots(c, serviceId, p.providerId, [8 + index, 13 + index]);
      count.tests++;
    }
    count.labs++;
    count.doctors++;
  }

  for (const vendor of vendors) {
    const orgId = await organization(c, vendor, "equipment_vendor", `Medical equipment supplier in ${vendor.city}, with delivery.`);
    const owner = await user(c, `${vendor.key}-owner`, "vendor");
    await member(c, orgId, owner, "vendor");
    for (const [index, p] of products.filter((item) => item[0] === vendor.key).entries()) {
      const [, category, name, price, rent, deposit, install, warranty, specs] = p;
      await c.query(
        `INSERT INTO equipment_products(id,organization_id,sku,name,specifications,certification_reference,warranty_months,usage_guide,returns_policy,price_minor,rental_daily_minor,deposit_minor,stock,installation_available,active,compliance_approved,compliance_reference,category)
         VALUES($1,$2,$3,$4,$5,'DEMO-SON-CERT',$6,$7,$8,$9,$10,$11,25,$12,true,true,'demo-seed',$13)
         ON CONFLICT (organization_id,sku) DO UPDATE SET name=EXCLUDED.name,specifications=EXCLUDED.specifications,price_minor=EXCLUDED.price_minor,rental_daily_minor=EXCLUDED.rental_daily_minor,
           deposit_minor=EXCLUDED.deposit_minor,stock=GREATEST(equipment_products.stock,EXCLUDED.stock),installation_available=EXCLUDED.installation_available,active=true,compliance_approved=true,category=EXCLUDED.category,version=equipment_products.version+1`,
        [id(`eq:${vendor.key}:${index}`), orgId, `DEMO-EQ-${index + 1}`, `${name} (Demo)`, JSON.stringify(specs), warranty,
          "Read the leaflet in the box before first use. Ask the supplier to show you how it works on delivery.",
          "Unused items can be returned within 14 days in their original packaging. Rentals are collected at the end of the rental period.",
          naira(price), naira(rent), naira(deposit), install, category],
      );
      count.products++;
    }
    count.vendors++;
  }

  for (const [index, [title, body]] of articles.entries()) {
    await c.query(
      "INSERT INTO help_articles(id,title,body,published) VALUES($1,$2,$3,true) ON CONFLICT (id) DO UPDATE SET title=EXCLUDED.title,body=EXCLUDED.body,published=true,updated_at=now()",
      [id(`article:${index}`), title, body],
    );
    count.articles++;
  }
  return count;
}

/* ------------------------------------------------------------------ remove */

export async function remove(c) {
  const orgKeys = [...clinics, ...pharmacies, ...labs, ...vendors].map((o) => id(`org:${o.key}`));
  const userIds = (await c.query("SELECT id FROM users WHERE email LIKE $1", [`%@${DOMAIN}`])).rows.map((r) => r.id);
  const providerIds = (await c.query("SELECT id FROM provider_profiles WHERE user_id=ANY($1::uuid[])", [userIds])).rows.map((r) => r.id);
  const serviceIds = (await c.query("SELECT id FROM directory_services WHERE provider_id=ANY($1::uuid[])", [providerIds])).rows.map((r) => r.id);
  const articleIds = articles.map((_, index) => id(`article:${index}`));

  // Anything a tester has booked or ordered stays, so their history isn't broken: demo records are then hidden instead of deleted.
  await c.query("SAVEPOINT hard_delete");
  try {
    await c.query("DELETE FROM help_articles WHERE id=ANY($1::uuid[])", [articleIds]);
    await c.query("DELETE FROM care_offerings WHERE service_id=ANY($1::uuid[])", [serviceIds]);
    await c.query("DELETE FROM appointment_slots WHERE service_id=ANY($1::uuid[])", [serviceIds]);
    await c.query("DELETE FROM specialty_services WHERE service_id=ANY($1::uuid[])", [serviceIds]);
    await c.query("DELETE FROM directory_services WHERE id=ANY($1::uuid[])", [serviceIds]);
    await c.query("DELETE FROM pharmacy_products WHERE organization_id=ANY($1::uuid[])", [orgKeys]);
    await c.query("DELETE FROM equipment_products WHERE organization_id=ANY($1::uuid[])", [orgKeys]);
    await c.query("DELETE FROM organization_membership_roles WHERE organization_id=ANY($1::uuid[])", [orgKeys]);
    await c.query("DELETE FROM organization_memberships WHERE organization_id=ANY($1::uuid[])", [orgKeys]);
    await c.query("DELETE FROM directory_reviews WHERE provider_id=ANY($1::uuid[]) OR organization_id=ANY($2::uuid[])", [providerIds, orgKeys]);
    await c.query("DELETE FROM provider_profiles WHERE id=ANY($1::uuid[])", [providerIds]);
    await c.query("DELETE FROM partner_profiles WHERE organization_id=ANY($1::uuid[])", [orgKeys]);
    await c.query("DELETE FROM organizations WHERE id=ANY($1::uuid[])", [orgKeys]);
    await c.query("DELETE FROM user_roles WHERE user_id=ANY($1::uuid[])", [userIds]);
    await c.query("DELETE FROM users WHERE id=ANY($1::uuid[])", [userIds]);
    await c.query("RELEASE SAVEPOINT hard_delete");
    return "deleted";
  } catch {
    await c.query("ROLLBACK TO SAVEPOINT hard_delete");
    await c.query("UPDATE help_articles SET published=false WHERE id=ANY($1::uuid[])", [articleIds]);
    await c.query("UPDATE care_offerings SET active=false WHERE service_id=ANY($1::uuid[])", [serviceIds]);
    await c.query("UPDATE appointment_slots SET enabled=false WHERE service_id=ANY($1::uuid[])", [serviceIds]);
    await c.query("UPDATE directory_services SET active=false WHERE id=ANY($1::uuid[])", [serviceIds]);
    await c.query("UPDATE pharmacy_products SET active=false WHERE organization_id=ANY($1::uuid[])", [orgKeys]);
    await c.query("UPDATE equipment_products SET active=false WHERE organization_id=ANY($1::uuid[])", [orgKeys]);
    await c.query("UPDATE provider_profiles SET status='suspended' WHERE id=ANY($1::uuid[])", [providerIds]);
    await c.query("UPDATE partner_profiles SET status='suspended' WHERE organization_id=ANY($1::uuid[])", [orgKeys]);
    await c.query("UPDATE users SET status='suspended' WHERE id=ANY($1::uuid[])", [userIds]);
    return "hidden (some demo records are linked to test bookings or orders, so they were switched off instead of deleted)";
  }
}

/* ------------------------------------------------------------------ main */

async function main() {
  const connectionString = process.env.DIRECT_DATABASE_URL;
  if (!connectionString) throw new Error("missing configuration");
  const url = new URL(connectionString);
  if (!["postgres:", "postgresql:"].includes(url.protocol) || url.hostname.includes("-pooler") ||
      (!["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) && url.searchParams.get("sslmode") !== "verify-full")) throw new Error("invalid configuration");
  const client = new Client({ connectionString, connectionTimeoutMillis: 5000, statement_timeout: 60000 });
  await client.connect();
  try {
    await client.query("BEGIN");
    if (REMOVE) {
      const result = await remove(client);
      await client.query("COMMIT");
      process.stdout.write(`Demo data ${result}.\n`);
    } else {
      const count = await seed(client);
      await client.query("COMMIT");
      process.stdout.write(
        `Demo data ready:\n` +
          `  ${count.doctors} doctors (${doctors.length} clinicians + ${labStaff.length} lab and scan doctors), ${count.services} consultation services\n` +
          `  ${count.clinics} clinics and hospitals\n` +
          `  ${count.pharmacies} pharmacies with ${count.medicines} medicines\n` +
          `  ${count.labs} labs and scan centres with ${count.tests} tests\n` +
          `  ${count.wellness} wellness services\n` +
          `  ${count.vendors} equipment suppliers with ${count.products} products\n` +
          `  ${count.articles} help articles\n` +
          `  ${count.slots} new appointment times over the next 14 days\n`,
      );
    }
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    await client.end();
  }
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) main().catch((error) => {
  // Only the error's code and message are shown: never connection details.
  const detail = error && typeof error === "object" ? [error.code, error.message].filter(Boolean).join(": ") : "";
  process.stderr.write(`Demo seed failed. ${detail.replace(/postgres(ql)?:\/\/\S+/g, "[database url]")}\n`);
  process.exitCode = 1;
});
