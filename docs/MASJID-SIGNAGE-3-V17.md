# MasjidSinage 3 v17

## Updated files

- `src/themes/MasjidSignage3.jsx`
- `src/themes/MasjidSignage3.css`
- `src/themes/index.js`

## Architecture

`PrayerSignage.jsx` remains the state and synchronization controller. The theme receives normalized prayer rows, raw API timings, settings, clock state, sync state, and the settings callback through props.

## Layout

- Five daily prayer cards use vertical architectural arch silhouettes.
- The active prayer scales slightly and receives a champagne-gold glow.
- Jumu'ah services occupy a separate central pavilion below the daily prayer row.
- Current time and next Iqamah are isolated in a full-width bottom dock.
- Sunrise, sunset, Gregorian date, Hijri date, settings, sync status, and mosque profile remain connected to the existing settings model.
