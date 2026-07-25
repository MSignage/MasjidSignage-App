# Prayer Signage v51

This corrective release automatically activates the new **Celebration & Ramadan Mode** when upgrading from the previous Celestial Glow prototype. Existing mosque profile, prayer rules, logo, Jumu'ah times, media, and location settings are preserved.

# Prayer Signage v22

A full-screen React, Vite, and Tailwind CSS mosque prayer-time display designed for 16:9 televisions and digital-signage screens.

## Version 22 refinements

- Active prayer now uses a premium sea-green background with cream text and a champagne-gold edge accent.
- Upcoming-prayer clock icon is smaller and vertically constrained so the full circle remains visible at every 16:9 resolution.
- All existing Dynamic Slider Panel settings, slide captions, Jumu’ah rules, mirrored placement, and prayer synchronization remain unchanged.

## New: Dynamic Slider Panel Preset

Version 22 refines the Dynamic Slider Panel Preset with a full-width sea-green profile header, a roomier Friday schedule dock, 12-hour prayer displays, and editable text overlays for every carousel image.

- Five-row rectangular burnt-orange prayer sidebar with Fajr, Duhur, Asr, Maghrib, and Isha.
- Current prayer window highlighted with a sea-green glass treatment and champagne-gold edge.
- Compact live analog clock positioned above the full-width slide caption area.
- Automated image carousel with smooth crossfades and editable title/message overlays.
- Sea-green mosque profile header, transparent logo, Gregorian date, and calibrated Hijri date.
- Enlarged upcoming-prayer countdown positioned above the date strip.
- Static Jumu'ah 1 / Jumu'ah 2 footer with clear Khutbah and Iqamah details.
- One-click mirrored layout with sidebar and clock on either side.
- Image upload gallery with drag-to-reorder controls, interval setting, and transition-speed setting.

The new preset is presentation-only. Existing ISNA / AlAdhan synchronization, ZIP-code lookup, timezone handling, fixed/offset Iqamah rules, caching, and prayer calculations remain centralized in `src/PrayerSignage.jsx`.

## Start on Windows

1. Extract the ZIP into a new folder.
2. Double-click `START-WINDOWS.bat`.
3. Open `http://localhost:5173` if the browser does not open automatically.
4. Open Settings.
5. Select **Dynamic Slider Panel Preset** under **Display & Theme**.
6. Configure images under **Sliders & Media** and save.

## Start manually

```bash
npm install
npm run dev
```

## Production build

```bash
npm run build
npm run preview
```

## Main files

```text
src/
├── PrayerSignage.jsx
└── themes/
    ├── index.js
    ├── DynamicSliderPanel.jsx
    ├── DynamicSliderPanel.css
    ├── MasjidSignage2.jsx
    ├── MasjidSignage3.jsx
    └── MasjidSignage3.css
```

See `docs/DYNAMIC-SLIDER-PANEL-PRESET.md` for theme registration, schema, migration, and admin-control details.

## Global one-minute pre-Adhan takeover

Version 37 adds a global full-screen countdown that appears automatically during the final 60 seconds before the actual Adhan/start time. It works across every registered display preset.

- Shows the prayer name in English and Arabic.
- Uses the synchronized Adhan time, not the Iqamah time.
- On Fridays, Dhuhr is replaced by the configured Jumu'ah Khutbah/start events.
- Counts from `-01:00` to `-00:01`, then automatically returns to the selected signage preset at prayer time.
- The overlay remains below the administration modal, so Settings can still be opened safely.
