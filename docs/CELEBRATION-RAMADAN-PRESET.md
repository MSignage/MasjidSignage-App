# Celebration & Ramadan Mode

## Registration

The preset is registered as:

```js
THEME_PRESETS.CELEBRATION_RAMADAN = "celebration-ramadan-preset"
```

Component files:

- `src/themes/CelebrationRamadanPreset.jsx`
- `src/themes/CelebrationRamadanPreset.css`

The preset receives the same normalized prayer, Iqamah, Jumu'ah, date, and API state used by every other layout. It does not duplicate or modify the prayer calculation engine.

## Settings schema

```js
celebrationPreset: {
  accentColor: "#E5D3B3",
  activeGlowColor: "#F2C14F",
  currentRingColor: "#E5D3B3",
  headerTypography: "serif",
  fontScale: 1,
  patternStrength: 0.07,
  calligraphyText: "بِسْمِ ٱللَّٰهِ الرَّحْمَٰنِ الرَّحِيمِ",
  greetingText: "Ramadan Mubarak",
}
```

## Activation

Open Settings → Display & Theme → Celebration & Ramadan Mode.
