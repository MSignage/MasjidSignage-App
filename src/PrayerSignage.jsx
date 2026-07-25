import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import mosqueBackground from "./assets/mosque-sunrise.jpg";
import PreAdhanCountdownOverlay from "./components/PreAdhanCountdownOverlay";
import PreIqamahCountdownOverlay from "./components/PreIqamahCountdownOverlay";
import { THEME_COMPONENTS, THEME_PRESETS, THEME_REGISTRY, isRegisteredTheme } from "./themes";

const TV_DISPLAY_MODE =
  typeof window !== "undefined" &&
  (window.location.pathname.replace(/\/+$/, "") === "/tv" ||
    ["1", "true", "yes"].includes(
      String(new URLSearchParams(window.location.search).get("tv") || "").toLowerCase(),
    ));

const PRE_ADHAN_TEST_MODE =
  typeof window !== "undefined" &&
  ["1", "true", "yes"].includes(
    String(
      new URLSearchParams(window.location.search).get("testPreAdhan") || "",
    ).toLowerCase(),
  );

const PRE_ADHAN_TEST_PRAYER =
  typeof window !== "undefined"
    ? new URLSearchParams(window.location.search).get("testPrayer") || "Maghrib"
    : "Maghrib";


const PRE_IQAMAH_TEST_MODE =
  typeof window !== "undefined" &&
  ["1", "true", "yes"].includes(
    String(
      new URLSearchParams(window.location.search).get("testPreIqamah") || "",
    ).toLowerCase(),
  );

const PRE_IQAMAH_TEST_PRAYER =
  typeof window !== "undefined"
    ? new URLSearchParams(window.location.search).get("testPrayer") || "Isha"
    : "Isha";

const ALADHAN_ADDRESS_API = "https://api.aladhan.com/v1/timingsByAddress";
const ALADHAN_COORDINATE_API = "https://api.aladhan.com/v1/timings";
const ZIPPOPOTAM_API = "https://api.zippopotam.us";
const SETTINGS_STORAGE_KEY = "prayer-signage-settings-v25";
const LEGACY_SETTINGS_STORAGE_KEYS = [
  "prayer-signage-settings-v9",
  "prayer-signage-settings-v8",
  "prayer-signage-settings-v7",
  "prayer-signage-settings-v6",
  "prayer-signage-settings-v5",
  "prayer-signage-settings-v4",
  "prayer-signage-settings-v3",
  "prayer-signage-settings-v2",
];
const CACHE_STORAGE_KEY = "prayer-signage-prayer-cache-v8";
const DAILY_PRAYER_ORDER = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
const SETTINGS_TABS = [
  { id: "display", label: "Display & Theme" },
  { id: "profile", label: "Mosque Profile" },
  { id: "prayer", label: "Prayer & Iqamah Rules" },
  { id: "slider", label: "Sliders & Media" },
];

const EMPTY_TIMINGS = {
  Fajr: "",
  Dhuhr: "",
  Asr: "",
  Maghrib: "",
  Isha: "",
};

const COUNTRY_CODE_ALIASES = {
  "united states": "US",
  "united states of america": "US",
  usa: "US",
  us: "US",
  canada: "CA",
  ca: "CA",
  "united kingdom": "GB",
  uk: "GB",
  gb: "GB",
  australia: "AU",
  au: "AU",
  germany: "DE",
  de: "DE",
  france: "FR",
  fr: "FR",
  indonesia: "ID",
  id: "ID",
  pakistan: "PK",
  pk: "PK",
  india: "IN",
  in: "IN",
};

const DEFAULT_SLIDES = [
  {
    id: "community-announcement",
    enabled: true,
    type: "announcement",
    eyebrow: "Community Announcement",
    title: "Friday Family Gathering",
    description:
      "Please join us after Isha prayer for a community dinner, family activities, and an evening reminder in the main prayer hall.",
    footer: "Everyone is welcome",
  },
  {
    id: "donation-drive",
    enabled: true,
    type: "donation",
    eyebrow: "Masjid Development Fund",
    title: "Help Us Expand Our Community Space",
    description:
      "Your contribution supports prayer facilities, classrooms, youth programs, maintenance, and essential community services.",
    bankName: "Community Islamic Bank",
    accountName: "Masjid Nurul Himmah",
    accountNumber: "0012 3456 7890",
    raised: 68500,
    target: 100000,
    currency: "$",
  },
  {
    id: "daily-hadith",
    enabled: true,
    type: "hadith",
    eyebrow: "Daily Reminder",
    quote:
      "The most beloved places to Allah are the mosques, and the most disliked places are the marketplaces.",
    source: "Sahih Muslim",
  },
];

const DEFAULT_MARQUEE =
  "Please keep mobile phones silent inside the prayer hall  •  Support the masjid expansion and education fund  •  Weekly family gathering every Friday after Isha  •  Quran classes are open for registration  •  Please park responsibly and keep all emergency exits clear  •  ";

const DEFAULT_SETTINGS = {
  themePreset: THEME_PRESETS.TEAL_PRAYER_MATRIX,
  timeFormat: "12h",
  hijriOffsetDays: 0,
  websiteUrl: "www.masjidsinage.com",
  display: {
    secondaryGridMode: "dual-jumuah",
    dynamicSliderSidebarSide: "left",
  },
  extraTimes: {
    ishraqOffsetMinutes: 20,
    chashtOffsetMinutes: 90,
  },
  mosqueName: "Masjid Nurul Himmah",
  mosqueAddress: "Kp. Duren Seribu, Duren Seribu, Bojongsari, Depok",
  mosquePhone: "Telp. 0251-8064544",
  postalCode: "27407",
  country: "United States",
  logoDataUrl: "",
  logoProcessedVersion: 0,
  calculationMethod: 2,
  asrSchool: 0,
  prayerRules: {
    Fajr: { mode: "fixed", fixedTime: "05:15", offsetMinutes: 15 },
    Dhuhr: { mode: "offset", fixedTime: "13:30", offsetMinutes: 10 },
    Asr: { mode: "offset", fixedTime: "17:10", offsetMinutes: 10 },
    Maghrib: { mode: "offset", fixedTime: "20:35", offsetMinutes: 5 },
    Isha: { mode: "offset", fixedTime: "21:55", offsetMinutes: 10 },
  },
  jumuah: {
    shift1: { khutbah: "13:30", iqamah: "14:00", khatib: "Imam Ahmad" },
    shift2: { enabled: true, khutbah: "14:30", iqamah: "15:00", khatib: "Imam Yusuf" },
  },
  dynamicSlider: {
    intervalSeconds: 10,
    transitionSeconds: 1.2,
    images: [],
  },
  celestialPreset: {
    backgroundType: "mint",
    accentColor: "#0F6B57",
    headerTypography: "sans",
    fontScale: 1,
    heroClockStyle: "analog",
    showQr: true,
    qrUrl: "https://www.masjidsinage.com",
    qrCta: "Stay Connected",
    qrCaption: "Scan to visit our masjid page",
    calligraphyText: "",
    greetingText: "",
  },
  celebrationPreset: {
    accentColor: "#E5D3B3",
    activeGlowColor: "#F2C14F",
    currentRingColor: "#E5D3B3",
    headerTypography: "serif",
    fontScale: 1,
    patternStrength: 0.07,
    calligraphyText: "بِسْمِ ٱللَّٰهِ الرَّحْمَٰنِ الرَّحِيمِ",
    greetingText: "Ramadan Mubarak",
  },
  slider: {
    intervalSeconds: 6,
    marqueeSpeed: 35,
    marqueeText: DEFAULT_MARQUEE,
    slides: DEFAULT_SLIDES,
  },
};

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function pad(value) {
  return String(value).padStart(2, "0");
}

function clampNumber(value, minimum, maximum, fallback = 0) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return fallback;
  }

  return Math.min(maximum, Math.max(minimum, Math.round(number)));
}

function parseApiTime(value, fallback = "00:00") {
  const match = String(value ?? "").match(/(\d{1,2}):(\d{2})/);

  if (!match) {
    return fallback;
  }

  const hours = Math.min(23, Math.max(0, Number(match[1])));
  const minutes = Math.min(59, Math.max(0, Number(match[2])));
  return `${pad(hours)}:${pad(minutes)}`;
}

function isValidClockTime(value) {
  return /^\d{1,2}:\d{2}/.test(String(value ?? ""));
}

function normalizeCountryCode(country) {
  const normalized = String(country ?? "").trim().toLowerCase();

  if (/^[a-z]{2}$/.test(normalized)) {
    return normalized.toUpperCase();
  }

  return COUNTRY_CODE_ALIASES[normalized] || "";
}

function formatDisplayTime(time, timeFormat = "12h") {
  if (!isValidClockTime(time)) {
    return "--:--";
  }

  return timeFormat === "24h" ? parseApiTime(time) : formatTime12(time);
}

function timeToMinutes(time) {
  const [hours, minutes] = parseApiTime(time).split(":").map(Number);
  return hours * 60 + minutes;
}

function minutesToTime(totalMinutes) {
  const normalized = ((Number(totalMinutes) % 1440) + 1440) % 1440;
  const hours = Math.floor(normalized / 60);
  const minutes = Math.floor(normalized % 60);
  return `${pad(hours)}:${pad(minutes)}`;
}

function adjustTime(time, minutes) {
  return minutesToTime(timeToMinutes(time) + Number(minutes || 0));
}

function formatTime12(time) {
  const [hours, minutes] = parseApiTime(time).split(":").map(Number);
  const suffix = hours >= 12 ? "PM" : "AM";
  const hour12 = hours % 12 || 12;
  return `${pad(hour12)}:${pad(minutes)} ${suffix}`;
}

function dateAtTime(referenceDate, time, dayOffset = 0) {
  const [hours, minutes] = parseApiTime(time).split(":").map(Number);
  const result = new Date(referenceDate);
  result.setDate(result.getDate() + dayOffset);
  result.setHours(hours, minutes, 0, 0);
  return result;
}

function addCalendarDays(referenceDate, days) {
  const result = new Date(referenceDate);
  result.setDate(result.getDate() + days);
  return result;
}

function formatApiDate(date) {
  return `${pad(date.getDate())}-${pad(date.getMonth() + 1)}-${date.getFullYear()}`;
}

function formatDateKey(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function dateFromKey(dateKey) {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(year, month - 1, day, 12, 0, 0, 0);
}

function settingsSignature(settings) {
  return JSON.stringify({
    postalCode: settings.postalCode.trim().toLowerCase(),
    country: settings.country.trim().toLowerCase(),
    calculationMethod: Number(settings.calculationMethod),
    asrSchool: Number(settings.asrSchool),
  });
}

function mergeSlides(storedSlides) {
  return DEFAULT_SLIDES.map((defaultSlide) => {
    const storedSlide = Array.isArray(storedSlides)
      ? storedSlides.find((slide) => slide?.id === defaultSlide.id)
      : null;
    return { ...defaultSlide, ...(storedSlide ?? {}) };
  });
}

function normalizeSettings(stored) {
  if (!stored || typeof stored !== "object") {
    return clone(DEFAULT_SETTINGS);
  }

  const normalized = {
    ...clone(DEFAULT_SETTINGS),
    ...stored,
    display: {
      ...clone(DEFAULT_SETTINGS.display),
      ...(stored.display ?? {}),
    },
    extraTimes: {
      ...clone(DEFAULT_SETTINGS.extraTimes),
      ...(stored.extraTimes ?? {}),
    },
    prayerRules: {
      ...clone(DEFAULT_SETTINGS.prayerRules),
      ...(stored.prayerRules ?? {}),
    },
    jumuah: {
      ...clone(DEFAULT_SETTINGS.jumuah),
      ...(stored.jumuah ?? {}),
      shift1: {
        ...clone(DEFAULT_SETTINGS.jumuah.shift1),
        ...(stored.jumuah?.shift1 ?? {}),
      },
      shift2: {
        ...clone(DEFAULT_SETTINGS.jumuah.shift2),
        ...(stored.jumuah?.shift2 ?? {}),
      },
    },
    slider: {
      ...clone(DEFAULT_SETTINGS.slider),
      ...(stored.slider ?? {}),
      slides: mergeSlides(stored.slider?.slides),
    },
    dynamicSlider: {
      ...clone(DEFAULT_SETTINGS.dynamicSlider),
      ...(stored.dynamicSlider ?? {}),
      images: Array.isArray(stored.dynamicSlider?.images)
        ? stored.dynamicSlider.images
        : [],
    },
    celestialPreset: {
      ...clone(DEFAULT_SETTINGS.celestialPreset),
      ...(stored.celestialPreset ?? {}),
    },
    celebrationPreset: {
      ...clone(DEFAULT_SETTINGS.celebrationPreset),
      ...(stored.celebrationPreset ?? {}),
    },
  };

  for (const prayer of DAILY_PRAYER_ORDER) {
    normalized.prayerRules[prayer] = {
      ...clone(DEFAULT_SETTINGS.prayerRules[prayer]),
      ...(stored.prayerRules?.[prayer] ?? {}),
    };
  }

  if (!["mint", "warm", "dark"].includes(normalized.celestialPreset.backgroundType)) {
    normalized.celestialPreset.backgroundType = DEFAULT_SETTINGS.celestialPreset.backgroundType;
  }
  normalized.celestialPreset.heroClockStyle =
    normalized.celestialPreset.heroClockStyle === "digital" ? "digital" : "analog";
  normalized.celestialPreset.showQr = normalized.celestialPreset.showQr !== false;
  normalized.celestialPreset.qrUrl =
    String(normalized.celestialPreset.qrUrl || normalized.websiteUrl || DEFAULT_SETTINGS.celestialPreset.qrUrl).trim() ||
    DEFAULT_SETTINGS.celestialPreset.qrUrl;
  normalized.celestialPreset.qrCta =
    String(normalized.celestialPreset.qrCta || DEFAULT_SETTINGS.celestialPreset.qrCta).trim() ||
    DEFAULT_SETTINGS.celestialPreset.qrCta;
  normalized.celestialPreset.qrCaption =
    String(normalized.celestialPreset.qrCaption || DEFAULT_SETTINGS.celestialPreset.qrCaption).trim() ||
    DEFAULT_SETTINGS.celestialPreset.qrCaption;

  return normalized;
}

function migrateLegacySettings(legacy) {
  if (!legacy || typeof legacy !== "object") {
    return clone(DEFAULT_SETTINGS);
  }

  const migrated = clone(DEFAULT_SETTINGS);
  migrated.mosqueName = legacy.mosqueName || migrated.mosqueName;
  migrated.mosqueAddress = legacy.mosqueAddress || migrated.mosqueAddress;
  migrated.country = legacy.country || migrated.country;
  migrated.asrSchool = Number(legacy.asrSchool) === 1 ? 1 : 0;

  if (legacy.iqamahDelays) {
    for (const prayer of DAILY_PRAYER_ORDER) {
      migrated.prayerRules[prayer] = {
        ...migrated.prayerRules[prayer],
        mode: "offset",
        offsetMinutes: clampNumber(
          legacy.iqamahDelays[prayer],
          -60,
          180,
          migrated.prayerRules[prayer].offsetMinutes,
        ),
      };
    }
  }

  if (legacy.jumuahTime) {
    migrated.jumuah.shift1.iqamah = parseApiTime(legacy.jumuahTime, "14:00");
    migrated.jumuah.shift1.khutbah = adjustTime(
      migrated.jumuah.shift1.iqamah,
      -30,
    );
  }

  return migrated;
}

function loadStoredSettings() {
  try {
    const current = JSON.parse(localStorage.getItem(SETTINGS_STORAGE_KEY));
    if (current) {
      const normalized = normalizeSettings(current);
      const previewKey = "prayer-signage-v42-teal-matrix-previewed";
      if (!localStorage.getItem(previewKey)) {
        normalized.themePreset = THEME_PRESETS.TEAL_PRAYER_MATRIX;
        localStorage.setItem(previewKey, "1");
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(normalized));
      }
      return normalized;
    }

    for (const storageKey of LEGACY_SETTINGS_STORAGE_KEYS) {
      const legacy = JSON.parse(localStorage.getItem(storageKey));
      if (!legacy) {
        continue;
      }

      const migrated = storageKey.endsWith("v2")
        ? migrateLegacySettings(legacy)
        : normalizeSettings(legacy);

      // v25 upgrade behavior: users coming from the earlier Celestial Glow
      // prototype are moved into the visually distinct Celebration & Ramadan
      // preset once, while all mosque/prayer/content settings are preserved.
      if (
        storageKey === "prayer-signage-settings-v9" &&
        migrated.themePreset === THEME_PRESETS.CELESTIAL_GLOW
      ) {
        migrated.themePreset = THEME_PRESETS.CELEBRATION_RAMADAN;
      }

      return migrated;
    }
  } catch {
    return clone(DEFAULT_SETTINGS);
  }

  return clone(DEFAULT_SETTINGS);
}

function getZonedDate(realDate, timeZone) {
  if (!timeZone) {
    return new Date(realDate);
  }

  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    }).formatToParts(realDate);

    const part = (type) =>
      Number(parts.find((item) => item.type === type)?.value ?? 0);

    return new Date(
      part("year"),
      part("month") - 1,
      part("day"),
      part("hour"),
      part("minute"),
      part("second"),
      realDate.getMilliseconds(),
    );
  } catch {
    return new Date(realDate);
  }
}

function calculateIqamah(adhan, rule) {
  if (rule?.mode === "fixed") {
    return parseApiTime(rule.fixedTime, adhan);
  }

  return adjustTime(adhan, rule?.offsetMinutes ?? 0);
}

function buildPrayerRows(rawTimings, settings) {
  return DAILY_PRAYER_ORDER.map((name) => {
    const rawAdhan = rawTimings?.[name];
    const hasAdhan = isValidClockTime(rawAdhan);
    const adhan = hasAdhan ? parseApiTime(rawAdhan) : "";
    const iqamah = hasAdhan
      ? calculateIqamah(adhan, settings.prayerRules[name])
      : "";

    return {
      id: name,
      name,
      time: adhan,
      adhanTime: adhan,
      iqamahTime: iqamah,
      primaryLabel: "AZAN",
      secondaryLabel: "IQAMAH",
    };
  });
}

function buildPrayerEvents(date, prayerRows, settings) {
  const isFriday = date.getDay() === 5;
  const prayerMap = Object.fromEntries(
    prayerRows.map((prayer) => [prayer.id, prayer]),
  );

  const dailyNames = isFriday
    ? ["Fajr", "Asr", "Maghrib", "Isha"]
    : DAILY_PRAYER_ORDER;

  const events = dailyNames
    .map((name) => prayerMap[name])
    .filter((prayer) => prayer && isValidClockTime(prayer.time))
    .map((prayer) => ({
      id: prayer.id,
      name: prayer.name,
      time: prayer.time,
    }));

  if (isFriday) {
    events.push({
      id: "Jumuah",
      name: "Jumu'ah 1",
      time: parseApiTime(settings.jumuah.shift1.khutbah, "13:30"),
    });

    if (settings.jumuah.shift2.enabled) {
      events.push({
        id: "Jumuah",
        name: "Jumu'ah 2",
        time: parseApiTime(settings.jumuah.shift2.khutbah, "14:30"),
      });
    }
  }

  return events.sort((a, b) => timeToMinutes(a.time) - timeToMinutes(b.time));
}

function buildIqamahEvents(date, prayerRows, settings) {
  const isFriday = date.getDay() === 5;
  const dailyNames = isFriday
    ? ["Fajr", "Asr", "Maghrib", "Isha"]
    : DAILY_PRAYER_ORDER;

  const prayerMap = Object.fromEntries(
    prayerRows.map((prayer) => [prayer.id, prayer]),
  );

  const events = dailyNames
    .map((name) => prayerMap[name])
    .filter((prayer) => prayer && isValidClockTime(prayer.iqamahTime))
    .map((prayer) => ({
      id: prayer.id,
      name: prayer.name,
      time: prayer.iqamahTime,
    }));

  if (isFriday) {
    events.push({
      id: "Jumuah",
      name: "Jumu'ah 1",
      time: parseApiTime(settings.jumuah.shift1.iqamah, "14:00"),
    });

    if (settings.jumuah.shift2.enabled) {
      events.push({
        id: "Jumuah",
        name: "Jumu'ah 2",
        time: parseApiTime(settings.jumuah.shift2.iqamah, "15:00"),
      });
    }
  }

  return events.sort((a, b) => timeToMinutes(a.time) - timeToMinutes(b.time));
}

function getPreIqamahCountdown(
  now,
  prayerRows,
  settings,
  testTargetTimestamp = null,
  testPrayerName = "Isha",
) {
  if (Number.isFinite(testTargetTimestamp)) {
    const secondsRemaining = Math.ceil(
      (testTargetTimestamp - Date.now()) / 1000,
    );

    if (secondsRemaining > 0 && secondsRemaining <= 60) {
      const normalizedPrayerName = String(testPrayerName || "Isha").trim();
      return {
        event: {
          id: normalizedPrayerName.replace(/[^A-Za-z]/g, "") || "Isha",
          name: normalizedPrayerName || "Isha",
          time: "TEST",
          isTest: true,
        },
        secondsRemaining,
      };
    }

    return null;
  }

  const events = buildIqamahEvents(now, prayerRows, settings);
  const nowTime = now.getTime();

  for (const event of events) {
    const target = dateAtClockTime(now, event.time);
    if (!target) continue;

    const secondsRemaining = (target.getTime() - nowTime) / 1000;
    if (secondsRemaining > 0 && secondsRemaining <= 60) {
      return {
        event,
        secondsRemaining: Math.ceil(secondsRemaining),
      };
    }
  }

  return null;
}

function getPreAdhanCountdown(
  now,
  prayerRows,
  settings,
  testTargetTimestamp = null,
  testPrayerName = "Maghrib",
) {
  if (Number.isFinite(testTargetTimestamp)) {
    const secondsRemaining = Math.ceil(
      (testTargetTimestamp - Date.now()) / 1000,
    );

    if (secondsRemaining > 0 && secondsRemaining <= 60) {
      const normalizedPrayerName = String(testPrayerName || "Maghrib").trim();
      return {
        event: {
          id: normalizedPrayerName.replace(/[^A-Za-z]/g, "") || "Maghrib",
          name: normalizedPrayerName || "Maghrib",
          time: "TEST",
          isTest: true,
        },
        secondsRemaining,
      };
    }

    return null;
  }
  const events = buildPrayerEvents(now, prayerRows, settings);
  const nowTime = now.getTime();

  for (const event of events) {
    const target = dateAtClockTime(now, event.time);
    if (!target) continue;

    const secondsRemaining = (target.getTime() - nowTime) / 1000;
    if (secondsRemaining > 0 && secondsRemaining <= 60) {
      return {
        event,
        secondsRemaining: Math.ceil(secondsRemaining),
      };
    }
  }

  return null;
}

function dateAtClockTime(date, time) {
  if (!isValidClockTime(time)) return null;
  const [hours, minutes] = parseApiTime(time).split(":").map(Number);
  const target = new Date(date);
  target.setHours(hours, minutes, 0, 0);
  return target;
}

function useLiveTime() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const intervalId = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(intervalId);
  }, []);

  return now;
}

function usePrayerTimes(settings, realNow, refreshToken) {
  const [state, setState] = useState(() => ({
    today: EMPTY_TIMINGS,
    tomorrow: EMPTY_TIMINGS,
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    loading: true,
    source: "loading",
    error: "",
    resolvedAddress: "",
    lastUpdated: null,
  }));

  const zonedRequestDate = getZonedDate(realNow, state.timeZone);
  const dateKey = formatDateKey(zonedRequestDate);

  useEffect(() => {
    let cancelled = false;
    const signature = settingsSignature(settings);
    const requestDate = dateFromKey(dateKey);

    const readCache = () => {
      try {
        const cache = JSON.parse(localStorage.getItem(CACHE_STORAGE_KEY));
        if (
          cache?.signature === signature &&
          cache?.dateKey === dateKey &&
          cache?.today &&
          cache?.tomorrow
        ) {
          return cache;
        }
      } catch {
        return null;
      }
      return null;
    };

    const cached = readCache();

    if (cached) {
      setState({
        today: cached.today,
        tomorrow: cached.tomorrow,
        timeZone: cached.timeZone,
        loading: true,
        source: "cache",
        error: "",
        resolvedAddress: cached.resolvedAddress || "",
        lastUpdated: cached.lastUpdated,
      });
    } else {
      setState((current) => ({
        ...current,
        today: EMPTY_TIMINGS,
        tomorrow: EMPTY_TIMINGS,
        loading: true,
        source: "loading",
        error: "",
      }));
    }

    async function fetchJson(url, timeoutMs = 12000) {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);

      try {
        const response = await fetch(url, {
          headers: { Accept: "application/json" },
          signal: controller.signal,
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        return await response.json();
      } finally {
        window.clearTimeout(timeoutId);
      }
    }

    async function resolvePostalCoordinates() {
      const postalCode = settings.postalCode.trim();
      const countryCode = normalizeCountryCode(settings.country);

      if (!postalCode) {
        throw new Error("Enter a ZIP or postal code in Mosque Profile.");
      }

      if (!countryCode) {
        throw new Error(
          "Enter a supported country name or two-letter country code.",
        );
      }

      const geocodeUrl = `${ZIPPOPOTAM_API}/${encodeURIComponent(
        countryCode,
      )}/${encodeURIComponent(postalCode)}`;
      const payload = await fetchJson(geocodeUrl, 9000);
      const place = payload?.places?.[0];
      const latitude = Number(place?.latitude);
      const longitude = Number(place?.longitude);

      if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
        throw new Error("The ZIP code could not be converted to coordinates.");
      }

      return {
        latitude,
        longitude,
        label: [
          place["place name"],
          place["state abbreviation"] || place.state,
          payload.country,
        ]
          .filter(Boolean)
          .join(", "),
      };
    }

    async function requestByCoordinates(date, location) {
      const url = new URL(`${ALADHAN_COORDINATE_API}/${formatApiDate(date)}`);
      url.searchParams.set("latitude", String(location.latitude));
      url.searchParams.set("longitude", String(location.longitude));
      url.searchParams.set("method", String(settings.calculationMethod));
      url.searchParams.set("school", String(settings.asrSchool));

      const payload = await fetchJson(url.toString());
      if (payload?.code !== 200 || !payload?.data?.timings) {
        throw new Error(payload?.status || "Prayer times were not returned.");
      }

      return payload.data;
    }

    async function requestByAddress(date) {
      const postalCode = settings.postalCode.trim();
      const country = settings.country.trim();
      const address = [postalCode, country].filter(Boolean).join(", ");
      const url = new URL(`${ALADHAN_ADDRESS_API}/${formatApiDate(date)}`);
      url.searchParams.set("address", address);
      url.searchParams.set("method", String(settings.calculationMethod));
      url.searchParams.set("school", String(settings.asrSchool));

      const payload = await fetchJson(url.toString());
      if (payload?.code !== 200 || !payload?.data?.timings) {
        throw new Error(payload?.status || "Prayer times were not returned.");
      }

      return payload.data;
    }

    async function loadPrayerTimes() {
      try {
        let todayData;
        let tomorrowData;
        let resolvedAddress = `${settings.postalCode}, ${settings.country}`;

        try {
          const location = await resolvePostalCoordinates();
          resolvedAddress = location.label || resolvedAddress;
          [todayData, tomorrowData] = await Promise.all([
            requestByCoordinates(requestDate, location),
            requestByCoordinates(addCalendarDays(requestDate, 1), location),
          ]);
        } catch (coordinateError) {
          [todayData, tomorrowData] = await Promise.all([
            requestByAddress(requestDate),
            requestByAddress(addCalendarDays(requestDate, 1)),
          ]);
        }

        if (cancelled) {
          return;
        }

        const nextState = {
          today: todayData.timings,
          tomorrow: tomorrowData.timings,
          timeZone:
            todayData.meta?.timezone ||
            Intl.DateTimeFormat().resolvedOptions().timeZone,
          loading: false,
          source: "live",
          error: "",
          resolvedAddress,
          lastUpdated: new Date().toISOString(),
        };

        setState(nextState);
        localStorage.setItem(
          CACHE_STORAGE_KEY,
          JSON.stringify({ signature, dateKey, ...nextState }),
        );
      } catch (error) {
        if (cancelled) {
          return;
        }

        setState((current) => ({
          ...current,
          loading: false,
          source: cached ? "cache" : "unavailable",
          error:
            error instanceof Error
              ? error.message
              : "Unable to load prayer times.",
        }));
      }
    }

    loadPrayerTimes();

    return () => {
      cancelled = true;
    };
  }, [
    dateKey,
    refreshToken,
    settings.asrSchool,
    settings.calculationMethod,
    settings.country,
    settings.postalCode,
  ]);

  return state;
}

function useNextPrayer(
  now,
  todayPrayers,
  tomorrowPrayers,
  settings,
) {
  return useMemo(() => {
    const todayEvents = buildPrayerEvents(now, todayPrayers, settings);
    const tomorrowDate = addCalendarDays(now, 1);
    const tomorrowEvents = buildPrayerEvents(
      tomorrowDate,
      tomorrowPrayers,
      settings,
    );

    let nextPrayer = null;
    let target = null;

    for (const prayer of todayEvents) {
      const candidate = dateAtTime(now, prayer.time);
      if (candidate.getTime() > now.getTime()) {
        nextPrayer = prayer;
        target = candidate;
        break;
      }
    }

    if (!nextPrayer && tomorrowEvents.length > 0) {
      nextPrayer = tomorrowEvents[0];
      target = dateAtTime(now, nextPrayer.time, 1);
    }

    if (!nextPrayer || !target) {
      return {
        prayer: { id: "loading", name: "Loading" },
        countdown: "--:--:--",
      };
    }

    const remainingSeconds = Math.max(
      0,
      Math.floor((target.getTime() - now.getTime()) / 1000),
    );
    const hours = Math.floor(remainingSeconds / 3600);
    const minutes = Math.floor((remainingSeconds % 3600) / 60);
    const seconds = remainingSeconds % 60;

    return {
      prayer: nextPrayer,
      countdown: `-${pad(hours)}:${pad(minutes)}:${pad(seconds)}`,
    };
  }, [now, settings, todayPrayers, tomorrowPrayers]);
}

function formatDateMetadata(date, hijriOffsetDays = 0) {
  const gregorianParts = new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).formatToParts(date);

  const getGregorian = (type) =>
    gregorianParts.find((part) => part.type === type)?.value ?? "";

  let hijri = "Islamic Calendar";

  try {
    const hijriDate = addCalendarDays(date, Number(hijriOffsetDays || 0));
    const hijriParts = new Intl.DateTimeFormat(
      "en-US-u-ca-islamic-umalqura",
      { day: "numeric", month: "long", year: "numeric" },
    ).formatToParts(hijriDate);
    const getHijri = (type) =>
      hijriParts.find((part) => part.type === type)?.value ?? "";
    hijri = `${getHijri("day")} ${getHijri("month")} ${getHijri("year")}H`;
  } catch {
    hijri = "Islamic Calendar";
  }

  return {
    weekday: getGregorian("weekday"),
    gregorian: `${getGregorian("day")} ${getGregorian("month")} ${getGregorian("year")}`,
    hijri,
  };
}

function DefaultMosqueIcon() {
  return (
    <div className="relative flex h-[6.35rem] w-[6.35rem] shrink-0 items-center justify-center overflow-hidden rounded-[1.15rem] bg-gradient-to-b from-yellow-100 via-yellow-400 to-amber-700 shadow-[0_10px_28px_rgba(0,0,0,0.34)] ring-1 ring-white/30">
      <svg viewBox="0 0 100 100" className="h-[88%] w-[88%]" aria-hidden="true">
        <path
          fill="#ffffff"
          d="M50 13C39.4 25.4 27.3 31.8 27.3 48.1c0 10.5 5.1 17.8 12.1 23.2V54.8c0-6 4.6-10.9 10.6-15.1 6 4.2 10.6 9.1 10.6 15.1v16.5c7-5.4 12.1-12.7 12.1-23.2C72.7 31.8 60.6 25.4 50 13Z"
        />
        <path
          fill="#ffffff"
          d="M31.5 72.2 50 57l18.5 15.2v19.2H58.2V73.1L50 66.4l-8.2 6.7v19.3H31.5Z"
        />
        <path
          fill="#ffffff"
          d="M72.8 11.2a13.5 13.5 0 1 0 5.8 25.7 11 11 0 1 1-5.8-25.7Z"
        />
        <path
          fill="#ffffff"
          d="m78.5 12.8 2 4.3 4.8.7-3.5 3.3.8 4.7-4.1-2.2-4.2 2.2.8-4.7-3.4-3.3 4.7-.7Z"
        />
      </svg>
    </div>
  );
}

function MosqueLogo({ logoDataUrl, mosqueName }) {
  if (!logoDataUrl) {
    return <DefaultMosqueIcon />;
  }

  return (
    <div className="flex h-[6.75rem] w-[6.75rem] shrink-0 items-center justify-center overflow-visible bg-transparent p-0">
      <img
        src={logoDataUrl}
        alt={`${mosqueName} logo`}
        className="h-full w-full scale-[1.06] object-contain drop-shadow-[0_10px_16px_rgba(0,0,0,0.38)]"
      />
    </div>
  );
}

function DateStrip({ now, hijriOffsetDays = 0 }) {
  const metadata = useMemo(
    () => formatDateMetadata(now, hijriOffsetDays),
    [now.toDateString(), hijriOffsetDays],
  );

  return (
    <div className="flex h-full items-center justify-end gap-3 px-8 text-white">
      <span
        className="h-2 w-2 rounded-full bg-green-400 shadow-[0_0_12px_rgba(74,222,128,0.95)]"
        aria-hidden="true"
      />
      <span className="text-[clamp(1rem,1.45vw,1.85rem)] font-black">
        {metadata.weekday}
      </span>
      <span className="text-[clamp(0.9rem,1.3vw,1.65rem)] font-light text-white/95">
        {metadata.gregorian} / {metadata.hijri}
      </span>
    </div>
  );
}

function CountdownBlock({ prayer, countdown }) {
  return (
    <div
      className="absolute right-8 top-[5.8rem] z-30 flex h-[3.35rem] min-w-[20rem] overflow-hidden rounded-lg border border-sky-400/90 bg-white/90 shadow-[0_8px_28px_rgba(0,0,0,0.35)] backdrop-blur-md"
      aria-live="polite"
    >
      <div className="flex w-14 items-center justify-center bg-[#0066c8] text-white">
        <svg
          viewBox="0 0 24 24"
          className="h-8 w-8"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="8.5" />
          <path d="M12 6.5v6l4 2.4" />
          <path d="M20.5 5.5 22 4" />
        </svg>
      </div>
      <div className="flex flex-1 items-center gap-2 px-4 text-slate-900">
        <span className="text-[1.45rem] font-medium">{prayer.name}</span>
        <span className="text-[1.45rem] font-black tracking-tight">
          {countdown}
        </span>
      </div>
    </div>
  );
}

function Header({ now, nextPrayer, settings }) {
  const titleParts = settings.mosqueName.trim().split(/\s+/);
  const firstWord = titleParts.shift() || "Masjid";
  const remainingTitle = titleParts.join(" ");
  const profileLine = [settings.mosqueAddress, settings.mosquePhone]
    .filter(Boolean)
    .join(" • ");

  return (
    <header className="absolute inset-x-0 top-0 z-40 h-[8.75rem]">
      <div className="absolute right-0 top-0 h-[4.4rem] w-[57%] bg-zinc-800/65 shadow-lg backdrop-blur-md">
        <DateStrip now={now} hijriOffsetDays={settings.hijriOffsetDays} />
      </div>

      <div className="absolute left-0 top-0 flex h-[8.75rem] w-[50%] min-w-[43rem] items-center gap-5 rounded-br-[4.2rem] bg-[#0056B3] px-4 shadow-[0_10px_24px_rgba(0,40,80,0.45)]">
        <MosqueLogo
          logoDataUrl={settings.logoDataUrl}
          mosqueName={settings.mosqueName}
        />
        <div className="min-w-0">
          <h1 className="whitespace-nowrap font-serif text-[clamp(2rem,3.25vw,4.1rem)] font-black leading-none tracking-tight text-white drop-shadow">
            <span className="text-yellow-300">{firstWord}</span>{" "}
            {remainingTitle}
          </h1>
          <p className="mt-3 max-w-[42rem] truncate text-[clamp(0.65rem,1vw,1.15rem)] font-medium tracking-[0.015em] text-white/95">
            {profileLine}
          </p>
        </div>
      </div>

      <CountdownBlock
        prayer={nextPrayer.prayer}
        countdown={nextPrayer.countdown}
      />
    </header>
  );
}

function PrayerSourceBadge({ prayerState, settings }) {
  const statusText = prayerState.loading
    ? "Updating prayer times…"
    : prayerState.source === "live"
      ? "ISNA live"
      : prayerState.source === "cache"
        ? "ISNA cached"
        : "Prayer times unavailable";

  return (
    <div
      className={`absolute right-6 top-[9.65rem] z-40 flex max-w-[36rem] items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-bold shadow-lg backdrop-blur-md ${
        prayerState.error
          ? "border-amber-300/35 bg-amber-950/70 text-amber-50"
          : "border-white/15 bg-black/55 text-white/90"
      }`}
      title={prayerState.error || prayerState.resolvedAddress}
    >
      <span
        className={`h-2 w-2 shrink-0 rounded-full ${
          prayerState.error
            ? "bg-amber-400"
            : prayerState.loading
              ? "animate-pulse bg-sky-300"
              : "bg-emerald-400"
        }`}
      />
      <span>{statusText}</span>
      <span className="text-white/45">•</span>
      <span className="max-w-[18rem] truncate text-white/75">
        {prayerState.resolvedAddress ||
          `ZIP ${settings.postalCode || "not set"} • ${settings.country}`}
      </span>
    </div>
  );
}

function AnnouncementSlide({ slide }) {
  return (
    <div className="flex min-h-[clamp(12rem,28vh,16rem)] flex-col justify-center px-10 py-[clamp(1rem,3vh,2rem)] text-center">
      <p className="text-sm font-black uppercase tracking-[0.32em] text-yellow-300/85">
        {slide.eyebrow}
      </p>
      <h2 className="mt-3 text-[clamp(2rem,3vw,3.7rem)] font-black leading-tight text-yellow-300">
        {slide.title}
      </h2>
      <p className="mx-auto mt-5 max-w-4xl text-[clamp(1rem,1.35vw,1.55rem)] font-medium leading-relaxed text-white/95">
        {slide.description}
      </p>
      <p className="mt-6 text-sm font-bold uppercase tracking-[0.25em] text-sky-200">
        {slide.footer}
      </p>
    </div>
  );
}

function DonationSlide({ slide }) {
  const raised = Math.max(0, Number(slide.raised) || 0);
  const target = Math.max(1, Number(slide.target) || 1);
  const percentage = Math.min(100, Math.round((raised / target) * 100));
  const currency = slide.currency || "$";

  return (
    <div className="grid min-h-[clamp(12rem,28vh,16rem)] grid-cols-[1.2fr_0.8fr] gap-8 px-10 py-[clamp(1rem,3vh,2rem)]">
      <div className="flex flex-col justify-center">
        <p className="text-sm font-black uppercase tracking-[0.3em] text-yellow-300">
          {slide.eyebrow}
        </p>
        <h2 className="mt-2 text-[clamp(1.8rem,2.6vw,3.3rem)] font-black leading-tight text-white">
          {slide.title}
        </h2>
        <p className="mt-3 max-w-2xl text-[clamp(0.9rem,1.1vw,1.25rem)] leading-relaxed text-white/80">
          {slide.description}
        </p>
        <div className="mt-6">
          <div className="mb-2 flex justify-between text-sm font-bold text-white/90">
            <span>
              {currency}
              {raised.toLocaleString()} raised
            </span>
            <span>
              {currency}
              {target.toLocaleString()} goal
            </span>
          </div>
          <div className="h-4 overflow-hidden rounded-full border border-white/15 bg-black/45">
            <div
              className="h-full rounded-full bg-gradient-to-r from-yellow-400 to-amber-500 shadow-[0_0_18px_rgba(250,204,21,0.75)] transition-all duration-1000"
              style={{ width: `${percentage}%` }}
            />
          </div>
        </div>
      </div>

      <div className="flex flex-col justify-center rounded-xl border border-white/15 bg-white/10 p-6 backdrop-blur-md">
        <p className="text-xs font-black uppercase tracking-[0.24em] text-sky-200">
          Bank Transfer
        </p>
        <dl className="mt-4 space-y-3 text-white">
          <div>
            <dt className="text-xs uppercase tracking-wider text-white/55">
              Bank
            </dt>
            <dd className="font-bold">{slide.bankName}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wider text-white/55">
              Account Name
            </dt>
            <dd className="font-bold">{slide.accountName}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wider text-white/55">
              Account Number
            </dt>
            <dd className="font-mono text-xl font-black tracking-wider text-yellow-300">
              {slide.accountNumber}
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}

function HadithSlide({ slide }) {
  return (
    <div className="relative flex min-h-[clamp(12rem,28vh,16rem)] flex-col items-center justify-center overflow-hidden px-12 py-[clamp(1rem,3vh,2rem)] text-center">
      <span
        className="absolute left-8 top-2 font-serif text-[9rem] leading-none text-yellow-300/15"
        aria-hidden="true"
      >
        “
      </span>
      <p className="text-sm font-black uppercase tracking-[0.32em] text-yellow-300">
        {slide.eyebrow}
      </p>
      <blockquote className="relative z-10 mx-auto mt-5 max-w-4xl text-[clamp(1.3rem,2vw,2.35rem)] font-semibold italic leading-relaxed text-white">
        “{slide.quote}”
      </blockquote>
      <cite className="mt-6 text-[clamp(0.8rem,1vw,1.1rem)] font-bold not-italic uppercase tracking-[0.22em] text-sky-200">
        {slide.source}
      </cite>
    </div>
  );
}

function SlideContent({ slide }) {
  if (slide.type === "donation") {
    return <DonationSlide slide={slide} />;
  }

  if (slide.type === "hadith") {
    return <HadithSlide slide={slide} />;
  }

  return <AnnouncementSlide slide={slide} />;
}

function JumuahShiftCard({ label, shift, highlighted = false, timeFormat = "12h" }) {
  return (
    <div
      className={`grid min-w-0 grid-cols-[auto_1fr_1fr] items-center gap-4 rounded-xl border px-4 py-3 ${
        highlighted
          ? "border-yellow-300/35 bg-yellow-300/10"
          : "border-white/10 bg-white/[0.055]"
      }`}
    >
      <div className="min-w-[5.5rem]">
        <p
          className={`text-[clamp(0.78rem,0.95vw,1.05rem)] font-black uppercase tracking-[0.13em] ${
            highlighted ? "text-yellow-300" : "text-white"
          }`}
        >
          {label}
        </p>
        <p className="mt-0.5 text-[0.62rem] font-bold uppercase tracking-[0.18em] text-white/45">
          Friday
        </p>
      </div>

      <div className="min-w-0 border-l border-white/10 pl-4">
        <p className="text-[0.58rem] font-black uppercase tracking-[0.18em] text-sky-200/80">
          Khutbah
        </p>
        <p className="mt-1 whitespace-nowrap text-[clamp(0.98rem,1.25vw,1.4rem)] font-black leading-none text-white">
          {formatDisplayTime(shift.khutbah, timeFormat)}
        </p>
      </div>

      <div className="min-w-0 border-l border-white/10 pl-4">
        <p className="text-[0.58rem] font-black uppercase tracking-[0.18em] text-emerald-200/80">
          Iqamah
        </p>
        <p
          className={`mt-1 whitespace-nowrap text-[clamp(0.98rem,1.25vw,1.4rem)] font-black leading-none ${
            highlighted ? "text-yellow-300" : "text-white"
          }`}
        >
          {formatDisplayTime(shift.iqamah, timeFormat)}
        </p>
      </div>
    </div>
  );
}

function JumuahSchedulePanel({ jumuah, timeFormat = "12h" }) {
  const secondShiftEnabled = jumuah.shift2.enabled !== false;

  return (
    <section className="mt-3 overflow-hidden rounded-2xl border border-white/10 bg-black/40 px-4 py-3 shadow-[0_18px_55px_rgba(0,0,0,0.32)] backdrop-blur-sm">
      <div className="mb-2.5 flex items-center justify-center gap-3 text-center">
        <span className="h-px w-10 bg-gradient-to-r from-transparent to-yellow-300/60" />
        <p className="text-[0.65rem] font-black uppercase tracking-[0.28em] text-yellow-300">
          Friday Jumu&apos;ah Schedule
        </p>
        <span className="h-px w-10 bg-gradient-to-l from-transparent to-yellow-300/60" />
      </div>

      <div
        className={`grid gap-3 ${
          secondShiftEnabled ? "grid-cols-2" : "mx-auto max-w-xl grid-cols-1"
        }`}
      >
        <JumuahShiftCard label="Jumu'ah 1" shift={jumuah.shift1} highlighted timeFormat={timeFormat} />
        {secondShiftEnabled ? (
          <JumuahShiftCard label="Jumu'ah 2" shift={jumuah.shift2} timeFormat={timeFormat} />
        ) : null}
      </div>
    </section>
  );
}

function AnnouncementCarousel({ slider, jumuah, timeFormat = "12h" }) {
  const enabledSlides = useMemo(() => {
    const slides = slider.slides.filter((slide) => slide.enabled !== false);
    return slides.length > 0 ? slides : [DEFAULT_SLIDES[0]];
  }, [slider.slides]);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);

  useEffect(() => {
    setActiveSlideIndex((current) =>
      Math.min(current, Math.max(0, enabledSlides.length - 1)),
    );
  }, [enabledSlides.length]);

  useEffect(() => {
    if (enabledSlides.length <= 1) {
      return undefined;
    }

    const intervalMs = clampNumber(
      slider.intervalSeconds,
      3,
      60,
      6,
    ) * 1000;
    const intervalId = window.setInterval(() => {
      setActiveSlideIndex((current) => (current + 1) % enabledSlides.length);
    }, intervalMs);

    return () => window.clearInterval(intervalId);
  }, [enabledSlides.length, slider.intervalSeconds]);

  const activeSlide = enabledSlides[activeSlideIndex] || enabledSlides[0];

  return (
    <section className="absolute left-1/2 top-[22%] z-10 w-[68%] -translate-x-1/2">
      <div
        key={`${activeSlide.id}-${activeSlideIndex}`}
        className="prayer-slide-enter overflow-hidden rounded-2xl border border-white/10 bg-black/40 shadow-[0_24px_80px_rgba(0,0,0,0.42)] backdrop-blur-sm"
      >
        <SlideContent slide={activeSlide} />
      </div>

      {enabledSlides.length > 1 ? (
        <div className="mt-3 flex justify-center gap-2">
          {enabledSlides.map((slide, index) => (
            <button
              key={slide.id}
              type="button"
              aria-label={`Show slide ${index + 1}`}
              aria-current={activeSlideIndex === index}
              onClick={() => setActiveSlideIndex(index)}
              className={`h-2.5 rounded-full transition-all duration-300 ${
                activeSlideIndex === index
                  ? "w-10 bg-yellow-300 shadow-[0_0_12px_rgba(253,224,71,0.85)]"
                  : "w-2.5 bg-white/45 hover:bg-white/70"
              }`}
            />
          ))}
        </div>
      ) : null}

      <JumuahSchedulePanel jumuah={jumuah} timeFormat={timeFormat} />
    </section>
  );
}

function PrayerSlot({ prayer, isHighlighted, timeFormat = "12h" }) {
  const primaryTime = formatDisplayTime(prayer.adhanTime ?? prayer.time, timeFormat);
  const iqamahTime = formatDisplayTime(
    prayer.iqamahTime ?? prayer.iqamah ?? prayer.time,
    timeFormat,
  );

  return (
    <div
      className={`relative flex h-full min-w-0 flex-col items-center justify-center border-l border-white/10 px-2 text-center ${
        isHighlighted ? "prayer-active" : ""
      }`}
    >
      {isHighlighted ? (
        <span className="absolute inset-x-3 top-0 h-[3px] rounded-full bg-yellow-300 shadow-[0_0_18px_rgba(253,224,71,0.95)]" />
      ) : null}

      <p
        className={`truncate text-[clamp(0.9rem,1.25vw,1.55rem)] font-black leading-none ${
          isHighlighted ? "text-yellow-300" : "text-white/95"
        }`}
      >
        {prayer.name}
      </p>

      <div className="mt-2 flex w-full flex-col items-center">
        <p
          className={`text-[clamp(0.48rem,0.58vw,0.72rem)] font-black uppercase tracking-[0.2em] ${
            isHighlighted ? "text-yellow-200/90" : "text-sky-200/85"
          }`}
        >
          {prayer.primaryLabel ?? "AZAN"}
        </p>
        <p
          className={`mt-0.5 whitespace-nowrap text-[clamp(1.35rem,2vw,2.45rem)] font-black leading-none tracking-tight ${
            isHighlighted
              ? "text-yellow-300 drop-shadow-[0_0_14px_rgba(250,204,21,0.8)]"
              : "text-white"
          }`}
        >
          {primaryTime}
        </p>
      </div>

      <div
        className={`mt-2 flex w-[92%] items-center justify-center gap-2 rounded-lg border px-2 py-1.5 leading-none ${
          isHighlighted
            ? "border-yellow-300/35 bg-yellow-300/20 text-yellow-50"
            : "border-white/10 bg-white/[0.06] text-white/90"
        }`}
      >
        <span className="text-[clamp(0.42rem,0.5vw,0.62rem)] font-black uppercase tracking-[0.12em]">
          {prayer.secondaryLabel ?? "IQAMAH"}
        </span>
        <span className="whitespace-nowrap text-[clamp(0.72rem,0.9vw,1.08rem)] font-black tracking-tight">
          {iqamahTime}
        </span>
      </div>

      {prayer.secondaryDetail ? (
        <p className="mt-1 max-w-[95%] truncate text-[clamp(0.34rem,0.42vw,0.52rem)] font-bold uppercase tracking-wide text-yellow-200/90">
          {prayer.secondaryDetail}
        </p>
      ) : null}
    </div>
  );
}

function PrayerTimesBar({ prayers, activePrayerId, timeFormat = "12h" }) {
  return (
    <section className="absolute bottom-10 left-0 z-20 flex h-[clamp(9.75rem,17vh,11.75rem)] w-full items-center border-y border-white/10 bg-black/85 backdrop-blur-md">
      <div
        className="grid h-full w-full"
        style={{
          gridTemplateColumns:
            "clamp(13.75rem,16vw,17rem) repeat(5, minmax(0, 1fr))",
        }}
      >
        <div aria-hidden="true" />
        {prayers.map((prayer) => (
          <PrayerSlot
            key={prayer.id}
            prayer={prayer}
            isHighlighted={prayer.id === activePrayerId}
            timeFormat={timeFormat}
          />
        ))}
      </div>
    </section>
  );
}

function AnalogClock({ now }) {
  const hours = now.getHours();
  const minutes = now.getMinutes();
  const seconds = now.getSeconds();
  const hourAngle = (hours % 12) * 30 + minutes * 0.5;
  const minuteAngle = minutes * 6 + seconds * 0.1;
  const secondAngle = seconds * 6;
  const cardinalNumbers = [
    { value: "12", className: "left-1/2 top-[8%] -translate-x-1/2" },
    { value: "3", className: "right-[8%] top-1/2 -translate-y-1/2" },
    { value: "6", className: "bottom-[7%] left-1/2 -translate-x-1/2" },
    { value: "9", className: "left-[8%] top-1/2 -translate-y-1/2" },
  ];

  return (
    <aside className="absolute bottom-[3.15rem] left-[0.75rem] z-40 aspect-square w-[clamp(13.25rem,15.5vw,16.5rem)] rounded-full border-[0.45rem] border-[#075da0] bg-[#0B3A60] shadow-[0_12px_35px_rgba(0,0,0,0.55),inset_0_0_28px_rgba(0,0,0,0.55),0_0_0_4px_rgba(16,116,183,0.35)]">
      <div className="absolute inset-[0.35rem] rounded-full border border-sky-300/30 bg-[radial-gradient(circle_at_center,rgba(19,79,126,0.95),rgba(4,35,66,0.98))]">
        {Array.from({ length: 60 }, (_, index) => {
          const isHourTick = index % 5 === 0;
          return (
            <span
              key={index}
              className="absolute bottom-1/2 left-1/2 h-[43%] w-px origin-bottom"
              style={{
                transform: `translateX(-50%) rotate(${index * 6}deg)`,
              }}
            >
              <span
                className={`absolute left-1/2 top-0 -translate-x-1/2 rounded-full bg-white/80 ${
                  isHourTick ? "h-3 w-[2px]" : "h-1.5 w-px"
                }`}
              />
            </span>
          );
        })}

        {cardinalNumbers.map((number) => (
          <span
            key={number.value}
            className={`absolute z-10 text-[1rem] font-bold text-white ${number.className}`}
          >
            {number.value}
          </span>
        ))}

        <div className="absolute left-1/2 top-[64%] z-10 -translate-x-1/2 text-center leading-none text-white">
          <p className="whitespace-nowrap text-[0.62rem] font-black tracking-[0.035em]">MasjidSinage</p>
          <p className="mt-1 text-[0.32rem] font-semibold tracking-[0.12em] text-white/80">
            VERSION 11.0.0
          </p>
        </div>

        <div
          className="absolute bottom-1/2 left-1/2 z-20 h-[25%] w-[0.42rem] origin-bottom rounded-full bg-white shadow-[0_0_5px_rgba(255,255,255,0.45)]"
          style={{ transform: `translateX(-50%) rotate(${hourAngle}deg)` }}
        />
        <div
          className="absolute bottom-1/2 left-1/2 z-20 h-[35%] w-[0.25rem] origin-bottom bg-slate-200 shadow-[0_0_5px_rgba(255,255,255,0.4)]"
          style={{
            transform: `translateX(-50%) rotate(${minuteAngle}deg)`,
            clipPath: "polygon(40% 0%, 60% 0%, 75% 100%, 25% 100%)",
          }}
        />
        <div
          className="absolute bottom-[44%] left-1/2 z-30 h-[43%] w-[0.14rem] origin-[50%_86%] bg-red-500 shadow-[0_0_5px_rgba(239,68,68,0.9)]"
          style={{ transform: `translateX(-50%) rotate(${secondAngle}deg)` }}
        />
        <div className="absolute left-1/2 top-1/2 z-40 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-red-500 bg-[#082d4f] shadow-[0_0_5px_rgba(239,68,68,0.9)]" />
      </div>
    </aside>
  );
}

function SettingsButton({ onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Open prayer signage settings"
      className="group absolute right-6 top-[12.6rem] z-[70] flex h-12 items-center gap-2 rounded-full border-2 border-white/85 bg-[#0066c8] px-4 text-white shadow-[0_10px_28px_rgba(0,0,0,0.55)] transition hover:scale-[1.03] hover:bg-[#0877df] focus:outline-none focus:ring-4 focus:ring-yellow-300/60"
    >
      <svg
        viewBox="0 0 24 24"
        className="h-6 w-6 transition-transform duration-500 group-hover:rotate-90"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        aria-hidden="true"
      >
        <path d="M12 8.2a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6Z" />
        <path d="m19.2 13.4 1.4 1.1-1.8 3.1-1.7-.7a7.5 7.5 0 0 1-2.3 1.3l-.3 1.8h-3.6l-.3-1.8a7.5 7.5 0 0 1-2.3-1.3l-1.7.7-1.8-3.1 1.4-1.1a7.8 7.8 0 0 1 0-2.8L4.8 9.5l1.8-3.1 1.7.7a7.5 7.5 0 0 1 2.3-1.3l.3-1.8h3.6l.3 1.8a7.5 7.5 0 0 1 2.3 1.3l1.7-.7 1.8 3.1-1.4 1.1a7.8 7.8 0 0 1 0 2.8Z" />
      </svg>
      <span className="text-sm font-black uppercase tracking-[0.12em]">
        Settings
      </span>
      <span className="rounded-full bg-white/15 px-1.5 py-0.5 text-[0.58rem] font-black tracking-wide text-white/85">
        v22
      </span>
    </button>
  );
}

function FieldLabel({ children }) {
  return (
    <span className="mb-1.5 block text-xs font-black uppercase tracking-[0.16em] text-sky-200">
      {children}
    </span>
  );
}

function TextField({
  label,
  value,
  onChange,
  type = "text",
  placeholder = "",
  multiline = false,
}) {
  const sharedClassName =
    "w-full rounded-lg border border-white/15 bg-white/10 px-3 text-sm font-semibold text-white outline-none transition placeholder:text-white/35 focus:border-yellow-300 focus:bg-white/15 focus:ring-2 focus:ring-yellow-300/20";

  return (
    <label className="block">
      <FieldLabel>{label}</FieldLabel>
      {multiline ? (
        <textarea
          rows={4}
          value={value}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
          className={`${sharedClassName} resize-y py-3`}
        />
      ) : (
        <input
          type={type}
          value={value}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
          className={`${sharedClassName} h-11`}
        />
      )}
    </label>
  );
}

function SelectField({ label, value, onChange, children }) {
  return (
    <label className="block">
      {label ? <FieldLabel>{label}</FieldLabel> : null}
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-11 w-full rounded-lg border border-white/15 bg-[#15334b] px-3 text-sm font-semibold text-white outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/20"
      >
        {children}
      </select>
    </label>
  );
}

function RangeField({ label, value, min, max, step = 1, onChange, valueLabel }) {
  return (
    <label className="block">
      <div className="mb-2 flex items-center justify-between gap-3">
        <FieldLabel>{label}</FieldLabel>
        <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-black text-emerald-300">
          {valueLabel ?? value}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="h-2 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-emerald-400"
      />
    </label>
  );
}

function Toggle({ checked, onChange, label }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-3">
      <span className="text-sm font-bold text-white/80">{label}</span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="peer sr-only"
      />
      <span className="relative h-6 w-11 rounded-full bg-white/15 transition peer-checked:bg-emerald-500 peer-focus:ring-4 peer-focus:ring-emerald-400/20 after:absolute after:left-1 after:top-1 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-5" />
    </label>
  );
}

function buildOffsetOptions() {
  const options = [];
  for (let value = -30; value <= 120; value += 5) {
    options.push(value);
  }
  return options;
}

const OFFSET_OPTIONS = buildOffsetOptions();

function IqamahRuleRow({ prayer, rule, onChange }) {
  const updateRule = (patch) => onChange({ ...rule, ...patch });

  return (
    <div className="grid grid-cols-[6rem_1fr_1fr] items-center gap-3 rounded-xl border border-white/10 bg-white/[0.045] p-3">
      <p className="font-serif text-sm font-black text-white">{prayer}</p>
      <SelectField
        value={rule.mode}
        onChange={(value) => updateRule({ mode: value })}
      >
        <option value="fixed">Fixed clock time</option>
        <option value="offset">Offset (after Adhan)</option>
      </SelectField>

      {rule.mode === "fixed" ? (
        <input
          type="time"
          value={rule.fixedTime}
          onChange={(event) => updateRule({ fixedTime: event.target.value })}
          className="h-11 w-full rounded-lg border border-white/15 bg-white/10 px-3 text-sm font-black text-white outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/20"
        />
      ) : (
        <SelectField
          value={String(rule.offsetMinutes)}
          onChange={(value) =>
            updateRule({ offsetMinutes: clampNumber(value, -30, 120, 0) })
          }
        >
          {OFFSET_OPTIONS.map((minutes) => (
            <option key={minutes} value={minutes}>
              {minutes >= 0 ? "+" : ""}
              {minutes} minutes
            </option>
          ))}
        </SelectField>
      )}
    </div>
  );
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Unable to read the image file."));
    reader.readAsDataURL(file);
  });
}

function loadImage(dataUrl) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("The selected file is not a valid image."));
    image.src = dataUrl;
  });
}

async function prepareSliderImage(file) {
  if (!file) {
    return "";
  }

  if (!file.type.startsWith("image/")) {
    throw new Error("Choose a PNG, JPG, or WebP image.");
  }

  if (file.size > 12 * 1024 * 1024) {
    throw new Error("Each slider image must be smaller than 12 MB.");
  }

  const source = await readFileAsDataUrl(file);
  const image = await loadImage(source);
  const outputWidth = 1280;
  const outputHeight = 720;
  const sourceRatio = image.width / image.height;
  const targetRatio = outputWidth / outputHeight;
  let sourceX = 0;
  let sourceY = 0;
  let sourceWidth = image.width;
  let sourceHeight = image.height;

  if (sourceRatio > targetRatio) {
    sourceWidth = Math.round(image.height * targetRatio);
    sourceX = Math.round((image.width - sourceWidth) / 2);
  } else {
    sourceHeight = Math.round(image.width / targetRatio);
    sourceY = Math.round((image.height - sourceHeight) / 2);
  }

  const canvas = document.createElement("canvas");
  canvas.width = outputWidth;
  canvas.height = outputHeight;
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Your browser could not process the slider image.");
  }

  context.drawImage(
    image,
    sourceX,
    sourceY,
    sourceWidth,
    sourceHeight,
    0,
    0,
    outputWidth,
    outputHeight,
  );

  return canvas.toDataURL("image/webp", 0.78);
}

async function prepareLogo(file) {
  if (!file) {
    return "";
  }

  if (!file.type.startsWith("image/")) {
    throw new Error("Choose a PNG, JPG, WebP, or SVG image.");
  }

  if (file.size > 8 * 1024 * 1024) {
    throw new Error("Logo file must be smaller than 8 MB.");
  }

  const source = await readFileAsDataUrl(file);
  const image = await loadImage(source);
  const maxSize = 512;
  const scale = Math.min(1, maxSize / image.width, maxSize / image.height);
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Your browser could not process the logo.");
  }

  context.clearRect(0, 0, width, height);
  context.drawImage(image, 0, 0, width, height);

  // Remove only near-white pixels connected to the outer image edges. This
  // clears common white logo backgrounds without erasing enclosed white marks.
  const imageData = context.getImageData(0, 0, width, height);
  const pixels = imageData.data;
  const visited = new Uint8Array(width * height);
  const queue = [];
  let queueIndex = 0;

  const isEdgeWhite = (pixelIndex) => {
    const offset = pixelIndex * 4;
    const red = pixels[offset];
    const green = pixels[offset + 1];
    const blue = pixels[offset + 2];
    const alpha = pixels[offset + 3];
    const brightest = Math.max(red, green, blue);
    const darkest = Math.min(red, green, blue);

    return (
      alpha > 0 &&
      red >= 238 &&
      green >= 238 &&
      blue >= 238 &&
      brightest - darkest <= 18
    );
  };

  const enqueue = (x, y) => {
    const pixelIndex = y * width + x;
    if (visited[pixelIndex] || !isEdgeWhite(pixelIndex)) {
      return;
    }
    visited[pixelIndex] = 1;
    queue.push(pixelIndex);
  };

  for (let x = 0; x < width; x += 1) {
    enqueue(x, 0);
    enqueue(x, height - 1);
  }
  for (let y = 1; y < height - 1; y += 1) {
    enqueue(0, y);
    enqueue(width - 1, y);
  }

  while (queueIndex < queue.length) {
    const pixelIndex = queue[queueIndex];
    queueIndex += 1;
    const x = pixelIndex % width;
    const y = Math.floor(pixelIndex / width);
    pixels[pixelIndex * 4 + 3] = 0;

    if (x > 0) enqueue(x - 1, y);
    if (x + 1 < width) enqueue(x + 1, y);
    if (y > 0) enqueue(x, y - 1);
    if (y + 1 < height) enqueue(x, y + 1);
  }

  context.putImageData(imageData, 0, 0);

  // Trim transparent margins so the uploaded emblem fills the header cleanly.
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const alpha = pixels[(y * width + x) * 4 + 3];
      if (alpha > 12) {
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
      }
    }
  }

  if (maxX < minX || maxY < minY) {
    throw new Error("The selected logo became empty after background removal.");
  }

  const trimPadding = 4;
  const sourceX = Math.max(0, minX - trimPadding);
  const sourceY = Math.max(0, minY - trimPadding);
  const sourceWidth = Math.min(width - sourceX, maxX - minX + 1 + trimPadding * 2);
  const sourceHeight = Math.min(height - sourceY, maxY - minY + 1 + trimPadding * 2);
  const outputCanvas = document.createElement("canvas");
  outputCanvas.width = sourceWidth;
  outputCanvas.height = sourceHeight;
  const outputContext = outputCanvas.getContext("2d");

  if (!outputContext) {
    throw new Error("Your browser could not finish processing the logo.");
  }

  outputContext.clearRect(0, 0, sourceWidth, sourceHeight);
  outputContext.drawImage(
    canvas,
    sourceX,
    sourceY,
    sourceWidth,
    sourceHeight,
    0,
    0,
    sourceWidth,
    sourceHeight,
  );

  return outputCanvas.toDataURL("image/png");
}

function SectionCard({ title, description, action, children }) {
  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.045] p-5">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-black text-white">{title}</h3>
          {description ? (
            <p className="mt-1 text-sm leading-relaxed text-white/55">
              {description}
            </p>
          ) : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function DisplaySettings({ draft, setDraft, onTestPreAdhan, onTestPreIqamah }) {
  const tvDisplayUrl =
    typeof window !== "undefined"
      ? new URL("/tv", window.location.origin).toString()
      : "/tv";
  const adminUrl =
    typeof window !== "undefined"
      ? new URL("/admin", window.location.origin).toString()
      : "/admin";
  const update = (key, value) => {
    setDraft((current) => ({ ...current, [key]: value }));
  };

  const updateDisplay = (key, value) => {
    setDraft((current) => ({
      ...current,
      display: { ...current.display, [key]: value },
    }));
  };

  const updateExtraTimes = (key, value) => {
    setDraft((current) => ({
      ...current,
      extraTimes: { ...current.extraTimes, [key]: value },
    }));
  };

  return (
    <div className="space-y-5">
      <SectionCard
        title="Theme preset"
        description="Choose the complete television layout. The selected preset only changes presentation; prayer calculation, API synchronization, Iqamah rules, and saved content remain shared."
      >
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {Object.values(THEME_REGISTRY).map((theme) => {
            const selected = draft.themePreset === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => update("themePreset", theme.id)}
                className={`rounded-2xl border p-5 text-left transition ${
                  selected
                    ? "border-yellow-300 bg-yellow-300/10 shadow-[0_0_0_1px_rgba(253,224,71,0.22)]"
                    : "border-white/10 bg-white/[0.035] hover:border-white/20 hover:bg-white/[0.07]"
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <p className={`text-lg font-black ${selected ? "text-yellow-300" : "text-white"}`}>
                    {theme.name}
                  </p>
                  <span className={`h-4 w-4 rounded-full border-2 ${selected ? "border-yellow-300 bg-yellow-300" : "border-white/30"}`} />
                </div>
                <p className="mt-2 text-sm leading-relaxed text-white/55">
                  {theme.description}
                </p>
              </button>
            );
          })}
        </div>
      </SectionCard>

      <SectionCard
        title="TV display link"
        description="Use the display-only address on the television or kiosk player. It hides every settings control while preserving prayer synchronization, countdown takeovers, themes, and announcements."
      >
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <FieldLabel>Display-only URL</FieldLabel>
            <div className="mt-2 rounded-xl border border-emerald-300/20 bg-emerald-300/[0.06] px-4 py-3 font-mono text-sm text-emerald-50 break-all">
              {tvDisplayUrl}
            </div>
            <p className="mt-2 text-xs leading-relaxed text-white/45">
              Keep the normal admin address private for configuration: <span className="font-mono text-white/70">{adminUrl}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => window.open(tvDisplayUrl, "_blank", "noopener,noreferrer")}
            className="rounded-xl border border-emerald-300/35 bg-emerald-300/15 px-5 py-3 text-sm font-black text-emerald-100 transition hover:border-emerald-200/60 hover:bg-emerald-300/25"
          >
            Open TV display
          </button>
        </div>
      </SectionCard>

      <SectionCard
        title="Global display rules"
        description="These options carry across every theme preset."
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <SelectField
            label="Clock format"
            value={draft.timeFormat}
            onChange={(value) => update("timeFormat", value)}
          >
            <option value="12h">12-hour (AM / PM)</option>
            <option value="24h">24-hour</option>
          </SelectField>

          <TextField
            label="Hijri day adjustment"
            type="number"
            value={draft.hijriOffsetDays}
            onChange={(value) => update("hijriOffsetDays", clampNumber(value, -3, 3, 0))}
          />

          {draft.themePreset === THEME_PRESETS.MASJID_SIGNAGE_2 ? (
            <SelectField
              label="MasjidSinage 2 lower grid"
              value={draft.display.secondaryGridMode}
              onChange={(value) => updateDisplay("secondaryGridMode", value)}
            >
              <option value="dual-jumuah">Dual Jumu'ah schedule</option>
              <option value="extra-times">Extra times (Sunrise, Ishraq, Tahajjud, Chasht)</option>
            </SelectField>
          ) : draft.themePreset === THEME_PRESETS.DYNAMIC_SLIDER_PANEL ? (
            <SelectField
              label="Prayer sidebar placement"
              value={draft.display.dynamicSliderSidebarSide}
              onChange={(value) => updateDisplay("dynamicSliderSidebarSide", value)}
            >
              <option value="left">Sidebar left · slider right</option>
              <option value="right">Sidebar right · slider left</option>
            </SelectField>
          ) : draft.themePreset === THEME_PRESETS.CELESTIAL_GLOW ? (
            <div className="rounded-xl border border-white/10 bg-white/[0.035] px-4 py-3">
              <FieldLabel>Community Connect preset</FieldLabel>
              <p className="text-sm leading-relaxed text-white/55">
                Customize the clean emerald dashboard, hero clock, QR connection panel, and distance-friendly prayer cards below.
              </p>
            </div>
          ) : draft.themePreset === THEME_PRESETS.CELEBRATION_RAMADAN ? (
            <div className="rounded-xl border border-white/10 bg-white/[0.035] px-4 py-3">
              <FieldLabel>Celebration preset status</FieldLabel>
              <p className="text-sm leading-relaxed text-white/55">
                Customize the festive palette, active-prayer glow, decorative pattern strength, and seasonal greeting below.
              </p>
            </div>
          ) : draft.themePreset === THEME_PRESETS.TEAL_PRAYER_MATRIX ? (
            <div className="rounded-xl border border-white/10 bg-white/[0.035] px-4 py-3">
              <FieldLabel>Teal Prayer Matrix preset</FieldLabel>
              <p className="text-sm leading-relaxed text-white/55">
                This clean table layout uses the shared mosque profile, logo, prayer rules, Jumu'ah times, clock format, dates, and announcement ticker.
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-white/10 bg-white/[0.035] px-4 py-3">
              <FieldLabel>Theme-specific panel</FieldLabel>
              <p className="text-sm leading-relaxed text-white/55">
                This preset uses its own responsive information layout while preserving the shared prayer, date, and profile settings.
              </p>
            </div>
          )}
        </div>
      </SectionCard>

      <SectionCard
        title="One-minute countdown tests"
        description="Preview both full-screen countdown takeovers immediately. Tests do not change prayer times, Iqamah rules, offsets, or saved settings."
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-amber-300/20 bg-amber-300/[0.06] p-4">
            <p className="font-black text-amber-100">Pre-Adhan screen</p>
            <p className="mt-1 text-sm leading-relaxed text-white/55">
              Starts a simulated Maghrib countdown at <strong className="text-white">-01:00</strong>.
            </p>
            <button
              type="button"
              onClick={onTestPreAdhan}
              className="mt-4 rounded-xl border border-amber-300/35 bg-amber-300/15 px-4 py-2.5 text-sm font-black text-amber-100 shadow-[0_8px_24px_rgba(251,191,36,0.12)] transition hover:border-amber-200/60 hover:bg-amber-300/25"
            >
              Test Adhan countdown
            </button>
          </div>

          <div className="rounded-xl border border-sky-300/20 bg-sky-300/[0.06] p-4">
            <p className="font-black text-sky-100">Pre-Iqamah screen</p>
            <p className="mt-1 text-sm leading-relaxed text-white/55">
              Starts a simulated Isha Iqamah countdown at <strong className="text-white">00:59</strong> with the flip-clock design.
            </p>
            <button
              type="button"
              onClick={onTestPreIqamah}
              className="mt-4 rounded-xl border border-sky-300/35 bg-sky-300/15 px-4 py-2.5 text-sm font-black text-sky-100 shadow-[0_8px_24px_rgba(56,189,248,0.12)] transition hover:border-sky-200/60 hover:bg-sky-300/25"
            >
              Test Iqamah countdown
            </button>
          </div>
        </div>
      </SectionCard>

      {draft.themePreset === THEME_PRESETS.CELESTIAL_GLOW ? (
        <SectionCard
          title="Community Connect design controls"
          description="Customize the new connected-masjid dashboard while preserving shared API synchronization, prayer rules, Jumu'ah schedules, profile information, and date settings."
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            <SelectField
              label="Background style"
              value={draft.celestialPreset.backgroundType}
              onChange={(value) =>
                setDraft((current) => ({
                  ...current,
                  celestialPreset: { ...current.celestialPreset, backgroundType: value },
                }))
              }
            >
              <option value="mint">Light mint</option>
              <option value="warm">Warm cream</option>
              <option value="dark">Minimal dark</option>
            </SelectField>

            <TextField
              label="Emerald accent color"
              type="color"
              value={draft.celestialPreset.accentColor}
              onChange={(value) =>
                setDraft((current) => ({
                  ...current,
                  celestialPreset: { ...current.celestialPreset, accentColor: value },
                }))
              }
            />

            <SelectField
              label="Hero clock"
              value={draft.celestialPreset.heroClockStyle}
              onChange={(value) =>
                setDraft((current) => ({
                  ...current,
                  celestialPreset: { ...current.celestialPreset, heroClockStyle: value },
                }))
              }
            >
              <option value="analog">Premium analog clock</option>
              <option value="digital">Bold digital clock</option>
            </SelectField>

            <RangeField
              label="Overall font scale"
              min={0.88}
              max={1.2}
              step={0.04}
              value={draft.celestialPreset.fontScale}
              valueLabel={`${Math.round(Number(draft.celestialPreset.fontScale || 1) * 100)}%`}
              onChange={(value) =>
                setDraft((current) => ({
                  ...current,
                  celestialPreset: { ...current.celestialPreset, fontScale: Number(value) },
                }))
              }
            />

            <div className="rounded-xl border border-white/10 bg-white/[0.035] px-4 py-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <FieldLabel>Show QR connection card</FieldLabel>
                  <p className="mt-1 text-xs leading-relaxed text-white/50">
                    Display the community connection QR card on the right side of the hero.
                  </p>
                </div>
                <Toggle
                  checked={draft.celestialPreset.showQr !== false}
                  onChange={(checked) =>
                    setDraft((current) => ({
                      ...current,
                      celestialPreset: { ...current.celestialPreset, showQr: checked },
                    }))
                  }
                  label=""
                />
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/[0.035] px-4 py-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <FieldLabel>Display second Jumu'ah</FieldLabel>
                  <p className="mt-1 text-xs leading-relaxed text-white/50">
                    Show the second Friday prayer time inside the compact Jumu'ah notice.
                  </p>
                </div>
                <Toggle
                  checked={draft.jumuah.shift2.enabled}
                  onChange={(checked) =>
                    setDraft((current) => ({
                      ...current,
                      jumuah: {
                        ...current.jumuah,
                        shift2: { ...current.jumuah.shift2, enabled: checked },
                      },
                    }))
                  }
                  label=""
                />
              </div>
            </div>

            <div className="md:col-span-2 xl:col-span-3">
              <TextField
                label="QR destination URL"
                value={draft.celestialPreset.qrUrl}
                onChange={(value) =>
                  setDraft((current) => ({
                    ...current,
                    celestialPreset: { ...current.celestialPreset, qrUrl: value },
                  }))
                }
              />
            </div>

            <TextField
              label="QR heading"
              value={draft.celestialPreset.qrCta}
              onChange={(value) =>
                setDraft((current) => ({
                  ...current,
                  celestialPreset: { ...current.celestialPreset, qrCta: value },
                }))
              }
            />

            <div className="md:col-span-1 xl:col-span-2">
              <TextField
                label="QR caption"
                value={draft.celestialPreset.qrCaption}
                onChange={(value) =>
                  setDraft((current) => ({
                    ...current,
                    celestialPreset: { ...current.celestialPreset, qrCaption: value },
                  }))
                }
              />
            </div>
          </div>
        </SectionCard>
      ) : null}

      {draft.themePreset === THEME_PRESETS.CELEBRATION_RAMADAN ? (
        <SectionCard
          title="Celebration & Ramadan design controls"
          description="Tune the festive appearance of the celebration preset while keeping shared prayer timing logic, API synchronization, and mosque schedule data intact."
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            <TextField
              label="Metallic accent color"
              type="color"
              value={draft.celebrationPreset.accentColor}
              onChange={(value) =>
                setDraft((current) => ({
                  ...current,
                  celebrationPreset: { ...current.celebrationPreset, accentColor: value },
                }))
              }
            />

            <TextField
              label="Active prayer glow color"
              type="color"
              value={draft.celebrationPreset.activeGlowColor}
              onChange={(value) =>
                setDraft((current) => ({
                  ...current,
                  celebrationPreset: { ...current.celebrationPreset, activeGlowColor: value },
                }))
              }
            />

            <TextField
              label="Current prayer ring color"
              type="color"
              value={draft.celebrationPreset.currentRingColor}
              onChange={(value) =>
                setDraft((current) => ({
                  ...current,
                  celebrationPreset: { ...current.celebrationPreset, currentRingColor: value },
                }))
              }
            />

            <SelectField
              label="Header typography"
              value={draft.celebrationPreset.headerTypography}
              onChange={(value) =>
                setDraft((current) => ({
                  ...current,
                  celebrationPreset: { ...current.celebrationPreset, headerTypography: value },
                }))
              }
            >
              <option value="serif">Elegant serif header styling</option>
              <option value="sans">Readable sans-serif styling</option>
            </SelectField>

            <RangeField
              label="Overall font scale"
              min={0.9}
              max={1.25}
              step={0.05}
              value={draft.celebrationPreset.fontScale}
              valueLabel={`${Math.round(Number(draft.celebrationPreset.fontScale || 1) * 100)}%`}
              onChange={(value) =>
                setDraft((current) => ({
                  ...current,
                  celebrationPreset: { ...current.celebrationPreset, fontScale: Number(value) },
                }))
              }
            />

            <RangeField
              label="Festive pattern opacity"
              min={0.04}
              max={0.14}
              step={0.01}
              value={draft.celebrationPreset.patternStrength}
              valueLabel={`${Math.round(Number(draft.celebrationPreset.patternStrength || 0.07) * 100)}%`}
              onChange={(value) =>
                setDraft((current) => ({
                  ...current,
                  celebrationPreset: { ...current.celebrationPreset, patternStrength: Number(value) },
                }))
              }
            />

            <div className="md:col-span-2 xl:col-span-3">
              <TextField
                label="Top Arabic calligraphy"
                value={draft.celebrationPreset.calligraphyText}
                onChange={(value) =>
                  setDraft((current) => ({
                    ...current,
                    celebrationPreset: { ...current.celebrationPreset, calligraphyText: value },
                  }))
                }
              />
            </div>

            <div className="md:col-span-2 xl:col-span-3">
              <TextField
                label="Seasonal greeting"
                value={draft.celebrationPreset.greetingText}
                onChange={(value) =>
                  setDraft((current) => ({
                    ...current,
                    celebrationPreset: { ...current.celebrationPreset, greetingText: value },
                  }))
                }
              />
            </div>
          </div>
        </SectionCard>
      ) : null}


      {draft.display.secondaryGridMode === "extra-times" ? (
        <SectionCard
          title="Extra-times calculation"
          description="Sunrise and last-third values come from the synchronized prayer API. Ishraq and Chasht are derived as configurable offsets after sunrise."
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <TextField
              label="Ishraq minutes after sunrise"
              type="number"
              value={draft.extraTimes.ishraqOffsetMinutes}
              onChange={(value) => updateExtraTimes("ishraqOffsetMinutes", clampNumber(value, 0, 120, 20))}
            />
            <TextField
              label="Chasht minutes after sunrise"
              type="number"
              value={draft.extraTimes.chashtOffsetMinutes}
              onChange={(value) => updateExtraTimes("chashtOffsetMinutes", clampNumber(value, 30, 240, 90))}
            />
          </div>
        </SectionCard>
      ) : null}
    </div>
  );
}

function ProfileSettings({ draft, setDraft, prayerState, onRefresh }) {
  const fileInputRef = useRef(null);
  const [logoError, setLogoError] = useState("");
  const [processingLogo, setProcessingLogo] = useState(false);

  const update = (key, value) => {
    setDraft((current) => ({ ...current, [key]: value }));
  };

  const handleLogoFile = async (file) => {
    setLogoError("");
    setProcessingLogo(true);
    try {
      const dataUrl = await prepareLogo(file);
      setDraft((current) => ({
        ...current,
        logoDataUrl: dataUrl,
        logoProcessedVersion: 8,
      }));
    } catch (error) {
      setLogoError(
        error instanceof Error ? error.message : "Unable to process the logo.",
      );
    } finally {
      setProcessingLogo(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  return (
    <div className="space-y-5">
      <SectionCard
        title="Mosque profile"
        description="Upload a logo and update the details displayed in the blue header. Edge-connected white backgrounds are removed automatically, transparent margins are trimmed, and the logo is saved locally in this browser."
      >
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[13rem_1fr]">
          <div className="rounded-2xl border border-dashed border-white/20 bg-black/20 p-4 text-center">
            <div className="mx-auto flex h-36 w-36 items-center justify-center overflow-visible rounded-2xl bg-transparent p-0">
              {draft.logoDataUrl ? (
                <img
                  src={draft.logoDataUrl}
                  alt="Uploaded mosque logo preview"
                  className="h-full w-full scale-[1.05] object-contain drop-shadow-[0_10px_18px_rgba(0,0,0,0.42)]"
                />
              ) : (
                <DefaultMosqueIcon />
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              className="hidden"
              onChange={(event) => handleLogoFile(event.target.files?.[0])}
            />
            <button
              type="button"
              disabled={processingLogo}
              onClick={() => fileInputRef.current?.click()}
              className="mt-4 w-full rounded-lg bg-sky-500 px-3 py-2.5 text-sm font-black text-white transition hover:bg-sky-400 disabled:cursor-wait disabled:opacity-60"
            >
              {processingLogo ? "Processing…" : "Upload logo"}
            </button>
            {draft.logoDataUrl ? (
              <button
                type="button"
                onClick={() =>
                  setDraft((current) => ({
                    ...current,
                    logoDataUrl: "",
                    logoProcessedVersion: 0,
                  }))
                }
                className="mt-2 w-full rounded-lg border border-white/15 px-3 py-2 text-xs font-bold text-white/65 transition hover:bg-white/10 hover:text-white"
              >
                Use default icon
              </button>
            ) : null}
            {logoError ? (
              <p className="mt-3 text-xs font-semibold text-rose-300">
                {logoError}
              </p>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="md:col-span-2">
              <TextField
                label="Mosque name"
                value={draft.mosqueName}
                onChange={(value) => update("mosqueName", value)}
              />
            </div>
            <div className="md:col-span-2">
              <TextField
                label="Mosque address"
                value={draft.mosqueAddress}
                onChange={(value) => update("mosqueAddress", value)}
              />
            </div>
            <TextField
              label="Phone number"
              value={draft.mosquePhone}
              onChange={(value) => update("mosquePhone", value)}
              placeholder="(336) 555-0123"
            />
            <TextField
              label="Website URL"
              value={draft.websiteUrl}
              onChange={(value) => update("websiteUrl", value)}
              placeholder="www.masjidsinage.com"
            />
            <TextField
              label="ZIP / postal code"
              value={draft.postalCode}
              onChange={(value) => update("postalCode", value)}
              placeholder="27407"
            />
            <TextField
              label="Country"
              value={draft.country}
              onChange={(value) => update("country", value)}
              placeholder="United States"
            />
            <SelectField
              label="Asr calculation"
              value={String(draft.asrSchool)}
              onChange={(value) => update("asrSchool", Number(value))}
            >
              <option value="0">Standard (Shafi, Maliki, Hanbali)</option>
              <option value="1">Hanafi</option>
            </SelectField>
          </div>
        </div>
      </SectionCard>

      <SectionCard
        title="Prayer-time location"
        description="Prayer times are calculated from the ZIP or postal code using the ISNA North America method. Save the profile, then refresh to fetch the latest timetable."
        action={
          <span className="rounded-full border border-sky-300/25 bg-sky-300/10 px-3 py-1 text-xs font-black uppercase tracking-wider text-sky-200">
            ISNA • Method 2
          </span>
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-black/20 p-4">
          <div>
            <p className="text-sm font-black text-white">
              ZIP {draft.postalCode || "not set"} • {draft.country}
            </p>
            <p className="mt-1 text-xs text-white/50">
              {prayerState.error
                ? prayerState.error
                : prayerState.loading
                  ? "Prayer times are being updated."
                  : prayerState.source === "live"
                    ? "Live prayer times loaded successfully."
                    : "Cached or fallback prayer times are currently displayed."}
            </p>
          </div>
          <button
            type="button"
            onClick={onRefresh}
            className="rounded-lg border border-sky-300/25 bg-sky-300/10 px-4 py-2.5 text-sm font-bold text-sky-100 transition hover:bg-sky-300/20"
          >
            Refresh prayer times
          </button>
        </div>
      </SectionCard>
    </div>
  );
}

function PrayerRulesSettings({ draft, setDraft, onQuickSave }) {
  const updateRule = (prayer, nextRule) => {
    setDraft((current) => ({
      ...current,
      prayerRules: {
        ...current.prayerRules,
        [prayer]: nextRule,
      },
    }));
  };

  const updateJumuah = (shift, key, value) => {
    setDraft((current) => ({
      ...current,
      jumuah: {
        ...current.jumuah,
        [shift]: {
          ...current.jumuah[shift],
          [key]: value,
        },
      },
    }));
  };

  return (
    <div className="space-y-5">
      <SectionCard
        title="Daily Iqamah rules"
        description="Choose a fixed clock time or calculate Iqamah as an offset after the live Adhan time."
      >
        <div className="space-y-2.5">
          {DAILY_PRAYER_ORDER.map((prayer) => (
            <IqamahRuleRow
              key={prayer}
              prayer={prayer}
              rule={draft.prayerRules[prayer]}
              onChange={(nextRule) => updateRule(prayer, nextRule)}
            />
          ))}
        </div>
      </SectionCard>

      <SectionCard
        title="Friday Jumu'ah rules"
        description="Set fixed Khutbah and Iqamah times for up to two Friday shifts. These times are shown permanently in the Jumu'ah prayer slot."
        action={
          <Toggle
            label="Enable second shift"
            checked={draft.jumuah.shift2.enabled}
            onChange={(checked) => updateJumuah("shift2", "enabled", checked)}
          />
        }
      >
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div>
            <p className="mb-3 font-serif text-sm font-black text-white">
              Jumu'ah 1
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <TextField
                label="Khutbah"
                type="time"
                value={draft.jumuah.shift1.khutbah}
                onChange={(value) => updateJumuah("shift1", "khutbah", value)}
              />
              <TextField
                label="Iqamah"
                type="time"
                value={draft.jumuah.shift1.iqamah}
                onChange={(value) => updateJumuah("shift1", "iqamah", value)}
              />
              <div className="sm:col-span-2">
                <TextField
                  label="Khateeb name"
                  value={draft.jumuah.shift1.khatib}
                  onChange={(value) => updateJumuah("shift1", "khatib", value)}
                  placeholder="Imam / guest speaker"
                />
              </div>
            </div>
          </div>

          <div className={draft.jumuah.shift2.enabled ? "" : "opacity-40"}>
            <p className="mb-3 font-serif text-sm font-black text-white">
              Jumu'ah 2
            </p>
            <fieldset
              disabled={!draft.jumuah.shift2.enabled}
              className="grid grid-cols-1 gap-3 sm:grid-cols-2"
            >
              <TextField
                label="Khutbah"
                type="time"
                value={draft.jumuah.shift2.khutbah}
                onChange={(value) => updateJumuah("shift2", "khutbah", value)}
              />
              <TextField
                label="Iqamah"
                type="time"
                value={draft.jumuah.shift2.iqamah}
                onChange={(value) => updateJumuah("shift2", "iqamah", value)}
              />
              <div className="sm:col-span-2">
                <TextField
                  label="Khateeb name"
                  value={draft.jumuah.shift2.khatib}
                  onChange={(value) => updateJumuah("shift2", "khatib", value)}
                  placeholder="Imam / guest speaker"
                />
              </div>
            </fieldset>
          </div>
        </div>

        <button
          type="button"
          onClick={onQuickSave}
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-black text-slate-950 shadow-[0_10px_30px_rgba(16,185,129,0.22)] transition hover:bg-emerald-400"
        >
          <svg
            viewBox="0 0 24 24"
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path d="M5 4h11l3 3v13H5Z" />
            <path d="M8 4v6h8V4M8 20v-6h8v6" />
          </svg>
          Save Iqamah & Jumu'ah Rules
        </button>
      </SectionCard>
    </div>
  );
}

function SlideEditor({ slide, onChange }) {
  const update = (key, value) => onChange({ ...slide, [key]: value });
  const title =
    slide.type === "donation"
      ? "Donation slide"
      : slide.type === "hadith"
        ? "Hadith / quote slide"
        : "Announcement slide";

  return (
    <div className="rounded-2xl border border-white/10 bg-black/20 p-5">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div>
          <p className="font-black text-white">{title}</p>
          <p className="mt-1 text-xs text-white/45">{slide.id}</p>
        </div>
        <Toggle
          label={slide.enabled ? "Visible" : "Hidden"}
          checked={slide.enabled}
          onChange={(checked) => update("enabled", checked)}
        />
      </div>

      <div className={slide.enabled ? "" : "pointer-events-none opacity-40"}>
        {slide.type === "announcement" ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <TextField
              label="Small heading"
              value={slide.eyebrow}
              onChange={(value) => update("eyebrow", value)}
            />
            <TextField
              label="Footer line"
              value={slide.footer}
              onChange={(value) => update("footer", value)}
            />
            <div className="md:col-span-2">
              <TextField
                label="Main title"
                value={slide.title}
                onChange={(value) => update("title", value)}
              />
            </div>
            <div className="md:col-span-2">
              <TextField
                label="Announcement text"
                value={slide.description}
                onChange={(value) => update("description", value)}
                multiline
              />
            </div>
          </div>
        ) : null}

        {slide.type === "donation" ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <TextField
              label="Small heading"
              value={slide.eyebrow}
              onChange={(value) => update("eyebrow", value)}
            />
            <TextField
              label="Main title"
              value={slide.title}
              onChange={(value) => update("title", value)}
            />
            <div className="md:col-span-2">
              <TextField
                label="Donation message"
                value={slide.description}
                onChange={(value) => update("description", value)}
                multiline
              />
            </div>
            <TextField
              label="Bank name"
              value={slide.bankName}
              onChange={(value) => update("bankName", value)}
            />
            <TextField
              label="Account name"
              value={slide.accountName}
              onChange={(value) => update("accountName", value)}
            />
            <TextField
              label="Account number"
              value={slide.accountNumber}
              onChange={(value) => update("accountNumber", value)}
            />
            <TextField
              label="Currency symbol"
              value={slide.currency}
              onChange={(value) => update("currency", value)}
            />
            <TextField
              label="Amount raised"
              type="number"
              value={slide.raised}
              onChange={(value) => update("raised", value)}
            />
            <TextField
              label="Target amount"
              type="number"
              value={slide.target}
              onChange={(value) => update("target", value)}
            />
          </div>
        ) : null}

        {slide.type === "hadith" ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <TextField
              label="Small heading"
              value={slide.eyebrow}
              onChange={(value) => update("eyebrow", value)}
            />
            <TextField
              label="Source"
              value={slide.source}
              onChange={(value) => update("source", value)}
            />
            <div className="md:col-span-2">
              <TextField
                label="Quote / Hadith text"
                value={slide.quote}
                onChange={(value) => update("quote", value)}
                multiline
              />
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function DynamicSliderImageManager({ images, onChange }) {
  const fileInputRef = useRef(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");
  const [draggedId, setDraggedId] = useState("");

  const handleFiles = async (fileList) => {
    const files = Array.from(fileList || []);
    if (!files.length) return;

    if (images.length + files.length > 8) {
      setError("The gallery supports up to 8 images so browser storage stays reliable.");
      return;
    }

    setError("");
    setProcessing(true);
    try {
      const prepared = [];
      for (const file of files) {
        const src = await prepareSliderImage(file);
        const baseName = file.name.replace(/\.[^.]+$/, "") || `Mosque slide ${images.length + prepared.length + 1}`;
        prepared.push({
          id: globalThis.crypto?.randomUUID?.() || `slide-${Date.now()}-${prepared.length}`,
          name: baseName,
          title: baseName,
          description: "",
          src,
        });
      }
      onChange([...images, ...prepared]);
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Unable to process the selected images.");
    } finally {
      setProcessing(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const removeImage = (id) => onChange(images.filter((image) => image.id !== id));

  const moveImage = (sourceId, targetId) => {
    if (!sourceId || sourceId === targetId) return;
    const sourceIndex = images.findIndex((image) => image.id === sourceId);
    const targetIndex = images.findIndex((image) => image.id === targetId);
    if (sourceIndex < 0 || targetIndex < 0) return;
    const reordered = [...images];
    const [moved] = reordered.splice(sourceIndex, 1);
    reordered.splice(targetIndex, 0, moved);
    onChange(reordered);
  };

  return (
    <div className="space-y-4">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        multiple
        className="hidden"
        onChange={(event) => handleFiles(event.target.files)}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-sky-300/25 bg-sky-300/[0.055] p-4">
        <div>
          <p className="text-sm font-black text-white">Right-panel carousel images</p>
          <p className="mt-1 text-xs leading-relaxed text-white/50">
            Images are cropped to 16:9 and optimized locally. Drag cards to reorder them, then add the heading and message shown on each slide.
          </p>
        </div>
        <button
          type="button"
          disabled={processing || images.length >= 8}
          onClick={() => fileInputRef.current?.click()}
          className="rounded-xl bg-sky-400 px-4 py-2.5 text-sm font-black text-slate-950 transition hover:bg-sky-300 disabled:cursor-not-allowed disabled:opacity-45"
        >
          {processing ? "Processing…" : "Upload images"}
        </button>
      </div>

      {error ? (
        <p className="rounded-lg border border-rose-300/20 bg-rose-400/10 px-3 py-2 text-sm text-rose-100">{error}</p>
      ) : null}

      {images.length ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {images.map((image, index) => (
            <article
              key={image.id}
              draggable
              onDragStart={() => setDraggedId(image.id)}
              onDragEnd={() => setDraggedId("")}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                moveImage(draggedId, image.id);
                setDraggedId("");
              }}
              className={`overflow-hidden rounded-xl border bg-black/20 transition ${
                draggedId === image.id ? "border-sky-300 opacity-50" : "border-white/10 hover:border-sky-300/40"
              }`}
            >
              <div className="relative aspect-video overflow-hidden bg-slate-900">
                <img src={image.src} alt={image.name} className="h-full w-full object-cover" />
                <span className="absolute left-2 top-2 rounded-full bg-black/70 px-2 py-1 text-[10px] font-black uppercase tracking-wider text-white">
                  {index + 1}
                </span>
                <button
                  type="button"
                  onClick={() => removeImage(image.id)}
                  className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full border border-white/20 bg-black/70 text-white transition hover:bg-rose-500"
                  aria-label={`Remove ${image.name}`}
                >
                  ×
                </button>
              </div>
              <div className="space-y-3 px-3 py-3">
                <div className="flex items-center gap-2">
                  <span className="text-white/35" aria-hidden="true">⋮⋮</span>
                  <input
                    value={image.name}
                    onChange={(event) =>
                      onChange(images.map((item) => item.id === image.id ? { ...item, name: event.target.value } : item))
                    }
                    className="min-w-0 flex-1 bg-transparent text-sm font-bold text-white outline-none placeholder:text-white/30"
                    aria-label="Internal image name"
                    placeholder="Internal image name"
                  />
                </div>

                <label className="block">
                  <span className="mb-1 block text-[10px] font-black uppercase tracking-[0.16em] text-white/45">
                    Slide heading
                  </span>
                  <input
                    value={image.title || ""}
                    onChange={(event) =>
                      onChange(images.map((item) => item.id === image.id ? { ...item, title: event.target.value } : item))
                    }
                    className="w-full rounded-lg border border-white/10 bg-white/[0.055] px-3 py-2 text-sm font-bold text-white outline-none transition placeholder:text-white/25 focus:border-sky-300/55"
                    placeholder="Welcome to our masjid"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-[10px] font-black uppercase tracking-[0.16em] text-white/45">
                    Slide message
                  </span>
                  <textarea
                    rows={3}
                    value={image.description || ""}
                    onChange={(event) =>
                      onChange(images.map((item) => item.id === image.id ? { ...item, description: event.target.value } : item))
                    }
                    className="w-full resize-none rounded-lg border border-white/10 bg-white/[0.055] px-3 py-2 text-sm leading-relaxed text-white outline-none transition placeholder:text-white/25 focus:border-sky-300/55"
                    placeholder="Add a short message that will appear over this image."
                  />
                </label>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-white/10 bg-white/[0.035] px-4 py-5 text-center text-sm text-white/50">
          No custom images yet. The built-in mosque sunrise image will be used until images are uploaded.
        </div>
      )}
    </div>
  );
}

function SliderSettings({ draft, setDraft }) {
  const updateSlider = (key, value) => {
    setDraft((current) => ({
      ...current,
      slider: { ...current.slider, [key]: value },
    }));
  };

  const updateDynamicSlider = (key, value) => {
    setDraft((current) => ({
      ...current,
      dynamicSlider: { ...current.dynamicSlider, [key]: value },
    }));
  };

  const updateSlide = (index, nextSlide) => {
    setDraft((current) => {
      const slides = [...current.slider.slides];
      slides[index] = nextSlide;
      return {
        ...current,
        slider: { ...current.slider, slides },
      };
    });
  };

  return (
    <div className="space-y-5">
      <SectionCard
        title="Dynamic Slider Panel media gallery"
        description="Upload and reorder the mosque photography used by the Dynamic Slider Panel Preset. Each image can have its own editable heading and message, stored locally with the signage settings."
        action={
          <span className="rounded-full border border-sky-300/25 bg-sky-300/10 px-3 py-1 text-xs font-black uppercase tracking-wider text-sky-200">
            Up to 8 images
          </span>
        }
      >
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <TextField
              label="Seconds per image"
              type="number"
              value={draft.dynamicSlider.intervalSeconds}
              onChange={(value) =>
                updateDynamicSlider("intervalSeconds", clampNumber(value, 3, 120, 10))
              }
            />
            <RangeField
              label="Crossfade duration"
              min={0.4}
              max={3}
              step={0.1}
              value={draft.dynamicSlider.transitionSeconds}
              valueLabel={`${Number(draft.dynamicSlider.transitionSeconds).toFixed(1)} seconds`}
              onChange={(value) => updateDynamicSlider("transitionSeconds", Number(value))}
            />
          </div>
          <DynamicSliderImageManager
            images={draft.dynamicSlider.images}
            onChange={(images) => updateDynamicSlider("images", images)}
          />
        </div>
      </SectionCard>

      <SectionCard
        title="Announcement slider behavior"
        description="Control how quickly the announcement carousel used by the original preset changes."
      >
        <div className="max-w-sm">
          <TextField
            label="Seconds per slide"
            type="number"
            value={draft.slider.intervalSeconds}
            onChange={(value) =>
              updateSlider(
                "intervalSeconds",
                clampNumber(value, 3, 60, 6),
              )
            }
          />
        </div>
      </SectionCard>

      <SectionCard
        title="Slider content"
        description="Edit each slide and hide any slide you do not want displayed. At least one slide will always remain visible."
      >
        <div className="space-y-4">
          {draft.slider.slides.map((slide, index) => (
            <SlideEditor
              key={slide.id}
              slide={slide}
              onChange={(nextSlide) => updateSlide(index, nextSlide)}
            />
          ))}
        </div>
      </SectionCard>

      <SectionCard
        title="Bottom ticker"
        description="Customize the continuously scrolling message at the bottom of the screen. Use bullet characters to separate announcements."
      >
        <div className="space-y-5">
          <RangeField
            label="Scroll speed"
            min={10}
            max={60}
            step={1}
            value={draft.slider.marqueeSpeed}
            valueLabel={`${draft.slider.marqueeSpeed}%`}
            onChange={(value) => updateSlider("marqueeSpeed", value)}
          />
          <TextField
            label="Ticker message"
            value={draft.slider.marqueeText}
            onChange={(value) => updateSlider("marqueeText", value)}
            multiline
          />
        </div>
      </SectionCard>
    </div>
  );
}

function sanitizeSettings(draft) {
  const next = normalizeSettings(draft);
  next.themePreset = isRegisteredTheme(next.themePreset)
    ? next.themePreset
    : THEME_PRESETS.CLASSIC;
  next.timeFormat = next.timeFormat === "24h" ? "24h" : "12h";
  next.hijriOffsetDays = clampNumber(next.hijriOffsetDays, -3, 3, 0);
  next.websiteUrl = next.websiteUrl.trim() || DEFAULT_SETTINGS.websiteUrl;
  next.display.secondaryGridMode =
    next.display.secondaryGridMode === "extra-times"
      ? "extra-times"
      : "dual-jumuah";
  next.display.dynamicSliderSidebarSide =
    next.display.dynamicSliderSidebarSide === "right" ? "right" : "left";
  next.extraTimes.ishraqOffsetMinutes = clampNumber(
    next.extraTimes.ishraqOffsetMinutes,
    0,
    120,
    20,
  );
  next.extraTimes.chashtOffsetMinutes = clampNumber(
    next.extraTimes.chashtOffsetMinutes,
    30,
    240,
    90,
  );
  next.mosqueName = next.mosqueName.trim() || DEFAULT_SETTINGS.mosqueName;
  next.mosqueAddress =
    next.mosqueAddress.trim() || DEFAULT_SETTINGS.mosqueAddress;
  next.mosquePhone = next.mosquePhone.trim();
  next.postalCode = next.postalCode.trim() || DEFAULT_SETTINGS.postalCode;
  next.country = next.country.trim() || DEFAULT_SETTINGS.country;
  next.calculationMethod = 2;
  next.asrSchool = Number(next.asrSchool) === 1 ? 1 : 0;
  next.slider.intervalSeconds = clampNumber(
    next.slider.intervalSeconds,
    3,
    60,
    6,
  );
  next.slider.marqueeSpeed = clampNumber(
    next.slider.marqueeSpeed,
    10,
    60,
    35,
  );
  next.slider.marqueeText =
    next.slider.marqueeText.trim() || DEFAULT_MARQUEE;

  for (const prayer of DAILY_PRAYER_ORDER) {
    const rule = next.prayerRules[prayer];
    rule.mode = rule.mode === "fixed" ? "fixed" : "offset";
    rule.fixedTime = parseApiTime(
      rule.fixedTime,
      DEFAULT_SETTINGS.prayerRules[prayer].fixedTime,
    );
    rule.offsetMinutes = clampNumber(rule.offsetMinutes, -30, 120, 0);
  }

  next.jumuah.shift1.khutbah = parseApiTime(
    next.jumuah.shift1.khutbah,
    DEFAULT_SETTINGS.jumuah.shift1.khutbah,
  );
  next.jumuah.shift1.iqamah = parseApiTime(
    next.jumuah.shift1.iqamah,
    DEFAULT_SETTINGS.jumuah.shift1.iqamah,
  );
  next.jumuah.shift2.khutbah = parseApiTime(
    next.jumuah.shift2.khutbah,
    DEFAULT_SETTINGS.jumuah.shift2.khutbah,
  );
  next.jumuah.shift2.iqamah = parseApiTime(
    next.jumuah.shift2.iqamah,
    DEFAULT_SETTINGS.jumuah.shift2.iqamah,
  );
  next.jumuah.shift2.enabled = Boolean(next.jumuah.shift2.enabled);
  next.jumuah.shift1.khatib = String(next.jumuah.shift1.khatib || "").trim();
  next.jumuah.shift2.khatib = String(next.jumuah.shift2.khatib || "").trim();

  next.dynamicSlider.intervalSeconds = clampNumber(
    next.dynamicSlider.intervalSeconds,
    3,
    120,
    10,
  );
  next.dynamicSlider.transitionSeconds = Math.min(
    3,
    Math.max(0.4, Number(next.dynamicSlider.transitionSeconds) || 1.2),
  );
  next.dynamicSlider.images = Array.isArray(next.dynamicSlider.images)
    ? next.dynamicSlider.images
        .filter((image) => image && typeof image.src === "string" && image.src.startsWith("data:image/"))
        .slice(0, 8)
        .map((image, index) => ({
          id: String(image.id || `slide-${index + 1}`),
          name: String(image.name || `Mosque slide ${index + 1}`).trim(),
          title: String(image.title || image.name || `Mosque slide ${index + 1}`).trim(),
          description: String(image.description || "").trim(),
          src: image.src,
        }))
    : [];

  next.celestialPreset.backgroundType = ["mint", "warm", "dark"].includes(next.celestialPreset.backgroundType)
    ? next.celestialPreset.backgroundType
    : DEFAULT_SETTINGS.celestialPreset.backgroundType;
  next.celestialPreset.accentColor = String(next.celestialPreset.accentColor || DEFAULT_SETTINGS.celestialPreset.accentColor).trim() || DEFAULT_SETTINGS.celestialPreset.accentColor;
  next.celestialPreset.headerTypography = "sans";
  next.celestialPreset.fontScale = Math.min(1.2, Math.max(0.88, Number(next.celestialPreset.fontScale) || 1));
  next.celestialPreset.heroClockStyle = next.celestialPreset.heroClockStyle === "digital" ? "digital" : "analog";
  next.celestialPreset.showQr = next.celestialPreset.showQr !== false;
  next.celestialPreset.qrUrl = String(next.celestialPreset.qrUrl || next.websiteUrl || DEFAULT_SETTINGS.celestialPreset.qrUrl).trim() || DEFAULT_SETTINGS.celestialPreset.qrUrl;
  next.celestialPreset.qrCta = String(next.celestialPreset.qrCta || DEFAULT_SETTINGS.celestialPreset.qrCta).trim() || DEFAULT_SETTINGS.celestialPreset.qrCta;
  next.celestialPreset.qrCaption = String(next.celestialPreset.qrCaption || DEFAULT_SETTINGS.celestialPreset.qrCaption).trim() || DEFAULT_SETTINGS.celestialPreset.qrCaption;
  next.celestialPreset.calligraphyText = "";
  next.celestialPreset.greetingText = "";

  next.celebrationPreset.accentColor = String(next.celebrationPreset.accentColor || DEFAULT_SETTINGS.celebrationPreset.accentColor).trim() || DEFAULT_SETTINGS.celebrationPreset.accentColor;
  next.celebrationPreset.activeGlowColor = String(next.celebrationPreset.activeGlowColor || DEFAULT_SETTINGS.celebrationPreset.activeGlowColor).trim() || DEFAULT_SETTINGS.celebrationPreset.activeGlowColor;
  next.celebrationPreset.currentRingColor = String(next.celebrationPreset.currentRingColor || DEFAULT_SETTINGS.celebrationPreset.currentRingColor).trim() || DEFAULT_SETTINGS.celebrationPreset.currentRingColor;
  next.celebrationPreset.headerTypography = next.celebrationPreset.headerTypography === "sans" ? "sans" : "serif";
  next.celebrationPreset.fontScale = Math.min(1.25, Math.max(0.9, Number(next.celebrationPreset.fontScale) || 1));
  next.celebrationPreset.patternStrength = Math.min(0.14, Math.max(0.04, Number(next.celebrationPreset.patternStrength) || DEFAULT_SETTINGS.celebrationPreset.patternStrength));
  next.celebrationPreset.calligraphyText = String(next.celebrationPreset.calligraphyText || DEFAULT_SETTINGS.celebrationPreset.calligraphyText).trim() || DEFAULT_SETTINGS.celebrationPreset.calligraphyText;
  next.celebrationPreset.greetingText = String(next.celebrationPreset.greetingText || DEFAULT_SETTINGS.celebrationPreset.greetingText).trim() || DEFAULT_SETTINGS.celebrationPreset.greetingText;

  if (!next.slider.slides.some((slide) => slide.enabled)) {
    next.slider.slides[0].enabled = true;
  }

  return next;
}

function SettingsModal({
  open,
  settings,
  prayerState,
  onClose,
  onSave,
  onRefresh,
  onTestPreAdhan,
  onTestPreIqamah,
}) {
  const [draft, setDraft] = useState(() => clone(settings));
  const [activeTab, setActiveTab] = useState("display");
  const [savedMessage, setSavedMessage] = useState("");

  useEffect(() => {
    if (open) {
      setDraft(clone(settings));
      setSavedMessage("");
    }
  }, [open]);

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, open]);

  if (!open) {
    return null;
  }

  const commit = (closeAfterSave) => {
    const sanitized = sanitizeSettings(draft);
    setDraft(clone(sanitized));
    onSave(sanitized, { close: closeAfterSave });

    if (!closeAfterSave) {
      setSavedMessage("Saved successfully");
      window.setTimeout(() => setSavedMessage(""), 2200);
    }
  };

  return (
    <div
      className="absolute inset-0 z-[100] flex items-center justify-center bg-slate-950/85 p-5 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="settings-panel-enter flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#07131f]/98 shadow-[0_30px_100px_rgba(0,0,0,0.78)]">
        <div className="flex shrink-0 items-center justify-between border-b border-white/10 bg-[#0d1e2c]/95 px-7 py-5 backdrop-blur-xl">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.28em] text-emerald-400">
              Prayer Signage Control Center
            </p>
            <h2 id="settings-title" className="mt-1 text-2xl font-black text-white">
              Settings
            </h2>
          </div>
          <div className="flex items-center gap-3">
            {savedMessage ? (
              <span className="rounded-full bg-emerald-400/15 px-3 py-1.5 text-xs font-black text-emerald-300">
                {savedMessage}
              </span>
            ) : null}
            <button
              type="button"
              onClick={onClose}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/10 text-2xl text-white/80 transition hover:bg-white/20 hover:text-white"
              aria-label="Close settings"
            >
              ×
            </button>
          </div>
        </div>

        <div className="shrink-0 border-b border-white/10 bg-[#091823] px-5 pt-3">
          <div className="flex flex-wrap gap-2">
            {SETTINGS_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-t-xl border-x border-t px-5 py-3 text-sm font-black transition ${
                  activeTab === tab.id
                    ? "border-white/15 bg-white/[0.08] text-emerald-300"
                    : "border-transparent text-white/55 hover:bg-white/5 hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-6">
          {activeTab === "display" ? (
            <DisplaySettings draft={draft} setDraft={setDraft} onTestPreAdhan={onTestPreAdhan} onTestPreIqamah={onTestPreIqamah} />
          ) : null}
          {activeTab === "profile" ? (
            <ProfileSettings
              draft={draft}
              setDraft={setDraft}
              prayerState={prayerState}
              onRefresh={onRefresh}
            />
          ) : null}
          {activeTab === "prayer" ? (
            <PrayerRulesSettings
              draft={draft}
              setDraft={setDraft}
              onQuickSave={() => commit(false)}
            />
          ) : null}
          {activeTab === "slider" ? (
            <SliderSettings draft={draft} setDraft={setDraft} />
          ) : null}
        </div>

        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-[#0d1e2c]/95 px-7 py-4 backdrop-blur-xl">
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setDraft(clone(DEFAULT_SETTINGS))}
              className="rounded-lg border border-white/15 bg-white/10 px-4 py-2.5 text-sm font-bold text-white/80 transition hover:bg-white/20 hover:text-white"
            >
              Reset defaults
            </button>
            <button
              type="button"
              onClick={onRefresh}
              className="rounded-lg border border-sky-300/25 bg-sky-300/10 px-4 py-2.5 text-sm font-bold text-sky-100 transition hover:bg-sky-300/20"
            >
              Refresh now
            </button>
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-5 py-2.5 text-sm font-bold text-white/65 transition hover:bg-white/10 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => commit(true)}
              className="rounded-lg bg-emerald-500 px-6 py-2.5 text-sm font-black text-slate-950 shadow-[0_8px_24px_rgba(16,185,129,0.25)] transition hover:bg-emerald-400"
            >
              Save all changes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function FooterMarquee({ text, speed = 35 }) {
  const safeText = `${text.trim()}  •  `;
  const durationSeconds = Math.max(10, 70 - Number(speed || 35));

  return (
    <footer className="absolute bottom-0 left-0 z-30 h-10 w-full bg-black">
      <div
        className="absolute inset-y-0 right-0 overflow-hidden border-t border-white/10"
        style={{ left: "clamp(13.75rem,16vw,17rem)" }}
      >
        <div
          className="marquee-track flex h-full w-max items-center whitespace-nowrap text-[clamp(0.8rem,1.25vw,1.45rem)] font-medium text-white"
          style={{ animationDuration: `${durationSeconds}s` }}
        >
          <span className="pr-12">{safeText}</span>
          <span className="pr-12" aria-hidden="true">
            {safeText}
          </span>
        </div>
      </div>
    </footer>
  );
}

function ClassicSignageView({
  now,
  settings,
  prayers,
  nextPrayer,
  prayerState,
  onOpenSettings,
}) {
  return (
    <>
      <div
        className="absolute inset-0 z-0 bg-cover bg-center brightness-[0.65]"
        style={{ backgroundImage: `url(${mosqueBackground})` }}
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 z-[1] bg-gradient-to-b from-black/10 via-transparent to-black/35"
        aria-hidden="true"
      />

      <Header now={now} nextPrayer={nextPrayer} settings={settings} />
      <PrayerSourceBadge prayerState={prayerState} settings={settings} />
      <AnnouncementCarousel
        slider={settings.slider}
        jumuah={settings.jumuah}
        timeFormat={settings.timeFormat}
      />
      <PrayerTimesBar
        prayers={prayers}
        activePrayerId={nextPrayer.prayer.id}
        timeFormat={settings.timeFormat}
      />
      <AnalogClock now={now} />
      <SettingsButton onClick={onOpenSettings} />
      <FooterMarquee
        text={settings.slider.marqueeText}
        speed={settings.slider.marqueeSpeed}
      />
    </>
  );
}

export default function PrayerSignage() {
  const isTvMode = TV_DISPLAY_MODE;
  const [settings, setSettings] = useState(loadStoredSettings);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [refreshToken, setRefreshToken] = useState(0);
  const [preAdhanTestTarget, setPreAdhanTestTarget] = useState(() =>
    PRE_ADHAN_TEST_MODE ? Date.now() + 60_000 : null,
  );
  const [preIqamahTestTarget, setPreIqamahTestTarget] = useState(() =>
    PRE_IQAMAH_TEST_MODE ? Date.now() + 60_000 : null,
  );
  const realNow = useLiveTime();
  const prayerState = usePrayerTimes(settings, realNow, refreshToken);
  const zonedNow = useMemo(
    () => getZonedDate(realNow, prayerState.timeZone),
    [prayerState.timeZone, realNow],
  );
  const todayPrayers = useMemo(
    () => buildPrayerRows(prayerState.today, settings),
    [prayerState.today, settings],
  );
  const tomorrowPrayers = useMemo(
    () => buildPrayerRows(prayerState.tomorrow, settings),
    [prayerState.tomorrow, settings],
  );
  const nextPrayer = useNextPrayer(
    zonedNow,
    todayPrayers,
    tomorrowPrayers,
    settings,
  );
  const preAdhanCountdown = useMemo(
    () =>
      getPreAdhanCountdown(
        zonedNow,
        todayPrayers,
        settings,
        preAdhanTestTarget,
        PRE_ADHAN_TEST_PRAYER,
      ),
    [zonedNow, todayPrayers, settings, preAdhanTestTarget],
  );
  const preIqamahCountdown = useMemo(
    () =>
      getPreIqamahCountdown(
        zonedNow,
        todayPrayers,
        settings,
        preIqamahTestTarget,
        PRE_IQAMAH_TEST_PRAYER,
      ),
    [zonedNow, todayPrayers, settings, preIqamahTestTarget],
  );

  const closeSettings = useCallback(() => setSettingsOpen(false), []);

  const startPreAdhanTest = useCallback(() => {
    setPreIqamahTestTarget(null);
    setPreAdhanTestTarget(Date.now() + 60_000);
    setSettingsOpen(false);
  }, []);
  const startPreIqamahTest = useCallback(() => {
    setPreAdhanTestTarget(null);
    setPreIqamahTestTarget(Date.now() + 60_000);
    setSettingsOpen(false);
  }, []);

  const saveSettings = useCallback((nextSettings, options = {}) => {
    setSettings(nextSettings);
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(nextSettings));
    setRefreshToken((value) => value + 1);
    if (options.close !== false) {
      setSettingsOpen(false);
    }
  }, []);

  useEffect(() => {
    if (!preAdhanTestTarget) {
      return undefined;
    }

    const timeoutId = window.setTimeout(() => {
      setPreAdhanTestTarget(null);
    }, Math.max(0, preAdhanTestTarget - Date.now()) + 750);

    return () => window.clearTimeout(timeoutId);
  }, [preAdhanTestTarget]);
  useEffect(() => {
    if (!preIqamahTestTarget) {
      return undefined;
    }

    const timeoutId = window.setTimeout(() => {
      setPreIqamahTestTarget(null);
    }, Math.max(0, preIqamahTestTarget - Date.now()) + 750);

    return () => window.clearTimeout(timeoutId);
  }, [preIqamahTestTarget]);

  useEffect(() => {
    const handleTestShortcut = (event) => {
      if (!event.ctrlKey || !event.shiftKey) {
        return;
      }

      if (event.key.toLowerCase() === "a") {
        event.preventDefault();
        startPreAdhanTest();
      }

      if (event.key.toLowerCase() === "i") {
        event.preventDefault();
        startPreIqamahTest();
      }
    };

    window.addEventListener("keydown", handleTestShortcut);
    return () => window.removeEventListener("keydown", handleTestShortcut);
  }, [startPreAdhanTest, startPreIqamahTest]);

  useEffect(() => {
    let cancelled = false;

    if (
      !settings.logoDataUrl ||
      Number(settings.logoProcessedVersion) >= 8
    ) {
      return undefined;
    }

    const upgradeStoredLogo = async () => {
      try {
        const response = await fetch(settings.logoDataUrl);
        const blob = await response.blob();
        const logoFile = new File([blob], "mosque-logo", {
          type: blob.type || "image/png",
        });
        const processedLogo = await prepareLogo(logoFile);

        if (cancelled) {
          return;
        }

        setSettings((current) => {
          if (current.logoDataUrl !== settings.logoDataUrl) {
            return current;
          }

          const upgraded = {
            ...current,
            logoDataUrl: processedLogo,
            logoProcessedVersion: 8,
          };
          localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(upgraded));
          return upgraded;
        });
      } catch {
        if (cancelled) {
          return;
        }

        setSettings((current) => {
          if (current.logoDataUrl !== settings.logoDataUrl) {
            return current;
          }

          const unchanged = {
            ...current,
            logoProcessedVersion: 8,
          };
          localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(unchanged));
          return unchanged;
        });
      }
    };

    upgradeStoredLogo();

    return () => {
      cancelled = true;
    };
  }, [settings.logoDataUrl, settings.logoProcessedVersion]);

  useEffect(() => {
    if (!isTvMode || typeof navigator === "undefined" || !("wakeLock" in navigator)) {
      return undefined;
    }

    let wakeLock = null;
    let cancelled = false;

    const requestWakeLock = async () => {
      try {
        wakeLock = await navigator.wakeLock.request("screen");
      } catch {
        wakeLock = null;
      }
    };

    const handleVisibilityChange = () => {
      if (!cancelled && document.visibilityState === "visible" && !wakeLock) {
        requestWakeLock();
      }
    };

    requestWakeLock();
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      wakeLock?.release?.().catch(() => {});
    };
  }, [isTvMode]);

  const ThemeOverride = THEME_COMPONENTS[settings.themePreset] || null;
  const openSettings = () => {
    if (!isTvMode) {
      setSettingsOpen(true);
    }
  };

  return (
    <main
      data-app-version="51.0.0"
      data-theme-preset={settings.themePreset}
      data-display-mode={isTvMode ? "tv" : "admin"}
      className={`relative h-screen w-screen select-none overflow-hidden bg-slate-950 font-sans text-white ${isTvMode ? "tv-display-mode" : ""}`}
    >
      <style>{`
        @keyframes prayerSlideEnter {
          0% { opacity: 0; transform: translateY(18px) scale(0.985); filter: blur(4px); }
          100% { opacity: 1; transform: translateY(0) scale(1); filter: blur(0); }
        }
        @keyframes settingsPanelEnter {
          0% { opacity: 0; transform: translateY(24px) scale(0.975); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes prayerPulse {
          0%, 100% { filter: drop-shadow(0 0 5px rgba(250, 204, 21, 0.35)); }
          50% { filter: drop-shadow(0 0 17px rgba(250, 204, 21, 0.85)); }
        }
        @keyframes marquee {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        .prayer-slide-enter {
          animation: prayerSlideEnter 650ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .settings-panel-enter {
          animation: settingsPanelEnter 320ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .prayer-active {
          animation: prayerPulse 2.3s ease-in-out infinite;
        }
        .marquee-track {
          animation: marquee 32s linear infinite;
          will-change: transform;
        }
        .tv-display-mode { cursor: none; }
        .tv-display-mode button[aria-label*="settings" i],
        .tv-display-mode .tpm-settings,
        .tv-display-mode .ccp-settings,
        .tv-display-mode .crp-settings,
        .tv-display-mode .dsp-settings-button { display: none !important; }
        @media (prefers-reduced-motion: reduce) {
          .prayer-slide-enter,
          .settings-panel-enter,
          .prayer-active,
          .marquee-track { animation: none !important; }
        }
      `}</style>

      {ThemeOverride ? (
        <ThemeOverride
          now={zonedNow}
          settings={settings}
          prayers={todayPrayers}
          rawTimings={prayerState.today}
          nextPrayer={nextPrayer}
          prayerState={prayerState}
          onOpenSettings={isTvMode ? null : openSettings}
        />
      ) : (
        <ClassicSignageView
          now={zonedNow}
          settings={settings}
          prayers={todayPrayers}
          nextPrayer={nextPrayer}
          prayerState={prayerState}
          onOpenSettings={isTvMode ? null : openSettings}
        />
      )}

      <PreAdhanCountdownOverlay
        event={preAdhanCountdown?.event}
        secondsRemaining={preAdhanCountdown?.secondsRemaining ?? 0}
        now={zonedNow}
        timeFormat={settings.timeFormat}
      />

      {!preAdhanCountdown ? (
        <PreIqamahCountdownOverlay
          event={preIqamahCountdown?.event}
          secondsRemaining={preIqamahCountdown?.secondsRemaining ?? 0}
          now={zonedNow}
          timeFormat={settings.timeFormat}
        />
      ) : null}

      <SettingsModal
        open={!isTvMode && settingsOpen}
        settings={settings}
        prayerState={prayerState}
        onClose={closeSettings}
        onSave={saveSettings}
        onRefresh={() => setRefreshToken((value) => value + 1)}
        onTestPreAdhan={startPreAdhanTest}
        onTestPreIqamah={startPreIqamahTest}
      />
    </main>
  );
}
