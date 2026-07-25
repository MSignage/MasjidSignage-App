# Community Connect Preset

The Community Connect Preset replaces the former Celestial Glow preset while retaining the existing preset ID (`celestial-glow-preset`) so saved theme selections continue to work.

## Files

- `src/themes/CommunityConnectPreset.jsx`
- `src/themes/CommunityConnectPreset.css`
- `src/themes/index.js`

## Shared data

The preset consumes normalized application props and does not calculate prayer times independently:

- `now`
- `settings`
- `prayers`
- `rawTimings`
- `onOpenSettings`

Location lookup, API synchronization, calculation method, Asr school, Iqamah rules, Hijri offset, mosque profile, and Jumu'ah settings remain owned by `PrayerSignage.jsx`.

## Preset controls

The existing `celestialPreset` settings branch is retained for migration compatibility and now stores:

- `backgroundType`: `mint`, `warm`, or `dark`
- `accentColor`
- `fontScale`
- `heroClockStyle`: `analog` or `digital`
- `showQr`
- `qrUrl`
- `qrCta`
- `qrCaption`

## QR behavior

The preset requests a QR image for the configured URL. A bundled local QR graphic and an inline visual fallback are included so the layout remains complete if the external QR image endpoint is unavailable.
