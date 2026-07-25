# Prayer Signage TV Display Setup

## Two separate links

- Admin/configuration: `https://YOUR-DOMAIN.com/admin`
- Television display only: `https://YOUR-DOMAIN.com/tv`

The `/tv` route hides all settings controls, hides the mouse pointer, requests a screen wake lock when supported, and keeps all prayer calculations, countdown screens, themes, announcements, and saved settings active.

The normal root URL also remains an admin/configuration view for backward compatibility.

## Local-network testing

1. Start the app with `START-WINDOWS.bat` or `npm run dev`.
2. Find the computer's local IPv4 address, for example `192.168.1.25`.
3. On a TV browser or media player on the same network, open:

   `http://192.168.1.25:5173/tv`

The development computer must remain powered on for this local method.

## Recommended permanent setup

Deploy the app to an HTTPS host such as Vercel and use the permanent `/tv` address. The included `vercel.json` makes direct visits to `/tv` work correctly.

## Raspberry Pi kiosk player

A Raspberry Pi connected by HDMI can boot directly into the display URL with Chromium kiosk mode. Replace the sample URL below with the deployed TV link:

```bash
chromium https://YOUR-DOMAIN.com/tv --kiosk --noerrdialogs --disable-infobars --no-first-run --start-maximized
```

Place that command in the Raspberry Pi desktop autostart configuration after completing the normal Raspberry Pi OS setup.

## Smart TV / Android TV choices

1. Built-in TV browser: fastest test, but browser controls, sleep behavior, and auto-start vary by television.
2. Installable PWA: the project includes a manifest and service worker. Installation depends on the TV browser.
3. Android TV WebView player: a dedicated APK can load the `/tv` URL in a locked full-screen shell. This is the cleanest app-store or sideloaded Android TV option, but it is a separate Android build.
4. Raspberry Pi kiosk: the most predictable browser-based option because it can auto-start directly into Chromium kiosk mode.

## Updating settings

Use the admin URL from a phone, tablet, or computer. The display URL has no settings link. If the TV and admin run in different browsers/devices, deploy a shared backend/database before expecting settings to synchronize automatically between devices. Browser localStorage is device-specific.
