# Al Subhani

Clinic manager for hakims (Unani practitioners): patients, visits, prescriptions and billing. Offline-first Android app built with Expo / React Native.

- English by default, optional Urdu (Alvi Nastaleeq font)
- Modern glass UI
- Offline SQLite storage, encrypted backup / restore
- RetailX License Hub + offline Ed25519 license check, 7-day demo per device

## Setup
1. Paste the license PUBLIC key in `src/license/config.ts` (`PUBLIC_KEY_HEX`).
2. Optionally add your logo as `assets/icon.png` etc. (missing icons are generated in CI).
3. GitHub -> Actions -> **Build Android APK** -> Run workflow (manual only). The APK appears in the run artifacts and Releases.

Local: `npm install --legacy-peer-deps && node scripts/copy-font.mjs && npx tsc --noEmit && npm test`

Developed by RetailX Solution - 03286575000
