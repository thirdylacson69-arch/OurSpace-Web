# Linked-device integration (staged, not active)

Current candidate: the v2 opaque-session protocol. The original v1 Node server and rule-gate transformer are retained for reference only; do not deploy them alongside v2.

- `pairing-worker.mjs`: authenticated phone approval of a two-minute challenge, proof of a browser-only 256-bit secret, persistent 30-day device session, owner-only device listing and revocation, scoped RTDB requests through the original account's Firebase rules.
- `pairing-adapter.mjs`: proposed adapter to the existing Cloudflare media Worker. The Firebase service-account credential and short-lived Firebase ID token remain server-side. Do not add them to GitHub or send them to browsers.
- `opaque-client.mjs`, `opaque-database.mjs`, `qr-render.mjs`: browser challenge/QR rendering, IndexedDB persistence and Firebase-like REST interface.
- `LinkedDevices.java`: authenticated Android approval, device management and manual link-code fallback.
- `patch-sketchware.py`: opt-in source patch verified against the 5.6.205 source structure, without overwriting the original or changing other SWB entries. It requires a verified backend. The Android camera scanner uses a network-blocked WebView with a bundled jsQR decoder (cozmo/jsQR, blob 99ea9df26907009e5553233ffe03c529c1521739, Apache 2.0, see LICENSE). Use --scanner-test for a camera-only test build that cannot approve or revoke sessions. Run node integration/qr-roundtrip.mjs to check web payload decoding. Actual device testing is pending.
- `node integration/pairing-test.mjs`: mocked security tests. These do not prove production Firebase permissions.

## Activation checklist

1. Review the exact live Firebase rules. Check that the service account can create only the required session records server-side, that ordinary client access to those records is denied, and that the server-side Firebase tokens are accepted under existing rules. No changes to existing accounts, chat records or PIN are needed by this design.
2. Add edge rate limiting before access to Firebase; implement stale session cleanup and quota-aware subscription batching (the current REST adapter is a development baseline, not suitable for continuous production polling). Do not enable paid features without approval.
3. Deploy the adapter as a new Worker version while preserving existing bindings and secrets. Review and test without exposing underlying Firebase tokens to the browser. Do not replace the working media routes.
4. Add authenticated proxy routes for media, archive/deletion, TURN and Supabase. A linked browser must not receive an independent Firebase token. Check that these proxy routes deny revoked devices. Locked chat PIN behavior and authorization must be audited separately.
5. Wire the QR UI and REST adapter to the web app only after the preceding steps are verified. Keep existing Android sign-in untouched. Integrate an in-app QR scanner and menu using the source helper, compile in Sketchware Pro and verify real device approval, persistent restore, revoke, same accounts, same messages, and same locked-chat PIN.
6. Confirm simultaneous Android/web sessions, complete call/media paths and quota. Only then retire web email login and publish the live QR flow.

No production Firebase records, rules or Worker configuration were modified in this staged integration.
