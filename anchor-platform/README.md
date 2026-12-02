# ANCHOR — Secure Your Ride

> **Public-facing website and production-gated account UI. Actual account provisioning, hardware telemetry and push delivery require configuration and end-to-end validation.**
>
> ANCHOR combines a premium public website, a responsive owner workspace, private scooter records, an optional cloud backend, security-event collection, Apple Find My handoff, printable incident summaries, and opt-in web push notifications. Hardware integration, identity provider provisioning, domain purchase and production testing remain deployment steps.

![ANCHOR landing page](docs/landing-preview.png)

## What works right now

| Capability | Demo (no account needed) | With configured Supabase and services |
|---|---|---|
| Public brand site and mobile dashboard | Yes | Yes |
| Add/edit/remove scooters; make/model/serial | Local browser storage | Supabase Auth + private DB |
| Portal Armed / Disarmed | Simulated portal state | Portal state saved to cloud, **not remote physical arming** |
| Simulated movement events | Yes, clearly labeled | Yes, clearly labeled |
| Actual hardware motion event | No | Only with internet-enabled device/gateway POSTing authenticated event |
| Alert log with timestamp/source | Yes | Yes, realtime DB events |
| Apple Find My navigation and private lost-item link | Manual | Manual; **NO AirTag location API** |
| Theft report summary | Print → Save as PDF | Print → Save as PDF |
| Pilot feedback | Local | Private cloud database |
| Push notifications | No | Optional OneSignal, signed identity JWT, user opt-in, server configuration |
| Export data | Yes | Browser-available cloud records |
| Delete account | N/A | Included with authenticated Edge Function |

**No actual GPS data, campus police integration, Apple Find My API integration, or remotely verified arming is claimed.** Push delivery, if enabled, is not guaranteed. Georgia Tech registration status is self-reported, not verified by PTS.

## Repository

Dependency-free HTML/CSS/JavaScript frontend. **Public mode disables the old default sample-data workspace** until Supabase authentication is configured. See `docs/PRODUCTION_SETUP_KO.md` for service activation requirements.

```text
index.html                     Public site + mount point
privacy.html / terms.html      Draft pilot legal notices requiring review
assets/                       Original provided ANCHOR logo, favicon/app icons
src/styles.css                 Existing site styling
src/console.css                Editorial owner dashboard, responsive account access
src/app.js                     Dashboard and owner workflows
src/backend.js                 Supabase + signed OneSignal client integration
config.js                      PUBLIC ONLY config (empty placeholders)
config.example.js              Config template
manifest.webmanifest           Installable PWA metadata
OneSignalSDKWorker.js          OneSignal service worker
vercel.json                    Vercel config and security headers
.github/workflows/check.yml   GitHub CI checks
supabase/migrations/           Owner-scoped Postgres/RLS schema
supabase/functions/            Signed device ingester, enrollment, push, delete
  device-ingest/
  provision-device/
  send-test-push/
  push-identity-token/
  delete-account/
docs/DEPLOY_KO.md               Detailed Korean launch steps
docs/HARDWARE_INTEGRATION.md    Nate device requirements / event endpoint
docs/LAUNCH_CHECKLIST.md        Release checklist + truthful claims
```

## Try locally

No npm installation required. Open a terminal inside this folder:

```sh
python3 -m http.server 8000
```

Visit `http://localhost:8000`. The published version is **production-gated**. It will show a sign-in setup notice until Supabase is connected; it will not show fake scooter records. For intentional development-only sandbox testing, change `productionMode` to `false` **locally only**, and never commit that change as an actual security service.

## Going live

Read **[Korean deployment guide](docs/DEPLOY_KO.md)** carefully. In brief:

1. Create a **public GitHub repository** (e.g. `anchor-web`) on the account that owns the project. Upload the **contents** of this folder, not the ZIP file itself.
2. Deploy via **Cloudflare Workers**, connected to the GitHub repo. Repository root `wrangler.jsonc` defines the static `anchor-platform` asset directory. Keep `.assetsignore` so internal docs and server source are not served as website assets.
3. Before public account registration, verify project name/trademark and buy/connect a custom domain, then update Auth/OneSignal allowed domains.
4. Create Supabase project. Run `supabase/migrations/202612010001_init.sql` in SQL Editor (new project only, after review). Configure Supabase Auth email confirmation and official site URL. Add public `supabaseUrl` and publishable/anon key to `config.js`.
5. Deploy Supabase Edge Functions using CLI. Keep `SUPABASE_SERVICE_ROLE_KEY`, `ONESIGNAL_REST_API_KEY` and `ONESIGNAL_IDENTITY_PRIVATE_KEY` **only in server-side secrets**. Never commit these keys. Validate account deletion and RLS using separate test accounts.
6. Configure OneSignal **Web Push** for the final HTTPS domain. Generate Identity Verification ES256 key pair in the OneSignal dashboard; add private PEM as `ONESIGNAL_IDENTITY_PRIVATE_KEY` secret; enable Identity Verification only after endpoint tests. Set the public OneSignal App ID in `config.js`. Configure web push subscriber permissions and test on iPhone (Add to Home Screen first) and Android/desktop.
7. Have Nate supply an actual internet-connected device/gateway. A passive 433 MHz RF repeater or BLE advertising board **cannot post to the Internet**. Provision a device token through the signed-in Garage, load it into firmware, and verify real motion alerts.
8. Add real team contact details to legal pages, review data/privacy policy, run end-to-end tests and pilot before public signup. See checklist.

## Security model

- Cloud devices/events/reports/feedback are isolated by Supabase Row Level Security (`auth.uid()` owner policies).
- Browser users can create only `source=manual/demo` event rows; only the device-ingest Edge Function can record `source=hardware`.
- Each paired device receives a random 32-byte API token via authenticated function, stored SHA-256 hashed in the database. Token is shown once. Rotate by provisioning again. **Never paste device tokens into GitHub or client code.**
- The ingestion endpoint requires the token in `x-anchor-device-token`, deduplicates repeated motion reports within 30 seconds, and records the event; push requests are sent **only when portal Armed** and OneSignal is configured. Portal status does not physically arm Nate's alarm.
- OneSignal user identity uses a server-signed ES256 JWT bound to authenticated Supabase user ID, not an unverified browser-controlled `external_id`. See setup guide for required OneSignal dashboard switch.
- A registered device may still be stolen, powered off, out of signal range, or unable to send an event. Don't market Anchor as a guaranteed theft-prevention or emergency-response service.

## Apple Find My limitations

Apple does **not** expose an AirTag location API to arbitrary third-party websites. Our website does not scrape Apple and cannot show live AirTag coordinates. Users open Apple's native Find My app to see location; lost-item Share Item Location URLs are stored as private **user-provided** evidence links, subject to Apple's expiry and sharing rules.

## Required release review

The source includes draft legal text and security design, **not a completed privacy/security certification**. Before inviting real users to store sensitive serial numbers and location-related links, review `docs/PRODUCTION_SETUP_KO.md`, verify access policies, consent and retention, verified domain-specific contact information, actual delivery, current supplier terms, hardware safety, and applicable privacy laws. Run staging tests with dummy records only until then.

## Credits

Brand: ANCHOR. Logo supplied by project owner. Frontend and server source prepared as an implementation-ready pilot starting point.
