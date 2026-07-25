import { useMemo } from "react";
import skyline from "../assets/community-skyline.svg";
import "./CommunityConnectPreset.css";

const DAILY_ORDER = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];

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

function formatTimeParts(value, format = "12h") {
  const parsed = parseTime(value);
  if (!parsed) return { time: "--:--", suffix: "" };
  if (format === "24h") {
    return { time: `${pad(parsed.hours)}:${pad(parsed.minutes)}`, suffix: "" };
  }
  return {
    time: `${pad(parsed.hours % 12 || 12)}:${pad(parsed.minutes)}`,
    suffix: parsed.hours >= 12 ? "PM" : "AM",
  };
}

function formatTime(value, format = "12h") {
  const parts = formatTimeParts(value, format);
  return parts.suffix ? `${parts.time} ${parts.suffix}` : parts.time;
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

function countdownTo(now, target) {
  if (!target) return "--:--:--";
  const total = Math.max(0, Math.floor((target.getTime() - now.getTime()) / 1000));
  return `${pad(Math.floor(total / 3600))}:${pad(Math.floor((total % 3600) / 60))}:${pad(total % 60)}`;
}

function buildDateMetadata(now, hijriOffsetDays = 0) {
  const gregorian = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(now);

  let hijri = "Islamic Calendar";
  try {
    const hijriDate = addDays(now, Number(hijriOffsetDays || 0));
    const parts = new Intl.DateTimeFormat("en-US-u-ca-islamic-umalqura", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    }).formatToParts(hijriDate);
    const read = (type) => parts.find((part) => part.type === type)?.value ?? "";
    hijri = `${read("day")} ${read("month")} ${read("year")} AH`;
  } catch {
    hijri = "Islamic Calendar";
  }

  return { gregorian, hijri };
}

function buildPrayerRows(prayers) {
  const map = Object.fromEntries(prayers.map((prayer) => [prayer.id, prayer]));
  return DAILY_ORDER.map((id) => ({
    id,
    label: id,
    adhan: map[id]?.adhanTime || map[id]?.time || "",
    iqamah: map[id]?.iqamahTime || map[id]?.iqamah || "",
  }));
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

function buildHeroEvent(now, rows, settings) {
  const nowMs = now.getTime();
  const isFriday = now.getDay() === 5;
  const candidates = [];

  for (const row of rows) {
    if (isFriday && row.id === "Dhuhr") continue;
    const adhanTarget = dateAtTime(now, row.adhan);
    const iqamahTarget = dateAtTime(now, row.iqamah);
    if (!adhanTarget || !iqamahTarget) continue;

    if (nowMs >= adhanTarget.getTime() && nowMs < iqamahTarget.getTime()) {
      candidates.push({
        target: iqamahTarget,
        label: row.label,
        mode: "Iqamah in",
        prayerId: row.id,
        priority: 0,
      });
    } else if (adhanTarget.getTime() > nowMs) {
      candidates.push({
        target: adhanTarget,
        label: row.label,
        mode: "Upcoming prayer",
        prayerId: row.id,
        priority: 1,
      });
    }
  }

  if (isFriday) {
    const fridayShifts = [
      {
        label: "Jumu'ah 1",
        start: settings.jumuah.shift1.khutbah,
        iqamah: settings.jumuah.shift1.iqamah,
      },
    ];
    if (settings.jumuah.shift2.enabled) {
      fridayShifts.push({
        label: "Jumu'ah 2",
        start: settings.jumuah.shift2.khutbah,
        iqamah: settings.jumuah.shift2.iqamah,
      });
    }

    fridayShifts.forEach((shift) => {
      const startTarget = dateAtTime(now, shift.start);
      const iqamahTarget = dateAtTime(now, shift.iqamah);
      if (!startTarget || !iqamahTarget) return;
      if (nowMs >= startTarget.getTime() && nowMs < iqamahTarget.getTime()) {
        candidates.push({
          target: iqamahTarget,
          label: shift.label,
          mode: "Prayer in",
          prayerId: null,
          priority: 0,
        });
      } else if (startTarget.getTime() > nowMs) {
        candidates.push({
          target: startTarget,
          label: shift.label,
          mode: "Upcoming prayer",
          prayerId: null,
          priority: 1,
        });
      }
    });
  }

  candidates.sort((a, b) => a.target.getTime() - b.target.getTime() || a.priority - b.priority);
  if (candidates.length) return candidates[0];

  const fajr = rows.find((row) => row.id === "Fajr");
  return {
    target: dateAtTime(now, fajr?.adhan, 1),
    label: "Fajr",
    mode: "Upcoming prayer",
    prayerId: "Fajr",
  };
}

function ClockIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <circle cx="12" cy="12" r="8" />
      <path d="M12 7v5l3 2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function SunIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <circle cx="12" cy="12" r="3.4" />
      <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4" strokeLinecap="round" />
    </svg>
  );
}

function MosqueMark() {
  return (
    <svg viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <path d="M48 17c-10 8-17 17-17 27h34c0-10-7-19-17-27Z" fill="currentColor" opacity=".95" />
      <path d="M24 45h48v34H24z" fill="currentColor" opacity=".88" />
      <path d="M42 79V62c0-5 3-9 6-12 3 3 6 7 6 12v17" fill="#fff" opacity=".95" />
      <path d="M15 32h7v47h-7zm59 0h7v47h-7z" fill="currentColor" opacity=".82" />
      <path d="M18.5 22 25 32H12zm59 0L84 32H71z" fill="currentColor" opacity=".82" />
    </svg>
  );
}

function MosqueLogo({ settings }) {
  if (settings.logoDataUrl) {
    return <img src={settings.logoDataUrl} alt={`${settings.mosqueName} logo`} className="ccp-logo-image" />;
  }
  return (
    <div className="ccp-logo-fallback">
      <MosqueMark />
    </div>
  );
}

function AnalogClock({ now }) {
  const hourAngle = (now.getHours() % 12) * 30 + now.getMinutes() * 0.5;
  const minuteAngle = now.getMinutes() * 6 + now.getSeconds() * 0.1;
  const secondAngle = now.getSeconds() * 6;

  return (
    <div className="ccp-analog-clock" aria-label="Live analog clock">
      <div className="ccp-clock-face">
        {Array.from({ length: 60 }, (_, index) => (
          <span
            key={index}
            className="ccp-clock-tick-wrap"
            style={{ transform: `translateX(-50%) rotate(${index * 6}deg)` }}
          >
            <span className={index % 5 === 0 ? "ccp-clock-tick ccp-clock-tick-hour" : "ccp-clock-tick"} />
          </span>
        ))}
        {[12, 3, 6, 9].map((number) => {
          const angle = (number * 30 - 90) * (Math.PI / 180);
          return (
            <span
              key={number}
              className="ccp-clock-number"
              style={{ left: `${50 + Math.cos(angle) * 36}%`, top: `${50 + Math.sin(angle) * 36}%` }}
            >
              {number}
            </span>
          );
        })}
        <span className="ccp-clock-hand ccp-clock-hour" style={{ transform: `translateX(-50%) rotate(${hourAngle}deg)` }} />
        <span className="ccp-clock-hand ccp-clock-minute" style={{ transform: `translateX(-50%) rotate(${minuteAngle}deg)` }} />
        <span className="ccp-clock-hand ccp-clock-second" style={{ transform: `translateX(-50%) rotate(${secondAngle}deg)` }} />
        <span className="ccp-clock-pin" />
      </div>
    </div>
  );
}

function DigitalClock({ now, timeFormat }) {
  const hours24 = now.getHours();
  const time = timeFormat === "24h" ? `${pad(hours24)}:${pad(now.getMinutes())}` : `${pad(hours24 % 12 || 12)}:${pad(now.getMinutes())}`;
  const suffix = timeFormat === "24h" ? "" : hours24 >= 12 ? "PM" : "AM";
  return (
    <div className="ccp-digital-clock">
      <span>{time}</span>
      {suffix ? <small>{suffix}</small> : null}
      <i>:{pad(now.getSeconds())}</i>
    </div>
  );
}

function JumuahNotice({ settings }) {
  const shifts = [
    {
      id: "1",
      label: "Jumu'ah 1",
      khutbah: settings.jumuah.shift1.khutbah,
      iqamah: settings.jumuah.shift1.iqamah,
    },
  ];

  if (settings.jumuah.shift2.enabled) {
    shifts.push({
      id: "2",
      label: "Jumu'ah 2",
      khutbah: settings.jumuah.shift2.khutbah,
      iqamah: settings.jumuah.shift2.iqamah,
    });
  }

  return (
    <aside className="ccp-jumuah-notice">
      <div className="ccp-jumuah-heading">
        <div className="ccp-notice-icon"><SunIcon /></div>
        <div>
          <p className="ccp-notice-eyebrow">Friday prayer</p>
          <h2>Jumu'ah</h2>
        </div>
      </div>

      <div className={`ccp-jumuah-shifts ${shifts.length === 1 ? "is-single" : ""}`}>
        {shifts.map((shift) => (
          <article key={shift.id} className="ccp-jumuah-shift">
            <span className="ccp-jumuah-index">0{shift.id}</span>
            <h3>{shift.label}</h3>
            <div className="ccp-jumuah-times">
              <div>
                <span>Khutbah</span>
                <strong>{formatTime(shift.khutbah, settings.timeFormat)}</strong>
              </div>
              <div>
                <span>Iqamah</span>
                <strong>{formatTime(shift.iqamah, settings.timeFormat)}</strong>
              </div>
            </div>
          </article>
        ))}
      </div>
    </aside>
  );
}

function PrayerCard({ row, active, upcoming, settings }) {
  const adhan = formatTimeParts(row.adhan, settings.timeFormat);
  const iqamah = formatTimeParts(row.iqamah, settings.timeFormat);
  return (
    <article className={`ccp-prayer-card ${active ? "is-active" : ""} ${upcoming ? "is-upcoming" : ""}`}>
      <div className="ccp-prayer-title">
        <span className="ccp-prayer-dot" />
        <h3>{row.label}</h3>
      </div>
      <div className="ccp-prayer-time-block">
        <p>Adhan</p>
        <div><strong>{adhan.time}</strong>{adhan.suffix ? <span>{adhan.suffix}</span> : null}</div>
      </div>
      <div className="ccp-prayer-divider" />
      <div className="ccp-prayer-time-block ccp-prayer-iqamah">
        <p>Iqamah</p>
        <div><strong>{iqamah.time}</strong>{iqamah.suffix ? <span>{iqamah.suffix}</span> : null}</div>
      </div>
      {active ? <span className="ccp-prayer-status">Current</span> : upcoming ? <span className="ccp-prayer-status">Up next</span> : null}
    </article>
  );
}

export default function CommunityConnectPreset({
  now,
  settings,
  prayers,
  rawTimings,
  onOpenSettings,
}) {
  const rows = useMemo(() => buildPrayerRows(prayers), [prayers]);
  const dates = useMemo(() => buildDateMetadata(now, settings.hijriOffsetDays), [now, settings.hijriOffsetDays]);
  const hero = useMemo(() => buildHeroEvent(now, rows, settings), [now, rows, settings]);
  const activePrayer = useMemo(() => getActivePrayer(now, rows, rawTimings), [now, rows, rawTimings]);
  const config = settings.celestialPreset || {};
  const accent = config.accentColor || "#0f6b57";
  const clockMode = config.heroClockStyle === "digital" ? "digital" : "analog";
  const nextPrayerId = hero.prayerId;
  const countdown = countdownTo(now, hero.target);
  const backgroundType = ["mint", "warm", "dark"].includes(config.backgroundType) ? config.backgroundType : "mint";

  return (
    <main
      className={`ccp-root ccp-bg-${backgroundType}`}
      style={{
        "--ccp-accent": accent,
        "--ccp-font-scale": Math.max(0.88, Math.min(1.2, Number(config.fontScale) || 1)),
        "--ccp-skyline": `url(${skyline})`,
      }}
    >
      <div className="ccp-background" aria-hidden="true">
        <div className="ccp-orb ccp-orb-one" />
        <div className="ccp-orb ccp-orb-two" />
        <div className="ccp-skyline" />
      </div>

      <header className="ccp-header">
        <div className="ccp-profile">
          <MosqueLogo settings={settings} />
          <div>
            <h1>{settings.mosqueName}</h1>
            <p>{[settings.mosqueAddress, settings.mosquePhone].filter(Boolean).join(" • ")}</p>
          </div>
        </div>
        <button type="button" className="ccp-settings" onClick={onOpenSettings} aria-label="Open settings">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-2.12 2.12-.06-.06a1.7 1.7 0 0 0-1.88-.34 1.7 1.7 0 0 0-1.03 1.55V20h-3v-.09a1.7 1.7 0 0 0-1.03-1.55 1.7 1.7 0 0 0-1.88.34l-.06.06-2.12-2.12.06-.06A1.7 1.7 0 0 0 7 15a1.7 1.7 0 0 0-1.55-1.03H5v-3h.09A1.7 1.7 0 0 0 6.64 9.9 1.7 1.7 0 0 0 6.3 8.02l-.06-.06 2.12-2.12.06.06a1.7 1.7 0 0 0 1.88.34A1.7 1.7 0 0 0 11.33 4.7V4h3v.09a1.7 1.7 0 0 0 1.03 1.55 1.7 1.7 0 0 0 1.88-.34l.06-.06 2.12 2.12-.06.06a1.7 1.7 0 0 0-.34 1.88A1.7 1.7 0 0 0 20.57 11H21v3h-.09A1.7 1.7 0 0 0 19.4 15Z" />
          </svg>
        </button>
        <div className="ccp-sunrise">
          <SunIcon />
          <span>Sunrise</span>
          <strong>{formatTime(rawTimings?.Sunrise || rawTimings?.sunrise, settings.timeFormat)}</strong>
        </div>
      </header>

      <section className="ccp-hero-zone">
        <JumuahNotice settings={settings} />

        <div className="ccp-hero-card">
          <div className="ccp-hero-clock-wrap">
            {clockMode === "digital" ? <DigitalClock now={now} timeFormat={settings.timeFormat} /> : <AnalogClock now={now} />}
          </div>
          <div className="ccp-hero-content">
            <div className="ccp-hero-eyebrow"><ClockIcon /><span>{hero.mode}</span></div>
            <h2>{hero.label}</h2>
            <div className="ccp-countdown">{countdown}</div>
            <div className="ccp-hero-date">{dates.hijri}<span>•</span>{dates.gregorian}</div>
          </div>
        </div>


      </section>

      <section className="ccp-prayer-grid" aria-label="Daily prayer schedule">
        {rows.map((row) => (
          <PrayerCard
            key={row.id}
            row={row}
            active={activePrayer === row.id}
            upcoming={!activePrayer && nextPrayerId === row.id}
            settings={settings}
          />
        ))}
      </section>

      <footer className="ccp-footer">
        <span className="ccp-footer-site">{settings.websiteUrl}</span>
        <div className="ccp-marquee" aria-label="Announcements">
          <div className="ccp-marquee-track">
            <p>{settings.slider?.marqueeText || "Please silence mobile phones and keep the prayer hall peaceful."} &nbsp; • &nbsp; {settings.slider?.marqueeText || "Please silence mobile phones and keep the prayer hall peaceful."} &nbsp; • &nbsp;</p>
            <p aria-hidden="true">{settings.slider?.marqueeText || "Please silence mobile phones and keep the prayer hall peaceful."} &nbsp; • &nbsp; {settings.slider?.marqueeText || "Please silence mobile phones and keep the prayer hall peaceful."} &nbsp; • &nbsp;</p>
          </div>
        </div>
      </footer>
    </main>
  );
}
