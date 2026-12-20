# OurSpace linked devices · beta
The Android settings menu offers camera scanning, code approval, device listing and revocation. Use patch-sketchware.py with the original compatible 5.6.205 project, a separate output file, --endpoint https://ourspace-vm.thirdylacson69.workers.dev and --backend-deployed. Use --scanner-test instead for local-only testing. The scanner includes jsQR by Cosmo Wolfe under the Apache license in LICENSE. Do not commit SWB backups, credentials or account records.

The web client keeps a device session in IndexedDB for up to 30 days. Pair only your own browser and compare the six digits before confirming. Remote logout denies subsequent protected requests. Already downloaded files or data and established peer connections cannot be recalled. Location requires the publishable key. Keep sign-in fallback until the Android build and live flows pass.

The VM Worker mounts pairing-worker.mjs and pairing-adapter.mjs together inside a private scope before its regular routing for /pair/ only. The adapter depends on the existing Worker authentication, user list and Firebase helpers. Protect webPairSessions with default-deny client rules. Preserve Worker secrets and service bindings. The per-isolate rate limiter is best effort. Monitor quotas. Browsers poll in batches when visible. Cleanup occurs during device listing.

Run node pairing-test.mjs, node batch-test.mjs and node qr-roundtrip.mjs in this directory. The tests use local mocks. Verify actual sign-in, refresh, revocation, PIN, calls and attachments on a separate test device before relying on this build.
