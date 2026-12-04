Health Aid: Product Requirements Document (PRD)
Version: 1.1 (Draft) | Platform (current build): Web app and portals | Status: For stakeholder review
Changes from v1.0: expanded telehealth specialties, build scope limited to web app and portals, mobile apps moved to a later phase.
1. Overview
Health Aid is a digital healthcare hub that connects users to partner hospitals and clinics, pharmacies, laboratories, imaging centers, preventive and wellness providers, and medical equipment suppliers. It offers telehealth across a wide range of specialties, with built-in payments for services and products.
Vision: One trusted place where anyone can find, book, consult, buy and pay for healthcare.
Mission: Make quality healthcare easier to access, more affordable to navigate and more continuous for patients and families.
2. Problem Statement
• Patients move between separate facilities, pharmacies and labs with no single record or booking point.
• Finding a verified provider, comparing prices and checking availability is time-consuming.
• Many people delay care because of travel, cost uncertainty or stigma, especially for mental and reproductive health.
• Buying medicines, consumables and equipment from unverified sellers carries safety risks.
• Results, prescriptions and follow-ups are scattered across paper and chat apps.
3. Goals and Success Metrics
Goal
Metric
Target (12 months after launch)
Adoption
Registered users
To be set with business team
Engagement
Monthly active users / registered users
35%+
Access
Users completing a booking, consultation or order within 30 days of sign-up
50%+
Telehealth
Consultation completion rate
90%+
Commerce
Order fulfilment on time
95%+
Quality
Average provider rating
4.3 / 5+
Retention
90-day returning users
40%+
Reliability
Platform uptime
99.9%
Payments
Payment success rate
97%+
4. Scope
Current build: web app and portals
• Patient web app (responsive for phones and tablets)
• Partner portal for hospitals, clinics, labs, imaging centers, pharmacies and vendors
• Provider workspace for doctors, dentists, psychiatrists, counsellors, nurses and other clinicians
• Admin back office
• API-first backend, so mobile apps can be added later without rework
In scope (v1)
• User accounts, profiles and family members
• Directory and booking for hospitals, clinics, labs, imaging, preventive and wellness services
• Online pharmacy and medical equipment and consumables store
• Telehealth (video, audio, chat) across the specialties in section 6
• Electronic prescriptions and lab and imaging results delivery
• Payments, refunds, wallet and receipts
• Notifications, reviews and support
Later
• iOS and Android apps
Out of scope and non-goals (v1)
Emergency ambulance dispatch, health insurance underwriting, AI-based diagnosis, insurance claims processing, wearable device integrations, inpatient management systems, international shipping.
5. Target Users and Personas
1.  Patient: adults seeking consultations, tests, medicines and preventive care.
2.  Caregiver or family account holder: manages care for children, elderly parents or dependants.
3.  Healthcare provider: doctors, specialists, dentists, psychiatrists, counsellors, nurses and physiotherapists delivering care on the platform.
4.  Partner facility admin: staff at hospitals, clinics, labs, imaging centers and pharmacies managing listings, schedules and orders.
5.  Equipment and consumables vendor: supplies medical devices and consumables.
6.  Health Aid administrator: internal team handling onboarding, verification, support, finance and compliance.
6. Telehealth Specialties
Specialties are managed as configurable data, so new ones can be added without rebuilding the platform. Each has its own intake form.
Specialty
Format
Notes
Primary care
Video, audio, chat
First point of contact
Internal medicine
Video, audio, chat
Adult chronic and general conditions
Counselling
Video, audio, chat
Enhanced privacy, risk screening
Psychiatry
Video, audio, chat
Enhanced privacy, prescribing limits
Dental
Video, photo upload
Referral to partner dental clinics for procedures
Eye care
Video, photo upload
Referral for tests and procedures
ENT
Video, photo upload
Referral for examination
Dermatology and skin care
Video, photo upload
Photo-based assessment
Gynaecology and obstetrics
Video, audio, chat
Enhanced privacy, antenatal follow-up
Sexual and reproductive health
Video, audio, chat
Enhanced privacy, discreet entry point
Urology
Video, audio, chat
Enhanced privacy, referral for examination
Neurology
Video, audio, chat
Consult and follow-up, referral for tests
Surgery
Video consultation
Pre-operative and post-operative consults, second opinions; no procedures
Physiotherapy and rehabilitation
Video, programmes
Exercise programmes and progress tracking
Nursing services
In-person home visits
Booked and dispatched, not a video consult
Beauty and wellness
Booking and video
Separate catalogue from clinical care
Specialties that need a physical examination work as consultation, triage, second opinion and follow-up, with referral to a partner facility.
7. Functional Requirements
Priority key: P0 = launch-critical, P1 = important, P2 = later release.
7.1 Onboarding and Account Management
ID
Requirement
Priority
ACC-1
Sign up and sign in via phone number or email with OTP verification
P0
ACC-2
Optional social login
P1
ACC-3
Profile with demographics, allergies, chronic conditions and emergency contact
P0
ACC-4
Family and dependant profiles under one account with permission controls
P1
ACC-5
Consent capture for data processing, telehealth and data sharing with providers
P0
ACC-6
Multi-language support and accessible design
P1
7.2 Search and Discovery
ID
Requirement
Priority
DIS-1
Unified search across providers, facilities, services, medicines and products
P0
DIS-2
Filters: location, specialty, price range, rating, availability, language, provider gender
P0
DIS-3
Map and list views of nearby facilities
P0
DIS-4
Verified-partner badge on every listing
P0
DIS-5
Service pages with description, prices, preparation instructions and reviews
P0
DIS-6
Personalised recommendations and preventive screening reminders
P2
DIS-7
Symptom-to-specialty guidance that suggests which specialist to see (not a diagnosis)
P1
7.3 Hospitals and Clinics
ID
Requirement
Priority
HOS-1
Facility profiles: services, specialists, hours, location, accepted payment methods
P0
HOS-2
Appointment booking with real-time slots, rescheduling and cancellation
P0
HOS-3
Reminders by web push, SMS and email
P0
HOS-4
Digital check-in and queue status
P2
HOS-5
Post-visit summary shared to the patient's health record
P1
7.4 Laboratory and Imaging
ID
Requirement
Priority
LAB-1
Browse tests and packages with prices and preparation instructions
P0
LAB-2
Book an at-center visit or home sample collection with a time slot
P0
LAB-3
Upload a doctor's request, or order via a Health Aid consultation
P1
LAB-4
Secure delivery of results (PDF and structured values) with trend view
P0
LAB-5
Imaging booking (X-ray, ultrasound, CT, MRI) with report and image link delivery
P0
LAB-6
Result-ready notifications and one-click share with a provider
P1
7.5 Pharmacy
ID
Requirement
Priority
PHA-1
Medicine catalogue with prescription-only items clearly flagged
P0
PHA-2
Prescription upload or e-prescription linking, with pharmacist verification before dispatch
P0
PHA-3
Cart, checkout, delivery or pickup selection and order tracking
P0
PHA-4
Substitution suggestions with pharmacist and patient approval
P1
PHA-5
Refill reminders and repeat orders
P1
PHA-6
Drug interaction and allergy warnings at checkout
P1
PHA-7
Cold-chain and controlled-substance handling per regulation
P1
7.6 Preventive, Wellness and Hygiene Services
ID
Requirement
Priority
PRE-1
Booking for vaccinations, screening packages, dental cleaning, eye checks and wellness programmes
P0
PRE-2
Vaccination records and schedule reminders, including children
P1
PRE-3
Health education articles, short videos and checklists
P1
PRE-4
Personal hygiene and wellness product category in the store
P1
PRE-5
Corporate and group wellness bookings
P2
WEL-1
Beauty and wellness catalogue and booking, kept separate from clinical search by default
P1
7.7 Medical Equipment and Consumables
ID
Requirement
Priority
EQP-1
Catalogue with specifications, certifications, warranty and usage guides
P0
EQP-2
Purchase flow with delivery, installation request and returns policy
P0
EQP-3
Rental option for equipment
P2
EQP-4
Bulk ordering and business accounts for clinics and care homes
P2
EQP-5
Vendor verification and compliance documents required before listing
P0
7.8 Telehealth
ID
Requirement
Priority
TEL-1
Consultation across all specialties in section 6, managed as configurable data
P0
TEL-2
Modes: video, audio and secure chat, with low-bandwidth fallback
P0
TEL-3
Scheduled and on-demand consultations with a waiting room
P0
TEL-4
Pre-consultation intake form, with specialty-specific questions
P0
TEL-5
In-consult tools: notes, e-prescription, lab and imaging orders, referral to partner facility
P0
TEL-6
Post-consult summary, follow-up scheduling and care plan
P0
TEL-7
Mental health safeguards: risk screening, crisis escalation protocol, local emergency contacts
P0
TEL-8
Enhanced privacy for counselling, psychiatric, reproductive and related records: restricted visibility, user-controlled sharing, discreet notifications
P0
TEL-9
Photo upload for assessment (dental, dermatology, ENT, eye), with referral to partner facilities
P1
TEL-10
Session recording off by default; only with explicit consent where permitted
P0
TEL-11
Prescribing rules enforced by provider licence and jurisdiction
P0
TEL-12
Group therapy and support groups
P2
TEL-13
Nursing services: booking and dispatch for in-person home visits
P1
TEL-14
Physiotherapy programmes: exercise plans, sessions and progress notes
P1
TEL-15
Emergency disclaimer and redirection to local emergency services
P0
7.9 Payments and Wallet
ID
Requirement
Priority
PAY-1
Pay via cards, mobile money, bank transfer and local payment methods
P0
PAY-2
Transparent pricing with taxes, fees and delivery costs shown before payment
P0
PAY-3
Health Aid wallet for top-up, refunds and promotional credits
P1
PAY-4
Refunds and cancellations per partner policy, with clear status
P0
PAY-5
Digital receipts, invoices and downloadable statements
P0
PAY-6
Split payments and automated settlement to partners, net of commission
P0
PAY-7
Fraud detection and PCI-DSS compliant processing through a certified gateway
P0
PAY-8
Instalments, insurance co-pay or HMO integration
P2
7.10 Health Records
ID
Requirement
Priority
REC-1
Personal health record: visits, prescriptions, results, vaccinations, notes
P0
REC-2
User-controlled sharing with providers (time-limited, revocable)
P0
REC-3
Upload and organisation of external documents
P1
REC-4
Export of records in PDF and standard formats such as FHIR
P2
7.11 Notifications, Reviews and Support
ID
Requirement
Priority
NOT-1
Web push, SMS, email and in-app notifications with user preferences
P0
REV-1
Verified ratings and reviews after completed services
P1
SUP-1
In-app support chat, ticketing and complaint escalation
P0
SUP-2
FAQs and help center
P1
8. Partner, Provider and Admin Portals
• Partner portal (web): onboarding and document upload, service and price management, availability calendars, order and booking management, result and report upload, inventory sync for pharmacies and vendors, payouts and reports.
• Provider workspace (web): schedule management, consult room, patient history with consent, e-prescribing, referrals, programmes for physiotherapy, earnings.
• Admin back office (web): partner and provider verification with licence checks per specialty, content moderation, user and order management, dispute and refund handling, commission and pricing rules, analytics dashboards, audit logs, role-based access.
9. Key User Journeys
1.  Book a telehealth consultation: choose specialty, pick provider and time, complete intake, pay, join session, receive prescription and notes, order medicines or book tests.
2.  Lab test with home collection: search test, select slot and address, pay, sample collected, result notification, share with doctor.
3.  Order medicines: upload prescription, pharmacist verifies, pay, track delivery, refill reminder.
4.  Buy equipment: browse, compare specs, checkout, delivery and installation, warranty record.
5.  Mental health support: discreet booking, screening, session, follow-up plan, with crisis escalation if risk is flagged.
6.  Specialist consult with referral: choose specialty, upload photos if needed, consult, receive referral to a partner facility, book the visit.
7.  Home nursing visit: choose service, enter address, pay, nurse visit, visit notes added to record.
10. Non-Functional Requirements
Area
Requirement
Performance
Key pages load in under 3 seconds on 4G; search results under 2 seconds
Availability
99.9% uptime; graceful degradation when a partner system is offline
Scalability
Support peak concurrent consultations and order surges
Security
Encryption in transit and at rest, role-based access, MFA for staff, regular penetration testing, full audit trails
Privacy
Data minimisation, consent management, user data export and deletion, data residency as required
Accessibility
WCAG 2.1 AA; large text, screen readers and low-literacy design
Compatibility
Latest two versions of major browsers; responsive on phones and tablets
Connectivity
Low-bandwidth mode with audio-first fallback
Localisation
Multi-language, local currency, date and measurement formats
Observability
Monitoring, alerting and error reporting with privacy controls
11. Regulatory, Compliance and Safety
Healthcare regulations vary by country, so the launch markets must be confirmed early. The platform must address, at minimum:
• Health data protection: applicable laws such as local data protection statutes, GDPR or HIPAA
• Telemedicine rules: provider licensing per specialty, cross-border consultation limits and prescribing restrictions
• Pharmacy and device regulation: licensed pharmacists, prescription controls and approved medical devices only
• Payments: PCI-DSS and local financial regulations (KYC and AML for the wallet)
• Provider verification: licence checks and periodic re-validation for all providers and partners
• Clinical safety: emergency disclaimer and redirection, clear scope of what telehealth can and cannot treat
• Beauty and wellness: separate rules from clinical care for the providers and products listed
• AI features: assistive only, clearly labelled, never presented as diagnosis
• Terms and consent: terms of service, privacy policy and telehealth consent
A qualified legal and compliance advisor should review this section before development begins.
12. Technical Considerations (high level)
• Next.js web app and portals, responsive for phones and tablets
• API-first modular backend (Node.js), with a module for each domain: users, bookings, commerce, telehealth, payments, records
• PostgreSQL database with encrypted file storage
• Telehealth video through a certified WebRTC provider
• Integrations: Paystack payments, SMS and email, maps, and partner systems through APIs or manual portal entry initially
• Assistive AI features: smart search, symptom-to-specialty guidance, intake summaries, support assistant
• Cloud hosting with backups and disaster recovery
Detailed architecture is in the Engineering Document.
13. Design and UX Principles
• Simple, calm, trustworthy visual language, with a clear distinction between emergency and routine care
• Few clicks to book, consult or reorder
• Prominent verified-provider badges and price transparency
• Plain-language health information
• Discreet entry points for mental and reproductive health
• Wireframes and prototypes to be linked here once available
14. Release Plan
Phase
Focus
Key deliverables
Phase 0: Discovery
Research and validation
User interviews, partner agreements, regulatory review, final PRD
Phase 1: MVP (web)
Core access
Accounts, provider directory, booking, telehealth for primary care and counselling, payments, basic records, partner portal, provider workspace, admin
Phase 2: Specialties and commerce
Breadth
Expanded telehealth specialties, pharmacy, labs and imaging with results, preventive services, wallet
Phase 3: Scale
Depth and growth
Equipment marketplace and rentals, beauty and wellness, family features, insurance and HMO, subscriptions, personalised recommendations, advanced analytics
Later
Mobile
iOS and Android apps
Phase timelines to be estimated with the engineering team after discovery.
15. Revenue Model (to be validated)
• Commission on bookings, consultations and orders
• Telehealth consultation fees (platform share)
• Partner subscription or featured-listing fees
• Delivery and home-collection fees
• Corporate wellness and subscription plans
16. Risks and Mitigations
Risk
Mitigation
Regulatory delays or licensing gaps
Early legal review; launch in phased markets
Low partner onboarding or poor data quality
Dedicated onboarding team; simple portal; start with anchor partners
Patient safety incidents
Verified providers only, clinical governance, escalation protocols, pharmacist checks
Too many specialties at launch, thin provider supply
Launch specialties in phases, based on available licensed providers
Data breach
Strong security controls, audits, incident response plan
Counterfeit or substandard products
Vendor vetting, supplier documentation, traceability
Low trust or adoption
Verification badges, reviews, transparent pricing, trusted partner brands
Connectivity limits
Low-bandwidth and audio-first modes
Payment failures or disputes
Multiple payment options, clear refund policy, dispute workflow
17. Assumptions and Dependencies
• Enough partner hospitals, labs, pharmacies and vendors can be signed before launch
• Licensed providers are available for telehealth in each offered specialty
• Reliable delivery and home sample collection logistics (in-house or third party)
• Payment gateway and telehealth video providers are contracted
18. Open Questions
1.  Which countries or cities will Health Aid launch in first?
2.  Will Health Aid employ its own providers, onboard independent ones, or both?
3.  Who handles delivery and home sample collection: Health Aid or partners?
4.  Which payment methods are most used by the target audience?
5.  Is insurance or HMO integration needed at launch?
6.  What are the emergency protocols for urgent and crisis cases?
7.  What is the commission structure for each partner category?
8.  Which telehealth specialties go live at launch, and which follow later?
9.  Who delivers nursing services: Health Aid staff or partner nurses?
10.  When should the mobile apps be built?
19. Glossary
• PRD: Product Requirements Document
• HIS / LIS / PACS: Hospital Information System / Laboratory Information System / Picture Archiving and Communication System
• FHIR: Fast Healthcare Interoperability Resources, a standard for exchanging health data
• KYC / AML: Know Your Customer / Anti-Money Laundering
• WCAG: Web Content Accessibility Guidelines 