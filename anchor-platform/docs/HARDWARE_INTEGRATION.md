# Connecting Nate's vibration alarm to ANCHOR

## Known state (Dec 1, 2026)

Nate reports assembling a KS-SF04R V3.1 P7 vibration/motion alarm board with AA batteries and a piezo buzzer. He says he plans to add a “Bluetooth RF repeater”; **we have not verified its exact model or signaling protocol**. A 433.92 MHz radio repeater is not the same thing as BLE, Wi-Fi, or LTE, and it may only extend a remote control range.

### Needed to establish real remote events

**Option A — Pilot Wi-Fi**

- Separate ESP32 board, plus its own motion sensor or a **properly isolated** read of the alarm's motion output (verify voltage and electrical safety first).
- Safe battery power supply/voltage conversion for ESP32 (do not directly connect unspecified alarm power rails).
- Campus-compatible Wi-Fi access or temporary phone hotspot; hardware must reach HTTPS Internet.
- POST `device-ingest` event using the securely provisioned token.

**Option B — Off-campus standalone**

- LTE-M or LTE communication module with approved US SIM/carrier, appropriate power design and subscription. Usually more difficult and expensive.

**Option C — Bluetooth relay**

- BLE receiver application on a nearby consenting phone/device, forwarding verified events over the Internet. A generic BLE tracker cannot post events by itself; iPhone Safari Web Bluetooth is unsupported, and background detection requires an actual app/system capability. Not a reliable campus-wide replacement for LTE.

## Event contract

`POST https://YOUR_PROJECT.supabase.co/functions/v1/device-ingest`

Header: `Content-Type: application/json` and `x-anchor-device-token: YOUR_SECRET_DEVICE_TOKEN`.

Body:

```json
{
  "device_id": "00000000-0000-4000-8000-000000000000",
  "event_type": "motion"
}
```

Response success: `{ "ok": true, "push": "requested" }` when push configured and the portal is armed; otherwise `push="skipped"`. Repeats within 30 seconds can return `{ "ok":true,"deduplicated":true }`.

`event_type` currently accepts `motion` or `heartbeat`. No actual GPS location is sent or claimed. `source="hardware"` is set on the server only after authentication. Token must stay in actual device memory or a secure local configuration; never in a public website script, screenshot or repo.

## Pairing procedure

1. Deploy Supabase migration and functions, sign in to ANCHOR cloud account.
2. Register vehicle in My Garage → **Prepare hardware pairing**.
3. Confirm re-key prompt, securely copy device ID + newly generated token (shown once).
4. Configure firmware/gateway securely, start on private test Wi-Fi.
5. Trigger motion and verify event appears as **Verified hardware event**.
6. Turn on portal Armed, opt in to OneSignal push, trigger motion again and time end-to-end delivery.
7. Verify disarmed mode still logs an event but does **not** request push.
8. Check false positives: moving another bike in the same rack, wind, unlocking for normal use.

## Acceptance / pilot metrics

| Test | How to measure |
|---|---|
| Alarm responsiveness | Measured seconds from physical motion to audible local alarm |
| Event delivery | Percentage of test movements reaching ANCHOR cloud log |
| Phone alert latency | Seconds from motion to iPhone notification, including failed deliveries |
| False positives | Alerts per 24 hours of ordinary locked parking |
| Battery | mAh consumed/day, projected days until replacement; confirm with real measurement |
| Data truthfulness | Distinguish manual/demo/hardware events at all times |

This is a development interface, **not a certification or verified integration**. Never promise theft prevention, recovery, emergency response, Apple/PTS/police coordination, or real-time GPS based solely on these steps.
