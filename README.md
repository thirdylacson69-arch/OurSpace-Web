# OurSpace Web

Browser edition of the OurSpace messaging app. Study, Notes and Schedule are excluded.

The online features use the existing Firebase and authenticated media services. QR pairing is staged separately and disabled until the authentication backend and all linked-device revocation guards are deployed. The existing sign-in remains available while this migration is incomplete.

Browser limitations: location is foreground-only, screen sharing depends on browser capabilities, and Android floating bubbles, background services, and boot recovery cannot run as native services in a PWA. Locked chat reuses the Android cloud PIN hash for its UI gate; Firebase rules still control server access. Online calls, PIN setup, media, and location need actual-account/device tests. This release does not modify production Firebase rules or account records.
