import { useMemo } from "react";
import "./TealPrayerMatrixPreset.css";

const PRAYER_ORDER = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];

function pad(value) {
  return String(value).padStart(2, "0");
}

function parseTime(value) {
  const match = String(value ?? "").match(/(\d{1,2}):(\d{2})/);
  if (!match) return null;
  return {
    hours: Math.min(23, Math.max(0, Number(match[1]))),
    minutes: Math.min(59, Math.max(0, Number(match[2]))),
  };
}

function timeToMinutes(value) {
  const parsed = parseTime(value);
  return parsed ? parsed.hours * 60 + parsed.minutes : Number.NaN;
}

function addDays(date, days) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function dateAtTime(now, value, dayOffset = 0) {
  const parsed = parseTime(value);
  if (!parsed) return null;
  const target = addDays(now, dayOffset);
  target.setHours(parsed.hours, parsed.minutes, 0, 0);
  return target;
}

function formatTime(value, format = "12h") {
  const parsed = parseTime(value);
  if (!parsed) return "--:--";
  if (format === "24h") return `${pad(parsed.hours)}:${pad(parsed.minutes)}`;
  const suffix = parsed.hours >= 12 ? "PM" : "AM";
  return `${parsed.hours % 12 || 12}:${pad(parsed.minutes)} ${suffix}`;
}

function formatTimeCompact(value, format = "12h") {
  const parsed = parseTime(value);
  if (!parsed) return { time: "--:--", suffix: "" };
  if (format === "24h") return { time: `${pad(parsed.hours)}:${pad(parsed.minutes)}`, suffix: "" };
  return {
    time: `${parsed.hours % 12 || 12}:${pad(parsed.minutes)}`,
    suffix: parsed.hours >= 12 ? "PM" : "AM",
  };
}

function buildPrayerRows(prayers) {
  const map = Object.fromEntries(prayers.map((prayer) => [prayer.id, prayer]));
  return PRAYER_ORDER.map((id) => ({
    id,
    label: id.toUpperCase(),
    adhan: map[id]?.adhanTime || map[id]?.time || "",
    iqamah: map[id]?.iqamahTime || map[id]?.iqamah || "",
  }));
}

function buildDates(now, hijriOffsetDays = 0) {
  const gregorian = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "short",
    day: "2-digit",
    year: "numeric",
  }).format(now);

  let hijri = "Islamic Calendar";
  try {
    const adjusted = addDays(now, Number(hijriOffsetDays || 0));
    const parts = new Intl.DateTimeFormat("en-US-u-ca-islamic-umalqura", {
      month: "short",
      day: "2-digit",
      year: "numeric",
    }).formatToParts(adjusted);
    const read = (type) => parts.find((part) => part.type === type)?.value ?? "";
    hijri = `${read("month")} ${read("day")}, ${read("year")} AH`;
  } catch {
    hijri = "Islamic Calendar";
  }

  return { gregorian, hijri };
}

function formatClock(now, format = "12h") {
  const hours = now.getHours();
  const minutes = now.getMinutes();
  const seconds = now.getSeconds();
  if (format === "24h") {
    return { primary: `${pad(hours)}:${pad(minutes)}`, suffix: "", seconds: pad(seconds) };
  }
  return {
    primary: `${hours % 12 || 12}:${pad(minutes)}`,
    suffix: hours >= 12 ? "PM" : "AM",
    seconds: pad(seconds),
  };
}

function getActivePrayer(now, rows, rawTimings) {
  const current = now.getHours() * 60 + now.getMinutes();
  const sunrise = timeToMinutes(rawTimings?.Sunrise || rawTimings?.sunrise);

  for (const row of rows) {
    const adhan = timeToMinutes(row.adhan);
    const iqamah = timeToMinutes(row.iqamah);
    if (!Number.isFinite(adhan) || !Number.isFinite(iqamah)) continue;
    const end = row.id === "Fajr" && Number.isFinite(sunrise) ? sunrise : iqamah + 35;
    if (current >= adhan && current <= end) return row.id;
  }
  return null;
}

function formatDuration(totalSeconds) {
  const safe = Math.max(0, totalSeconds);
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const short = hours > 0 ? `${hours}h ${pad(minutes)}m` : `${minutes}m ${pad(seconds)}s`;
  const digital = `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  return { hours, minutes, seconds, short, digital };
}

function getNextIqamah(now, rows, settings) {
  const isFriday = now.getDay() === 5;
  const candidates = [];

  for (const row of rows) {
    if (isFriday && row.id === "Dhuhr") continue;
    const target = dateAtTime(now, row.iqamah);
    if (target) candidates.push({ label: row.id, target });
  }

  if (isFriday) {
    const first = dateAtTime(now, settings.jumuah.shift1.iqamah);
    if (first) candidates.push({ label: "Jumu'ah 1", target: first });
    if (settings.jumuah.shift2.enabled) {
      const second = dateAtTime(now, settings.jumuah.shift2.iqamah);
      if (second) candidates.push({ label: "Jumu'ah 2", target: second });
    }
  }

  let next = candidates
    .filter((candidate) => candidate.target.getTime() > now.getTime())
    .sort((a, b) => a.target - b.target)[0];

  if (!next) {
    const fajr = rows.find((row) => row.id === "Fajr");
    const target = dateAtTime(now, fajr?.iqamah, 1);
    next = target ? { label: "Fajr", target } : null;
  }

  if (!next) return { label: "Loading", countdown: "--:--:--", short: "--", totalSeconds: 0 };
  const totalSeconds = Math.max(0, Math.ceil((next.target.getTime() - now.getTime()) / 1000));
  const duration = formatDuration(totalSeconds);
  return {
    label: next.label,
    countdown: duration.digital,
    short: duration.short,
    totalSeconds,
  };
}

function PrayerRow({ row, index, active, timeFormat }) {
  const starts = formatTimeCompact(row.adhan, timeFormat);
  const iqamah = formatTimeCompact(row.iqamah, timeFormat);
  return (
    <article className={`tpm-row tpm-row-${index + 1} ${active ? "is-active" : ""}`}>
      <div className="tpm-prayer-name">{row.label}</div>
      <div className="tpm-time-cell">
        <span>{starts.time}</span>
        {starts.suffix ? <small>{starts.suffix}</small> : null}
      </div>
      <div className="tpm-time-cell tpm-iqamah-cell">
        <span>{iqamah.time}</span>
        {iqamah.suffix ? <small>{iqamah.suffix}</small> : null}
      </div>
    </article>
  );
}

function MosqueLogo({ src, name }) {
  if (src) {
    return <img src={src} alt={`${name} logo`} className="tpm-logo-image" />;
  }
  return (
    <div className="tpm-logo-fallback" aria-label={`${name} logo placeholder`}>
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <path d="M14 49h36M19 49V29h26v20M25 29c0-7 3-12 7-16 4 4 7 9 7 16M29 49V37h6v12" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M32 5v7M29 8h6" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    </div>
  );
}

function JumuahBox({ settings, timeFormat }) {
  const sessions = [
    {
      id: "1",
      label: "Jumu'ah 1",
      khutbah: settings.jumuah.shift1.khutbah,
      iqamah: settings.jumuah.shift1.iqamah,
    },
  ];

  if (settings.jumuah.shift2.enabled) {
    sessions.push({
      id: "2",
      label: "Jumu'ah 2",
      khutbah: settings.jumuah.shift2.khutbah,
      iqamah: settings.jumuah.shift2.iqamah,
    });
  }

  return (
    <section className="tpm-jumuah-box">
      <div className="tpm-jumuah-heading">
        <span aria-hidden="true" />
        <p>Jumu'ah</p>
        <span aria-hidden="true" />
      </div>

      <div className={`tpm-jumuah-sessions ${sessions.length === 1 ? "single" : ""}`}>
        {sessions.map((session) => (
          <article key={session.id} className="tpm-jumuah-session">
            <div className="tpm-jumuah-session-title">
              <strong>{session.label}</strong>
              <small>Friday Prayer</small>
            </div>

            <div className="tpm-jumuah-session-times">
              <div>
                <span>Khutbah</span>
                <strong>{formatTime(session.khutbah, timeFormat)}</strong>
              </div>
              <div>
                <span>Iqamah</span>
                <strong>{formatTime(session.iqamah, timeFormat)}</strong>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export default function TealPrayerMatrixPreset({
  now,
  settings,
  prayers,
  rawTimings,
  onOpenSettings,
}) {
  const rows = useMemo(() => buildPrayerRows(prayers), [prayers]);
  const activePrayer = useMemo(() => getActivePrayer(now, rows, rawTimings), [now, rows, rawTimings]);
  const nextIqamah = useMemo(() => getNextIqamah(now, rows, settings), [now, rows, settings]);
  const dates = useMemo(() => buildDates(now, settings.hijriOffsetDays), [now, settings.hijriOffsetDays]);
  const clock = useMemo(() => formatClock(now, settings.timeFormat), [now, settings.timeFormat]);
  const sunrise = formatTime(rawTimings?.Sunrise || rawTimings?.sunrise, settings.timeFormat);
  const sunset = formatTime(rawTimings?.Sunset || rawTimings?.sunset || rawTimings?.Maghrib, settings.timeFormat);
  const marquee = String(settings.slider?.marqueeText || "").trim();
  const marqueeSpeed = Math.max(12, Number(settings.slider?.marqueeSpeed) || 35);

  return (
    <main className="tpm-root">
      <section className="tpm-board">
        <section className="tpm-left-panel">
          <header className="tpm-grid-header">
            <div />
            <span>Starts</span>
            <span>Iqamah</span>
          </header>
          <div className="tpm-prayer-rows">
            {rows.map((row, index) => (
              <PrayerRow
                key={row.id}
                row={row}
                index={index}
                active={activePrayer === row.id}
                timeFormat={settings.timeFormat}
              />
            ))}
          </div>
        </section>

        <aside className="tpm-sidebar">
          <div className="tpm-sidebar-pattern" aria-hidden="true" />
          <button type="button" className="tpm-settings" onClick={onOpenSettings} aria-label="Open settings">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-2.12 2.12-.06-.06a1.7 1.7 0 0 0-1.88-.34 1.7 1.7 0 0 0-1.03 1.55V20h-3v-.09a1.7 1.7 0 0 0-1.03-1.55 1.7 1.7 0 0 0-1.88.34l-.06.06-2.12-2.12.06-.06A1.7 1.7 0 0 0 7 15a1.7 1.7 0 0 0-1.55-1.03H5v-3h.09A1.7 1.7 0 0 0 6.64 9.9 1.7 1.7 0 0 0 6.3 8.02l-.06-.06 2.12-2.12.06.06a1.7 1.7 0 0 0 1.88.34A1.7 1.7 0 0 0 11.33 4.7V4h3v.09a1.7 1.7 0 0 0 1.03 1.55 1.7 1.7 0 0 0 1.88-.34l.06-.06 2.12 2.12-.06.06a1.7 1.7 0 0 0-.34 1.88A1.7 1.7 0 0 0 20.57 11H21v3h-.09A1.7 1.7 0 0 0 19.4 15Z" />
            </svg>
          </button>

          <div className="tpm-profile">
            <div className="tpm-logo-badge">
              <MosqueLogo src={settings.logoDataUrl} name={settings.mosqueName} />
            </div>
            <h1>{settings.mosqueName}</h1>
          </div>

          <div className="tpm-date-row">
            <span>{dates.hijri}</span>
            <span>{dates.gregorian}</span>
          </div>

          <section className="tpm-current-time">
            <div className="tpm-clock-line">
              <strong>{clock.primary}</strong>
              {clock.suffix ? <span>{clock.suffix}</span> : null}
              <small>:{clock.seconds}</small>
            </div>
            <p>Next Iqamah In</p>
            <strong className="tpm-next-countdown">{nextIqamah.countdown}</strong>
          </section>

          <section className="tpm-astronomy">
            <div>
              <strong>{sunrise}</strong>
              <span>Sunrise</span>
            </div>
            <div>
              <strong>{sunset}</strong>
              <span>Sunset</span>
            </div>
          </section>

          <JumuahBox settings={settings} timeFormat={settings.timeFormat} />
          <div className="tpm-skyline" aria-hidden="true" />
        </aside>
      </section>

      <footer className="tpm-marquee">
        <div className="tpm-marquee-track" style={{ animationDuration: `${marqueeSpeed}s` }}>
          <span>{marquee}</span>
          <span aria-hidden="true">{marquee}</span>
        </div>
      </footer>
    </main>
  );
}
