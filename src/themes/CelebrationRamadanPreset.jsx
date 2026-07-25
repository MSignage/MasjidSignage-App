import { useMemo } from "react";
import "./CelebrationRamadanPreset.css";

const PRAYER_ORDER = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
const PARTICLES = [
  { left: "4%", top: "16%", size: 2, delay: 0, duration: 9 },
  { left: "9%", top: "32%", size: 3, delay: 1.2, duration: 12 },
  { left: "14%", top: "12%", size: 2, delay: 2, duration: 10 },
  { left: "18%", top: "48%", size: 2, delay: 2.8, duration: 8 },
  { left: "24%", top: "22%", size: 4, delay: 0.8, duration: 11 },
  { left: "31%", top: "10%", size: 2, delay: 1.6, duration: 13 },
  { left: "38%", top: "30%", size: 3, delay: 3.1, duration: 10 },
  { left: "44%", top: "18%", size: 2, delay: 2.6, duration: 12 },
  { left: "51%", top: "8%", size: 4, delay: 0.3, duration: 14 },
  { left: "57%", top: "36%", size: 2, delay: 4.1, duration: 9 },
  { left: "63%", top: "15%", size: 2, delay: 1.4, duration: 10 },
  { left: "69%", top: "42%", size: 3, delay: 0.5, duration: 12 },
  { left: "76%", top: "11%", size: 2, delay: 2.2, duration: 11 },
  { left: "82%", top: "27%", size: 4, delay: 3.3, duration: 13 },
  { left: "88%", top: "18%", size: 2, delay: 1.8, duration: 10 },
  { left: "93%", top: "39%", size: 3, delay: 0.9, duration: 11 },
];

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

function formatTimeParts(value, timeFormat = "12h") {
  const parsed = parseTime(value);
  if (!parsed) return { time: "--:--", suffix: "" };
  if (timeFormat === "24h") {
    return { time: `${pad(parsed.hours)}:${pad(parsed.minutes)}`, suffix: "" };
  }
  return {
    time: `${pad(parsed.hours % 12 || 12)}:${pad(parsed.minutes)}`,
    suffix: parsed.hours >= 12 ? "PM" : "AM",
  };
}

function formatTime(value, timeFormat = "12h") {
  const parts = formatTimeParts(value, timeFormat);
  return parts.suffix ? `${parts.time} ${parts.suffix}` : parts.time;
}

function addCalendarDays(date, days) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function buildDateMetadata(now, hijriOffsetDays = 0) {
  const gregorian = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(now);

  let hijri = "Islamic Calendar";
  let hijriMonth = "";
  try {
    const hijriDate = addCalendarDays(now, Number(hijriOffsetDays || 0));
    const parts = new Intl.DateTimeFormat("en-US-u-ca-islamic-umalqura", {
      month: "long",
      day: "numeric",
      year: "numeric",
    }).formatToParts(hijriDate);
    const read = (type) => parts.find((part) => part.type === type)?.value ?? "";
    hijriMonth = read("month");
    hijri = `${hijriMonth} ${read("day")}, ${read("year")}`;
  } catch {
    hijri = "Islamic Calendar";
  }

  return { gregorian, hijri, hijriMonth };
}

function buildPrayerCards(prayers) {
  const map = Object.fromEntries(prayers.map((prayer) => [prayer.id, prayer]));
  return PRAYER_ORDER.map((id) => ({
    id,
    name: id,
    adhan: map[id]?.adhanTime || map[id]?.time || "",
    iqamah: map[id]?.iqamahTime || map[id]?.iqamah || "",
  }));
}

function computeCurrentPrayerId(now, cards, rawTimings) {
  const current = now.getHours() * 60 + now.getMinutes();
  const sunrise = timeToMinutes(rawTimings?.Sunrise || rawTimings?.sunrise);

  for (const card of cards) {
    const adhan = timeToMinutes(card.adhan);
    const iqamah = timeToMinutes(card.iqamah);
    if (!Number.isFinite(adhan) || !Number.isFinite(iqamah)) continue;
    let end = iqamah + 30;
    if (card.id === "Fajr" && Number.isFinite(sunrise)) end = sunrise;
    if (current >= adhan && current <= end) return card.id;
  }
  return null;
}

function buildNextIqamahCountdown(now, cards, settings) {
  const current = now.getHours() * 60 + now.getMinutes();
  const isFriday = now.getDay() === 5;
  const events = cards
    .filter((card) => !(isFriday && card.name === "Dhuhr"))
    .map((card) => ({ label: card.name, time: card.iqamah, minutes: timeToMinutes(card.iqamah) }))
    .filter((event) => Number.isFinite(event.minutes));

  if (isFriday) {
    const first = timeToMinutes(settings.jumuah.shift1.iqamah);
    if (Number.isFinite(first)) events.push({ label: "Jumu'ah 1", time: settings.jumuah.shift1.iqamah, minutes: first });
    if (settings.jumuah.shift2.enabled) {
      const second = timeToMinutes(settings.jumuah.shift2.iqamah);
      if (Number.isFinite(second)) events.push({ label: "Jumu'ah 2", time: settings.jumuah.shift2.iqamah, minutes: second });
    }
  }

  events.sort((a, b) => a.minutes - b.minutes);
  let next = events.find((event) => event.minutes > current);
  let dayOffset = 0;
  if (!next && events.length) {
    next = events[0];
    dayOffset = 1;
  }
  if (!next) return { label: "Loading", countdown: "--:--:--" };

  const target = new Date(now);
  const parsed = parseTime(next.time);
  target.setDate(target.getDate() + dayOffset);
  target.setHours(parsed.hours, parsed.minutes, 0, 0);
  const totalSeconds = Math.max(0, Math.floor((target.getTime() - now.getTime()) / 1000));
  return {
    label: next.label,
    countdown: `${pad(Math.floor(totalSeconds / 3600))}:${pad(Math.floor((totalSeconds % 3600) / 60))}:${pad(totalSeconds % 60)}`,
  };
}

function formatClock(now, timeFormat = "12h") {
  const hours = now.getHours();
  if (timeFormat === "24h") {
    return { primary: `${pad(hours)}:${pad(now.getMinutes())}`, suffix: "", seconds: pad(now.getSeconds()) };
  }
  return {
    primary: `${pad(hours % 12 || 12)}:${pad(now.getMinutes())}`,
    suffix: hours >= 12 ? "PM" : "AM",
    seconds: pad(now.getSeconds()),
  };
}

function CyberDataStream({ side }) {
  return (
    <div className={`crp-stream crp-stream-${side}`} aria-hidden="true">
      <span />
      <span />
      <span />
      <span />
    </div>
  );
}

function ParticleField() {
  return (
    <div className="crp-particles" aria-hidden="true">
      {PARTICLES.map((particle, index) => (
        <span
          key={index}
          className="crp-particle"
          style={{
            left: particle.left,
            top: particle.top,
            width: `${particle.size}px`,
            height: `${particle.size}px`,
            animationDelay: `${particle.delay}s`,
            animationDuration: `${particle.duration}s`,
          }}
        />
      ))}
    </div>
  );
}

function PrayerCard({ prayer, active, upcoming, timeFormat }) {
  const adhan = formatTimeParts(prayer.adhan, timeFormat);
  const iqamah = formatTimeParts(prayer.iqamah, timeFormat);

  return (
    <article className={`crp-card ${active ? "is-active" : ""} ${upcoming ? "is-upcoming" : ""}`}>
      <div className="crp-card-frame" />
      <div className="crp-card-grid" />
      <span className="crp-card-corner crp-card-corner-tl" />
      <span className="crp-card-corner crp-card-corner-tr" />
      <span className="crp-card-corner crp-card-corner-bl" />
      <span className="crp-card-corner crp-card-corner-br" />
      {active ? <span className="crp-card-status">LIVE WINDOW</span> : upcoming ? <span className="crp-card-status crp-card-status-upcoming">UP NEXT</span> : null}
      <div className="crp-card-inner">
        <p className="crp-card-kicker">Starts</p>
        <div className="crp-card-time-row">
          <span className="crp-card-time">{adhan.time}</span>
          {adhan.suffix ? <span className="crp-card-suffix">{adhan.suffix}</span> : null}
        </div>
        <div className="crp-card-line" />
        <h3 className="crp-card-name">{prayer.name}</h3>
        <div className="crp-card-line crp-card-line-secondary" />
        <div className="crp-card-time-row">
          <span className="crp-card-time">{iqamah.time}</span>
          {iqamah.suffix ? <span className="crp-card-suffix">{iqamah.suffix}</span> : null}
        </div>
        <p className="crp-card-kicker">Iqama</p>
      </div>
    </article>
  );
}

function AstroConnector({ label, value, timeFormat }) {
  const parts = formatTimeParts(value, timeFormat);
  return (
    <article className="crp-astro-panel">
      <div className="crp-astro-icon" aria-hidden="true" />
      <div>
        <p className="crp-astro-label">{label}</p>
        <div className="crp-astro-time-row">
          <span className="crp-astro-time">{parts.time}</span>
          {parts.suffix ? <span className="crp-astro-suffix">{parts.suffix}</span> : null}
        </div>
      </div>
    </article>
  );
}

function JumuahCyberPanel({ settings, timeFormat, isFriday }) {
  const shifts = [{ id: "1", label: "Jumu'ah 1", start: settings.jumuah.shift1.khutbah, prayer: settings.jumuah.shift1.iqamah }];
  if (settings.jumuah.shift2.enabled) {
    shifts.push({ id: "2", label: "Jumu'ah 2", start: settings.jumuah.shift2.khutbah, prayer: settings.jumuah.shift2.iqamah });
  }

  return (
    <section className={`crp-jumuah-panel ${isFriday ? "is-friday" : ""}`}>
      <div className="crp-panel-corners" aria-hidden="true" />
      <div className="crp-jumuah-ornament" aria-hidden="true">
        <span />
        <i />
        <span />
      </div>
      <div className={`crp-jumuah-grid ${shifts.length === 1 ? "single" : ""}`}>
        {shifts.map((shift, index) => (
          <article key={shift.id} className="crp-jumuah-slot">
            <span className="crp-jumuah-slot-index">0{shift.id}</span>
            <p className="crp-jumuah-slot-title">{shift.label}</p>
            <div className="crp-jumuah-slot-row">
              <div>
                <span>Start</span>
                <strong>{formatTime(shift.start, timeFormat)}</strong>
              </div>
              <div>
                <span>Prayer</span>
                <strong>{formatTime(shift.prayer, timeFormat)}</strong>
              </div>
            </div>
            {index === 0 && shifts.length > 1 ? <i className="crp-jumuah-divider" aria-hidden="true" /> : null}
          </article>
        ))}
      </div>
    </section>
  );
}

function TopInfoHub({ clock, nextIqamah }) {
  return (
    <section className="crp-top-stack">
      <section className="crp-digital-time">
        <p className="crp-dock-kicker">Current Time</p>
        <div className="crp-digital-row">
          <span className="crp-digital-primary">{clock.primary}</span>
          {clock.suffix ? <span className="crp-digital-suffix">{clock.suffix}</span> : null}
          <span className="crp-digital-seconds">:{clock.seconds}</span>
        </div>
      </section>
      <section className="crp-digital-next">
        <p className="crp-dock-kicker">Next Iqama</p>
        <strong className="crp-next-countdown">{nextIqamah.countdown}</strong>
        <span className="crp-next-label">{nextIqamah.label}</span>
      </section>
    </section>
  );
}


function BottomMarquee({ text }) {
  if (!text) return null;
  const content = `${text}   •   ${text}   •   ${text}`;
  return (
    <div className="crp-marquee" aria-label="Announcements">
      <div className="crp-marquee-track">
        <span>{content}</span>
        <span aria-hidden="true">{content}</span>
      </div>
    </div>
  );
}

export default function CelebrationRamadanPreset({ now, settings, prayers, rawTimings, onOpenSettings }) {
  const cards = useMemo(() => buildPrayerCards(prayers), [prayers]);
  const activePrayerId = useMemo(() => computeCurrentPrayerId(now, cards, rawTimings), [now, cards, rawTimings]);
  const nextIqamah = useMemo(() => buildNextIqamahCountdown(now, cards, settings), [now, cards, settings]);
  const dates = useMemo(() => buildDateMetadata(now, settings.hijriOffsetDays), [now, settings.hijriOffsetDays]);
  const clock = useMemo(() => formatClock(now, settings.timeFormat), [now, settings.timeFormat]);
  const isFriday = now.getDay() === 5;

  const config = settings.celebrationPreset || {};
  const accentColor = config.accentColor || "#38bdf8";
  const activeGlow = config.activeGlowColor || "#22c55e";
  const ringColor = config.currentRingColor || "#c084fc";
  const patternOpacity = Math.max(0.04, Math.min(0.16, Number(config.patternStrength) || 0.08));
  const fontScale = Math.max(0.9, Math.min(1.25, Number(config.fontScale) || 1));
  const headerSans = config.headerTypography === "sans";
  const calligraphy = String(config.calligraphyText || "بِسْمِ ٱللَّٰهِ الرَّحْمَٰنِ الرَّحِيمِ").trim();
  const marqueeText = String(
    config.marqueeText ||
      settings.marqueeText ||
      settings.announcementText ||
      settings.announcements ||
      "Welcome to the masjid • Please silence your phones • Jumu'ah prayer will begin on time • May Allah bless our community"
  ).trim();

  const nextPrayerLabel = nextIqamah.label.replace(/\s+/g, " ").trim();
  const upcomingPrayerId = nextPrayerLabel.startsWith("Jumu") ? null : cards.find((card) => card.name === nextPrayerLabel)?.id || null;

  return (
    <main
      className={`crp-root ${headerSans ? "crp-font-sans" : ""}`}
      style={{
        "--crp-accent": accentColor,
        "--crp-active": activeGlow,
        "--crp-ring": ringColor,
        "--crp-pattern-opacity": patternOpacity,
        "--crp-font-scale": fontScale,
      }}
    >
      <div className="crp-bg" aria-hidden="true">
        <div className="crp-stars" />
        <ParticleField />
        <div className="crp-mesh" />
        <div className="crp-aurora crp-aurora-left" />
        <div className="crp-aurora crp-aurora-right" />
        <div className="crp-constellation" />
        <div className="crp-live-waves" />
        <div className="crp-horizon" />
        <div className="crp-circuit-left" />
        <div className="crp-circuit-right" />
      </div>

      <CyberDataStream side="left" />
      <CyberDataStream side="right" />

      <header className="crp-header">
        <div className="crp-date-chip">{dates.hijri}</div>
        <div className="crp-header-center">
          <p className="crp-calligraphy">{calligraphy}</p>
        </div>
        <div className="crp-header-actions">
          <div className="crp-date-chip">{dates.gregorian}</div>
          <button type="button" className="crp-settings" onClick={onOpenSettings} aria-label="Open settings">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-2.12 2.12-.06-.06a1.7 1.7 0 0 0-1.88-.34 1.7 1.7 0 0 0-1.03 1.55V20h-3v-.09a1.7 1.7 0 0 0-1.03-1.55 1.7 1.7 0 0 0-1.88.34l-.06.06-2.12-2.12.06-.06A1.7 1.7 0 0 0 7 15a1.7 1.7 0 0 0-1.55-1.03H5v-3h.09A1.7 1.7 0 0 0 6.64 9.9 1.7 1.7 0 0 0 6.3 8.02l-.06-.06 2.12-2.12.06.06a1.7 1.7 0 0 0 1.88.34A1.7 1.7 0 0 0 11.33 4.7V4h3v.09a1.7 1.7 0 0 0 1.03 1.55 1.7 1.7 0 0 0 1.88-.34l.06-.06 2.12 2.12-.06.06a1.7 1.7 0 0 0-.34 1.88A1.7 1.7 0 0 0 20.57 11H21v3h-.09A1.7 1.7 0 0 0 19.4 15Z" />
            </svg>
          </button>
        </div>
      </header>

      <TopInfoHub clock={clock} nextIqamah={nextIqamah} />

      <section className="crp-main-grid">
        <PrayerCard prayer={cards[0]} active={activePrayerId === cards[0]?.id} upcoming={upcomingPrayerId === cards[0]?.id} timeFormat={settings.timeFormat} />
        <AstroConnector label="Sunrise" value={rawTimings?.Sunrise || rawTimings?.sunrise || ""} timeFormat={settings.timeFormat} />
        <PrayerCard prayer={cards[1]} active={activePrayerId === cards[1]?.id} upcoming={upcomingPrayerId === cards[1]?.id} timeFormat={settings.timeFormat} />
        <PrayerCard prayer={cards[2]} active={activePrayerId === cards[2]?.id} upcoming={upcomingPrayerId === cards[2]?.id} timeFormat={settings.timeFormat} />
        <AstroConnector label="Sunset" value={rawTimings?.Sunset || rawTimings?.sunset || rawTimings?.Maghrib || ""} timeFormat={settings.timeFormat} />
        <PrayerCard prayer={cards[3]} active={activePrayerId === cards[3]?.id} upcoming={upcomingPrayerId === cards[3]?.id} timeFormat={settings.timeFormat} />
        <PrayerCard prayer={cards[4]} active={activePrayerId === cards[4]?.id} upcoming={upcomingPrayerId === cards[4]?.id} timeFormat={settings.timeFormat} />
      </section>

      <JumuahCyberPanel settings={settings} timeFormat={settings.timeFormat} isFriday={isFriday} />
      <BottomMarquee text={marqueeText} />
    </main>
  );
}
