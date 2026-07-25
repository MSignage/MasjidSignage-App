# Dynamic Slider Panel Preset

## Registration

The preset is registered in `src/themes/index.js` with the ID:

```js
THEME_PRESETS.DYNAMIC_SLIDER_PANEL = "dynamic-slider-panel";
```

The viewport component is:

```text
src/themes/DynamicSliderPanel.jsx
src/themes/DynamicSliderPanel.css
```

`PrayerSignage.jsx` remains the single owner of prayer API synchronization, timezone conversion, prayer and Iqamah formulas, settings persistence, and the administration modal. The preset receives normalized data through the same theme props as the existing layouts.

## Settings schema extension

```js
{
  themePreset: "dynamic-slider-panel",
  display: {
    dynamicSliderSidebarSide: "left" // "left" | "right"
  },
  dynamicSlider: {
    intervalSeconds: 10,
    transitionSeconds: 1.2,
    images: [
      {
        id: "uuid",
        name: "Main prayer hall",
        src: "data:image/webp;base64,..."
      }
    ]
  },
  jumuah: {
    shift1: {
      khutbah: "13:30",
      iqamah: "14:00",
      khatib: "Imam Ahmad"
    },
    shift2: {
      enabled: true,
      khutbah: "14:30",
      iqamah: "15:00",
      khatib: "Imam Yusuf"
    }
  }
}
```

The schema is merged and migrated by `normalizeSettings()`, then validated by `sanitizeSettings()` before persistence. Existing stored settings are migrated from storage version 8 to version 9 without losing mosque profile, prayer rules, logos, or older theme content.

## Admin controls

- **Display & Theme**: select the Dynamic Slider Panel Preset and mirror the sidebar left/right.
- **Mosque Profile**: mosque name, address, phone, ZIP/country, and transparent logo upload.
- **Prayer & Iqamah Rules**: one or two Jumu'ah sessions, Khutbah/Iqamah times, and Khateeb names.
- **Sliders & Media**: upload up to eight images, rename them, drag to reorder, delete, set image interval, and set crossfade duration.

Uploaded images are cropped to 16:9, resized to 1280×720, compressed to WebP, and persisted locally in the browser.


## Version 22 schema extension

Each `dynamicSlider.images[]` entry now supports:

```js
{
  id: string,
  name: string,          // Internal gallery label
  title: string,         // On-screen slide heading
  description: string,   // On-screen slide message
  src: string            // Optimized data URL
}
```

The renderer remains backward-compatible with older entries that contain only `id`, `name`, and `src`.
