# Launch decisions

Recorded 2026-12-02 from the project owner's answers and `prd.md` (v1.1 Draft). Confirmed answers below are distinct from draft PRD scope and proposals. No supplier contracts or operational policies were approved by this update.

| Area | Recorded decision | Remaining detail |
| --- | --- | --- |
| Market | Nigeria | Initial cities/service coverage not specified. Do not assume nationwide physical service coverage. |
| Currency | NGN | No additional currency requested. Store kobo as integers. |
| Language | Not confirmed | English is a proposed initial interface language, not an approved language scope. |
| Provider model | Both employed and independent providers | Capture affiliation separately from clinical roles and organization access. |
| Partner categories | PRD lists hospitals, clinics, labs, imaging centres, pharmacies and equipment vendors, with preventive/wellness providers | Initial participating categories and named partners remain unconfirmed. |
| Launch specialties | PRD section 14 specifies primary care and counselling for Phase 1 | Provisional baseline from draft PRD; resolve conflict with its all-specialty P0 requirement TEL-1 and engineering launch list. |
| External providers | Research requested; recommendations documented in `provider-options.md` | Final vendor selection, accounts, credentials and contracts remain open. |
| Crisis escalation | Owner answered “partners” and confirmed a protocol exists | Obtain the approved protocol, version, named accountable contacts, coverage hours, fallback path and verified local emergency contact sources. The protocol has not been reviewed. |
| Commercial policies | Admin will determine commissions, cancellation/refund/no-show rules, settlements, taxes and pricing | Actual values, partner-policy precedence and effective dates remain pending. Admin ownership does not establish tax treatment. |

## Implementation consequences

- Model employed and independent affiliations without weakening licence verification or consent requirements.
- Make commercial rules admin-managed with permissions, audit history, effective dates and validation. Record the policy version and price breakdown accepted at checkout so later edits do not silently change existing bookings. This is a proposed implementation design, not approved financial policy.
- Keep tax configuration tied to an approved business/compliance decision; do not invent tax rates or exclusions.
- Require configured policies before enabling affected paid services. Do not silently interpret missing policy as zero commission, free cancellation or immediate settlement.
- For crisis escalation, implement the partner-approved workflow only after receiving its actual content; do not infer clinical thresholds or emergency numbers.
- “Partners” answered the crisis-ownership question. It does not confirm who handles delivery, sample collection or nursing dispatch.

## PRD reconciliation

The supplied file is v1.1 Draft, not v1.0. Its requirement IDs are mapped in [requirements traceability](../requirements/prd-traceability.md).

1. PRD section 14 limits Phase 1 telehealth to primary care and counselling; TEL-1 and the engineering launch list describe broader specialty coverage.
2. PRD section 14 puts equipment in Phase 3; engineering section 6 puts it in Phase 2.
3. Labs, pharmacy, preventive services and equipment carry P0 labels even though release plans defer them beyond Phase 1. Priority and delivery phase must be agreed separately.
4. Photo upload, nursing, physiotherapy and beauty/wellness have P1 labels but broader specialty rules mention them. Map their release dependency rather than treating every specialty feature as Phase 1.
5. The PRD explicitly requires on-demand consultations (TEL-3), in-app notifications (NOT-1), and support chat (SUP-1). These were incomplete or conditional in the original task list and are now explicit follow-up tasks.

Do not silently overwrite either source document. Resolve these release differences with the project owner before declaring the launch scope signed off.

## Follow-up decisions — 2026-12-03

See [release boundaries and privacy decisions](release-and-privacy-decisions.md) for tasks 22–29, evidence, responsible roles and pending confirmations. Insurance/HMO remains Phase 3; store builds are corrected to web builds; later commerce fulfilment has separate acceptance gates. The project owner subsequently approved the AI deferral and privacy rules on 2026-12-03; implementation and clinical/legal review remain separate tasks.

## Owner approval — 2026-12-03

The owner approved the release/privacy document, chose NVIDIA as the AI model direction, and confirmed a mixed external-company/in-house logistics model. Exact model/deployment, named logistics operators and service-specific assignments remain open. This does not establish a clinical operator for sample collection or nursing. See the updated release/privacy register and task follow-ups.
