# Customer Data Change Checklist

Use this checklist before implementing any Lumosyn module that touches customer
or lead data.

## Data Audit

- [ ] What customer data does this touch?
- [ ] Where is it stored?
- [ ] Who can read it?
- [ ] Is it server-side only?
- [ ] Does it expose anything publicly?
- [ ] Does it require privacy/security docs update?
- [ ] Does it require retention/deletion/export consideration?
- [ ] Does it require new environment variables?
- [ ] Does it require token rotation?
- [ ] Does it affect App Store / Play Store privacy disclosures later?

## Approval Notes

- [ ] The change follows `docs/security/data-stewardship-rules.md`.
- [ ] No public lead/customer read API is added.
- [ ] No client-side Supabase customer/lead read is added.
- [ ] Any new secret is documented without exposing its value.
- [ ] Any temporary token seen in a screenshot or shared context is treated as
  exposed and not reused.

## Completed Module Notes

### Module 12B: WhatsApp Welcome Message Activation

- [x] Sends only the consent-based `lumosyn_welcome_message` template after a successful estimate save.
- [x] Adds customer-level welcome audit fields through `docs/supabase/module12b-whatsapp-welcome-message.sql`.
- [x] No public lead API added.
- [x] No client-side customer data read/write added.
- [x] No private customer details, recommendation details, budget, internal note, follow-up status, or HQ link sent in the welcome message.
- [x] WhatsApp token and send logic remain server-side only.
- [x] Sending is blocked unless `WHATSAPP_ENABLED=true`, config exists, consent/status is allowed, and no previous welcome timestamp exists.

### Module 16: Appliance Quantities

- [x] Touches assessment data by adding `assessments.appliance_quantities`.
- [x] Stores selected appliance quantities as user-provided estimate context.
- [x] Access remains server-side/internal only through the existing estimate API and secured HQ data path.
- [x] No public lead API added.
- [x] No client-side Supabase customer/lead read added.
- [x] No new environment variables or secrets added.
- [x] Privacy, data-flow, rebuild, and Supabase documentation updated.

### Module 17: Quantity-Aware Recommendation Engine

- [x] Reads `appliance_quantities` for recommendation logic when present.
- [x] No new customer data field added.
- [x] No public lead API added.
- [x] No client-side customer/lead database read added.
- [x] No new environment variables or secrets added.
- [x] Privacy docs reviewed.

### Module 18: HQ Quantity Display

- [x] Reads existing `appliance_quantities` for HQ display only.
- [x] No new customer data field added.
- [x] No schema change added.
- [x] No public lead API added.
- [x] No client-side customer/lead read added.
- [x] Privacy/security docs reviewed.

### Module 19: Lead Follow-Up Controls

- [x] Adds internal follow-up fields to `assessments`.
- [x] Touches customer-linked data.
- [x] Access remains protected/server-side HQ only.
- [x] No public lead API added.
- [x] No client-side customer/lead Supabase read/write added.
- [x] Privacy docs updated.

### Module 19 Polish: Compact HQ CRM Controls

- [x] Changed CRM presentation only.
- [x] No new customer data fields added.
- [x] No public lead API added.
- [x] No client-side customer/lead database read/write added.

### Module 20: Internal Alerts Foundation

- [x] Reads new assessment context to send a privacy-safe internal alert.
- [x] No new customer data field added.
- [x] No public lead API added.
- [x] No client-side customer/lead database read/write added.
- [x] No full PII sent in alert payload.
- [x] Privacy/security docs updated.

### Module 21: Customer Identity And Lead Cleanup

- [x] Touches customer identity by adding `customers.phone_normalized`.
- [x] Touches assessment data by adding `is_archived`, `archived_at`, and `archived_reason`.
- [x] Future submissions match customers by normalized phone before creating a customer.
- [x] Repeat submissions create new assessments under the resolved customer.
- [x] Existing duplicate customers are not auto-merged.
- [x] No permanent delete added.
- [x] No public lead API added.
- [x] No client-side customer/lead database read/write added.
- [x] `lead_assessments` remains revoked from `anon` and `authenticated`.

### Module 22: Battery Reservations

- [x] Touches customer data: adds `public.reservations` with name, WhatsApp, normalized phone, parish, what they want to run, backup needed, existing inverter, timing, delivery window, status and campaign attribution.
- [x] Links to an existing customer by normalized phone, or creates a customer. Existing customer rows are not edited.
- [x] Stored in Supabase; written only by the server route `/api/reservations` with the service role.
- [x] Read only by protected HQ server code (`lib/hq/getHqReservations.ts`). The public page reads only a count of confirmed slots.
- [x] No public lead/reservation read API added. The route returns only `ok` and `kind`.
- [x] No client-side Supabase customer/lead read or write added.
- [x] RLS enabled with no policies; access revoked from `anon` and `authenticated`.
- [x] Internal alert contains no name, phone, parish or free text.
- [x] Explicit WhatsApp contact consent required on the form.
- [x] No payment data collected. No new environment variables or secrets.
- [x] Estimate-to-reserve handoff keeps the visitor's own answers in their browser's `sessionStorage` only (6-hour expiry, cleared after reserving). No PII in URLs; the server never reads it; the API still validates every field.
- [x] Adds `assessments.parish` and `assessments.install_preference` (user-provided, internal only). The estimate route retries without them if the columns are missing, so saves keep working before the SQL is run.
- [x] Save errors are logged with the database error code and message only, never customer fields.
- [ ] Retention: decide how long to keep cancelled and waitlist rows before a privacy policy is published.
