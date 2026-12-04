# Video, email and maps options

Researched 2026-12-02 using official vendor pages. Recommendations are engineering judgments for a web-first MVP, not selected vendors or proof of suitability for Nigerian health-data processing. Published rates are USD, may change, and exclude taxes, currency conversion and separately priced services.

## Proposed shortlist

Evaluate **Daily + Resend + Google Maps** first. Compare against Twilio/Agora, Postmark/SES and Mapbox during sandbox validation. Keep all vendors behind the adapters required by ENGINEERING.md. No accounts, paid subscriptions or contracts have been created.

## Video and audio

| Option | Published pricing evidence | Assessment for Health Aid |
| --- | --- | --- |
| Daily — proposed first evaluation | 10,000 free minutes/month; standard video rate $0.004 per participant-minute and audio-only $0.00099, with volume discounts. Offers Prebuilt and SDK options. [Official pricing](https://www.daily.co/pricing/video-sdk/) | Evaluate Prebuilt for initial delivery and the SDK for custom consultation UI. Its separate audio-only rate fits an audio-first option. A session that sends video even once is charged at video rate, so fallback does not necessarily lower that session's cost. |
| Twilio Video | Starts at $0.004 per participant-minute; recording and other extras are separate. [Official pricing](https://www.twilio.com/en-us/video/pricing) | Alternative if the team prefers Twilio's SDK and operational tooling. Twilio confirms Video remains supported and under active development. [Official FAQ](https://www.twilio.com/docs/video/faq) |
| Agora | Audio $0.99/1,000 participant-minutes; HD video $3.99/1,000, Full HD $8.99/1,000. [Official pricing](https://www.agora.io/en/pricing/video-calling/) | Evaluate as an alternative, including resolution-based cost and connectivity behavior on target networks. Do not assume Nigeria call quality from global marketing claims. |

Illustrative usage: 1,000 two-person consultations lasting 20 minutes = 40,000 participant-minutes. At $0.004, gross video usage is $160 before allowances or discounts. Applying Daily's advertised 10,000 free minutes would yield approximately $120 if the account and chosen plan qualify. Recording, healthcare-plan extras, support and taxes are excluded. This is not a quote or a full operating budget.

Validation before selection: mobile Safari/Chrome and desktop browser compatibility, Nigerian network conditions, reconnects, video-to-audio fallback, expiring room tokens, unauthorized join attempts, recording disabled, data processing terms, retention, hosting locations and support escalation. Confirm durable clinical chat separately; do not assume the video SDK provides the complete chat record workflow. Vendor HIPAA marketing does not establish Nigerian legal compliance.

## Transactional email

| Option | Published evidence | Assessment for Health Aid |
| --- | --- | --- |
| Resend — proposed first evaluation | REST API/SDK support, React Email, signed webhook events, a free-plan daily limit of 100, and listed 30-day retention on standard plans. [Official pricing/features](https://resend.com/pricing) | Candidate for the TypeScript/React stack. Validate OTP delivery and sending limits before committing; confirm current paid-plan cost in the vendor calculator. |
| Postmark | At the displayed 10,000-email tier, Basic is $15/month with $1.80/1,000 overage; developer plan allows 100 emails/month. Default message retention is 45 days. [Official pricing](https://www.postmarkapp.com/pricing) | Alternative for transactional messaging. Review message retention and test delivery to actual recipient providers; do not infer deliverability from vendor claims alone. |
| Amazon SES | Published Essentials starting tier is $0.16/1,000 emails, with separate pricing for other plans and extras. [Official pricing](https://aws.amazon.com/ses/pricing/) | Cost-focused candidate, especially if hosting is on AWS. Compare the full configuration and operating effort, not only per-email price. |

Use email for discreet account and appointment notifications with authenticated links. Do not put clinical notes, diagnosis, prescriptions or sensitive specialty labels in subject lines or email bodies. Before selection, test sender-domain authentication, OTP latency, bounce/complaint processing, duplicate-event handling, template rendering and delivery monitoring. Confirm retention and processing terms. Keep SMS as an independently configured channel, not an assumed guaranteed fallback.

## Maps and address search

| Option | Published evidence | Assessment for Health Aid |
| --- | --- | --- |
| Google Maps — proposed first evaluation | Dynamic Maps includes a 10,000-event monthly free cap; the next tier is $7/1,000 events. Places, autocomplete and geocoding use separate SKUs. [Official pricing](https://developers.google.com/maps/billing-and-pricing/pricing) | Evaluate for facility discovery and address lookup. Confirm actual Nigerian facility/address coverage using a representative sample; no coverage superiority has been established here. |
| Mapbox | Offers GL JS, custom styling, geocoding, search and address autofill; pricing varies by product and usage. [Official pricing](https://www.mapbox.com/pricing) | Alternative where custom map presentation is valuable. Estimate map-load and search costs separately, then test the same Nigerian addresses. |

Illustration: 20,000 Google Dynamic Maps events at the published first-tier rate would cost approximately $70 after its 10,000-event free cap, excluding all search/geocoding and other SKUs. This is not a total maps budget.

Store verified partner coordinates in Health Aid. Provide map and list views, user-correctable address pins and a list fallback when maps fail. Restrict browser keys by allowed origins/APIs, protect server secrets, set budgets/quotas, and review attribution and storage/caching terms. Send only location data needed by the map service, never clinical search context or patient health records.

## Remaining selection work

- [x] Research official options and document a proposed shortlist.
- [ ] Confirm expected monthly consultations, duration, email volume, map loads and address-search volume.
- [ ] Select vendors after sandbox tests and processing/contract review.
- [ ] Configure accounts, sender domain, scoped credentials, billing alerts and environments.
- [ ] Record chosen vendors and plan limits in an accepted architecture decision.
