# ANCHOR launch gate checklist

## Brand, ownership and finance
- [ ] Confirm ANCHOR name and logo rights for micromobility technology; search relevant USPTO trademarks.
- [ ] Decide exact public domain; check **availability and renewal price** before paying.
- [ ] Purchase domain in authorized owner's registrar account; enable renewal protection and 2FA.
- [ ] Agree who owns GitHub repository, domain, hosting, database, billing accounts and subscriber data.

## Website and functionality
- [x] Responsive public homepage using supplied logo.
- [x] Demo Dashboard / My Garage / Security Center / Find My / Theft Reports / Pilot Feedback / Settings.
- [x] Browser-only demo persistence and clear simulated-event labeling.
- [x] User-provided Apple lost-item share link validation and privacy warnings.
- [x] Printable owner-provided incident summary (browser print-to-PDF).
- [x] GitHub CI and Vercel static config.
- [ ] Connect actual GitHub repository to Vercel and verify all routes and mobile breakpoints on live HTTPS.
- [ ] Run accessibility audit, keyboard navigation, link checks, performance test on public domain.

## Cloud and security
- [x] Supabase migrations for private devices/events/reports/feedback and owner-scoped RLS.
- [x] Device credential provisioning + hashed per-device tokens in server-only table.
- [x] Token-protected event ingestion, 30s duplicate suppression, portal-armed alert guard.
- [x] Account deletion Edge Function and UI confirmation.
- [x] OneSignal ES256 signed identity JWT endpoint and web-client integration.
- [ ] Configure actual Supabase URL, anon/publishable key, Auth email confirmations, allowed origins/redirects.
- [ ] Verify RLS with separate registered accounts A and B; attempt cross-account access (must fail).
- [ ] Deploy and exercise Edge functions in staging; test account deletion and confirm cascade.
- [ ] Set OneSignal REST key and JWT private PEM only as server secrets; enable identity verification.
- [ ] Verify iOS Home Screen push and desktop/Android push end-to-end on final domain.
- [ ] Review data retention, threat model, abuse/spam, recovery process, and privacy of Find My shared URL.

## Hardware and safety
- [ ] Verify exact Nate board, motion alarm function, broken buzzer wire, RF/Bluetooth repeater part and protocol.
- [ ] Add a tested internet gateway or actual device integration; **do not infer internet from RF/BLE alone**.
- [ ] Record verified `source=hardware` events and push delivery evidence.
- [ ] Measure alarm reliability, notification delay, battery life, motion false positives.
- [ ] Validate mounting, waterproofing, charging/battery safety; obtain approvals required before selling hardware.

## Legal and pilot
- [ ] Replace draft privacy / terms pages with legal-reviewed, public policies and actual verified support/contact email.
- [ ] Obtain consent before collecting personally identifying vehicle details/Apple links.
- [ ] Confirm formal campus pilots and access with appropriate GT office; no claimed GTPTS/GTPD integrations.
- [ ] Define and run at least 2-day pilot with consenting testers; distinguish mock and true tests.
- [ ] Record pilot sample size, completion rate, actual user feedback and limitations for pitch.
- [ ] Only turn on commercial signup/sales when technical, privacy, legal, hardware and billing readiness verified.
