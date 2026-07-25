# MasjidSinage 3 integration notes

## 1. Component

`src/themes/MasjidSignage3.jsx` owns presentation only. It accepts the same normalized shared props as the other presets:

```js
{
  now,
  settings,
  prayers,
  rawTimings,
  nextPrayer,
  prayerState,
  onOpenSettings,
}
```

The component does not fetch prayer times and does not mutate persisted settings.

## 2. Styling

`src/themes/MasjidSignage3.css` contains the emerald gradient, damask pattern, and reduced-motion behavior. Most geometry remains in Tailwind utility classes so 1080p and 4K screens scale from the same code.

## 3. Registry

Register the preset in `src/themes/index.js` by adding:

```js
MASJID_SIGNAGE_3: "masjid-signage-3"
```

Add its metadata to `THEME_REGISTRY`, then map the ID to `MasjidSignage3` in `THEME_COMPONENTS`.

## 4. Settings

The existing theme selector enumerates `THEME_REGISTRY`, so the new card appears automatically. Global clock format, Hijri offset, postal-code calculation, prayer rules, Iqamah rules, and Jumu'ah shifts flow into the preset without additional state.

## 5. Reference image

The supplied visual reference is stored at:

```text
docs/MasjidSinage-3-reference.png
```
