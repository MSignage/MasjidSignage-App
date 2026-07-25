import { useEffect, useMemo, useState } from "react";
import mosqueBackground from "../assets/mosque-sunrise.jpg";
import "./DynamicSliderPanel.css";

const LABELS = {
  Fajr: "Fajr",
  Dhuhr: "Duhur",
  Asr: "Asr",
  Maghrib: "Maghrib",
  Isha: "Isha",
};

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

function format24(value) {
  const parsed = parseTime(value);
  return parsed ? `${pad(parsed.hours)}:${pad(parsed.minutes)}` : "--:--";
}

function format12(value) {
  const parsed = parseTime(value);
  if (!parsed) return "--:--";
  const suffix = parsed.hours >= 12 ? "PM" : "AM";
  return `${pad(parsed.hours % 12 || 12)}:${pad(parsed.minutes)} ${suffix}`;
}

function format12Parts(value) {
  const parsed = parseTime(value);
  if (!parsed) return { time: "--:--", suffix: "" };
  return {
    time: `${pad(parsed.hours % 12 || 12)}:${pad(parsed.minutes)}`,
    suffix: parsed.hours >= 12 ? "PM" : "AM",
  };
}

function formatConfigured(value, timeFormat) {
  return timeFormat === "24h" ? format24(value) : format12(value);
}

function dateMetadata(now, hijriOffsetDays = 0) {
  const gregorianParts = new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).formatToParts(now);
  const readGregorian = (type) =>
    gregorianParts.find((part) => part.type === type)?.value ?? "";

  const hijriDate = new Date(now);
  hijriDate.setDate(hijriDate.getDate() + Number(hijriOffsetDays || 0));

  let hijri = "Islamic Calendar";
  try {
    const hijriParts = new Intl.DateTimeFormat("en-US-u-ca-islamic-umalqura", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).formatToParts(hijriDate);
    const readHijri = (type) =>
      hijriParts.find((part) => part.type === type)?.value ?? "";
    hijri = `${readHijri("day")} ${readHijri("month")} ${readHijri("year")}H`;
  } catch {
    hijri = "Islamic Calendar";
  }

  return {
    weekday: readGregorian("weekday"),
    gregorian: `${readGregorian("day")} ${readGregorian("month")} ${readGregorian("year")}`,
    hijri,
  };
}

function buildSidebarRows(prayers) {
  const prayerMap = Object.fromEntries(prayers.map((prayer) => [prayer.id, prayer]));

  return [
    { id: "Fajr", label: LABELS.Fajr, time: prayerMap.Fajr?.adhanTime || prayerMap.Fajr?.time || "" },
    { id: "Dhuhr", label: LABELS.Dhuhr, time: prayerMap.Dhuhr?.adhanTime || prayerMap.Dhuhr?.time || "" },
    { id: "Asr", label: LABELS.Asr, time: prayerMap.Asr?.adhanTime || prayerMap.Asr?.time || "" },
    { id: "Maghrib", label: LABELS.Maghrib, time: prayerMap.Maghrib?.adhanTime || prayerMap.Maghrib?.time || "" },
    { id: "Isha", label: LABELS.Isha, time: prayerMap.Isha?.adhanTime || prayerMap.Isha?.time || "" },
  ];
}

function getActiveRow(now, rows) {
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const validRows = rows
    .map((row) => ({ ...row, minutes: timeToMinutes(row.time) }))
    .filter((row) => Number.isFinite(row.minutes))
    .sort((a, b) => a.minutes - b.minutes);

  return [...validRows].reverse().find((row) => row.minutes <= currentMinutes)?.id || validRows.at(-1)?.id;
}

function PrayerIcon({ id }) {
  const common = "h-[clamp(2.2rem,3.2vw,4.2rem)] w-[clamp(2.2rem,3.2vw,4.2rem)]";

  if (id === "Isha") {
    return (
      <svg viewBox="0 0 64 64" className={common} fill="none" aria-hidden="true">
        <path d="M44 47A23 23 0 0 1 25 9a21 21 0 1 0 19 38Z" fill="currentColor" />
      </svg>
    );
  }

  if (id === "Maghrib") {
    return (
      <svg viewBox="0 0 64 64" className={common} fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" aria-hidden="true">
        <circle cx="32" cy="26" r="12" />
        <path d="M32 4v7M12 12l5 5M52 12l-5 5M6 31h8M50 31h8M17 46h30M23 52h18" />
      </svg>
    );
  }

  if (id === "Sunrise") {
    return (
      <svg viewBox="0 0 64 64" className={common} fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" aria-hidden="true">
        <path d="M12 43h40M18 51h28" />
        <path d="M20 39a12 12 0 0 1 24 0" />
        <path d="M32 7v9M12 18l7 7M52 18l-7 7M6 36h8M50 36h8" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 64 64" className={common} fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" aria-hidden="true">
      <circle cx="32" cy="31" r="12" />
      <path d="M32 5v9M32 48v10M6 31h9M49 31h9M13 12l7 7M44 43l7 7M51 12l-7 7M20 43l-7 7" />
    </svg>
  );
}

function AnalogClock({ now }) {
  const hourAngle = (now.getHours() % 12) * 30 + now.getMinutes() * 0.5;
  const minuteAngle = now.getMinutes() * 6 + now.getSeconds() * 0.1;
  const secondAngle = now.getSeconds() * 6;

  return (
    <div className="dsp-clock" aria-label="Live analog clock">
      <div className="dsp-clock-inner">
        {Array.from({ length: 60 }, (_, index) => (
          <span
            key={index}
            className="dsp-tick-wrap"
            style={{ transform: `translateX(-50%) rotate(${index * 6}deg)` }}
          >
            <span className={index % 5 === 0 ? "dsp-tick dsp-tick-hour" : "dsp-tick"} />
          </span>
        ))}

        {Array.from({ length: 12 }, (_, index) => {
          const number = index + 1;
          const angle = (number * 30 - 90) * (Math.PI / 180);
          const x = 50 + Math.cos(angle) * 37;
          const y = 50 + Math.sin(angle) * 37;
          return (
            <span key={number} className="dsp-clock-number" style={{ left: `${x}%`, top: `${y}%` }}>
              {number}
            </span>
          );
        })}

        <div className="dsp-clock-brand">
          <strong>MasjidSinage</strong>
          <span>DIGITAL DISPLAY</span>
        </div>

        <span className="dsp-hand dsp-hour-hand" style={{ transform: `translateX(-50%) rotate(${hourAngle}deg)` }} />
        <span className="dsp-hand dsp-minute-hand" style={{ transform: `translateX(-50%) rotate(${minuteAngle}deg)` }} />
        <span className="dsp-hand dsp-second-hand" style={{ transform: `translateX(-50%) rotate(${secondAngle}deg)` }} />
        <span className="dsp-clock-pin" />
      </div>
    </div>
  );
}

function ImageCarousel({
  images,
  intervalSeconds,
  transitionSeconds,
  fallbackTitle,
  fallbackDescription,
}) {
  const slides = images.length
    ? images
    : [
        {
          id: "fallback-mosque",
          src: mosqueBackground,
          name: "Mosque sunrise",
          title: fallbackTitle,
          description: fallbackDescription,
        },
      ];
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    setActiveIndex((current) => Math.min(current, slides.length - 1));
  }, [slides.length]);

  useEffect(() => {
    if (slides.length <= 1) return undefined;
    const interval = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % slides.length);
    }, Math.max(3, Number(intervalSeconds || 10)) * 1000);
    return () => window.clearInterval(interval);
  }, [intervalSeconds, slides.length]);

  const activeSlide = slides[activeIndex] || slides[0];
  const title = String(activeSlide?.title || activeSlide?.name || "").trim();
  const description = String(activeSlide?.description || "").trim();

  return (
    <div className="dsp-slider" aria-roledescription="carousel">
      {slides.map((image, index) => (
        <img
          key={image.id || `${image.src}-${index}`}
          src={image.src}
          alt={image.name || image.title || `Mosque slide ${index + 1}`}
          className={index === activeIndex ? "dsp-slide dsp-slide-active" : "dsp-slide"}
          style={{ transitionDuration: `${Math.max(0.4, Number(transitionSeconds || 1.2))}s` }}
        />
      ))}
      <div className="dsp-slider-shade" aria-hidden="true" />

      {title || description ? (
        <div key={activeSlide?.id || activeIndex} className="dsp-slide-caption" aria-live="polite">
          <span className="dsp-slide-caption-kicker">Community Spotlight</span>
          {title ? <h2>{title}</h2> : null}
          {description ? <p>{description}</p> : null}
        </div>
      ) : null}

      {slides.length > 1 ? (
        <div className="dsp-slide-dots" aria-hidden="true">
          {slides.map((slide, index) => (
            <span key={slide.id || index} className={index === activeIndex ? "is-active" : ""} />
          ))}
        </div>
      ) : null}
    </div>
  );
}

function JumuahFooter({ settings }) {
  const shifts = [
    { id: "shift1", label: "Jumu'ah 1", ...settings.jumuah.shift1 },
  ];
  if (settings.jumuah.shift2.enabled) {
    shifts.push({ id: "shift2", label: "Jumu'ah 2", ...settings.jumuah.shift2 });
  }

  return (
    <section className="dsp-jumuah-footer" aria-label="Friday prayer schedule">
      <div className="dsp-jumuah-title">
        <span>Friday Prayer</span>
        <strong>Jumu'ah Schedule</strong>
        <i aria-hidden="true" />
      </div>

      <div className={shifts.length === 2 ? "dsp-jumuah-grid" : "dsp-jumuah-grid is-single"}>
        {shifts.map((shift, index) => (
          <article key={shift.id} className="dsp-jumuah-session">
            <div className="dsp-jumuah-session-heading">
              <span>{String(index + 1).padStart(2, "0")}</span>
              <h3>{shift.label}</h3>
            </div>
            <div className="dsp-jumuah-times">
              <div className="dsp-jumuah-detail">
                <span>Khutbah</span>
                <strong>{format12(shift.khutbah)}</strong>
              </div>
              <div className="dsp-jumuah-detail is-iqamah">
                <span>Iqamah</span>
                <strong>{format12(shift.iqamah)}</strong>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function CountdownBadge({ nextPrayer }) {
  return (
    <section className="dsp-countdown" aria-live="polite" aria-label="Upcoming prayer countdown">
      <span className="dsp-countdown-icon">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <circle cx="12" cy="12" r="8.4" />
          <path d="M12 6.5v6l4 2.2" />
          <path d="M7.2 3.8 5.7 2.3M16.8 3.8l1.5-1.5" />
        </svg>
      </span>
      <span className="dsp-countdown-copy">
        <small>Upcoming Prayer</small>
        <span className="dsp-countdown-name">{nextPrayer.prayer?.name || "Next prayer"}</span>
      </span>
      <span className="dsp-countdown-separator" aria-hidden="true" />
      <strong>{nextPrayer.countdown || "--:--:--"}</strong>
    </section>
  );
}

function Header({ settings, now, onOpenSettings }) {
  const metadata = useMemo(
    () => dateMetadata(now, settings.hijriOffsetDays),
    [now.toDateString(), settings.hijriOffsetDays],
  );

  return (
    <>
      <header className="dsp-header">
        <div className="dsp-header-copy">
          <h1><span>Masjid</span> {settings.mosqueName.replace(/^Masjid\s*/i, "")}</h1>
          <p>{settings.mosqueAddress}{settings.mosquePhone ? ` · ${settings.mosquePhone}` : ""}</p>
        </div>
        <div className="dsp-header-logo">
          {settings.logoDataUrl ? (
            <img src={settings.logoDataUrl} alt={`${settings.mosqueName} logo`} />
          ) : (
            <svg viewBox="0 0 80 80" fill="none" aria-hidden="true">
              <path d="M13 69h54M20 69V38l20-20 20 20v31M31 69V49h18v20M40 18V9" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M34 10a9 9 0 0 0 11 0 8 8 0 1 1-11 0Z" fill="currentColor" />
            </svg>
          )}
        </div>
        <button type="button" onClick={onOpenSettings} className="dsp-settings-button" aria-label="Open settings">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-2.12 2.12-.06-.06a1.7 1.7 0 0 0-1.88-.34A1.7 1.7 0 0 0 14.7 20v.1h-3V20a1.7 1.7 0 0 0-1.04-1.55 1.7 1.7 0 0 0-1.88.34l-.06.06-2.12-2.12.06-.06A1.7 1.7 0 0 0 7 15a1.7 1.7 0 0 0-1.55-1.03H5v-3h.45A1.7 1.7 0 0 0 7 9.9a1.7 1.7 0 0 0-.34-1.88l-.06-.06 2.12-2.12.06.06a1.7 1.7 0 0 0 1.88.34A1.7 1.7 0 0 0 11.7 4.7V4.6h3v.1a1.7 1.7 0 0 0 1.04 1.55 1.7 1.7 0 0 0 1.88-.34l.06-.06 2.12 2.12-.06.06a1.7 1.7 0 0 0-.34 1.88A1.7 1.7 0 0 0 20.95 11H21v3h-.05A1.7 1.7 0 0 0 19.4 15Z" />
          </svg>
        </button>
      </header>
      <div className="dsp-date-strip">
        <span className="dsp-live-dot" />
        <strong>{metadata.weekday}</strong>
        <span>{metadata.gregorian} / {metadata.hijri}</span>
      </div>
    </>
  );
}

export default function DynamicSliderPanel({
  now,
  settings,
  prayers,
  rawTimings,
  nextPrayer,
  onOpenSettings,
}) {
  const sidebarSide = settings.display.dynamicSliderSidebarSide === "right" ? "right" : "left";
  const rows = useMemo(
    () => buildSidebarRows(prayers),
    [prayers],
  );
  const activeRowId = useMemo(() => getActiveRow(now, rows), [now, rows]);

  return (
    <div className={`dsp-root dsp-sidebar-${sidebarSide}`}>
      <div className="dsp-media">
        <ImageCarousel
          images={settings.dynamicSlider.images}
          intervalSeconds={settings.dynamicSlider.intervalSeconds}
          transitionSeconds={settings.dynamicSlider.transitionSeconds}
          fallbackTitle={`Welcome to ${settings.mosqueName}`}
          fallbackDescription={settings.mosqueAddress}
        />
      </div>

      <Header settings={settings} now={now} onOpenSettings={onOpenSettings} />
      <CountdownBadge nextPrayer={nextPrayer} />
      <JumuahFooter settings={settings} />

      <aside className="dsp-sidebar" aria-label="Prayer times">
        <div className="dsp-sidebar-pattern" aria-hidden="true" />
        <div className="dsp-prayer-list">
          {rows.map((row) => {
            const active = row.id === activeRowId;
            return (
              <article key={row.id} className={active ? "dsp-prayer-row is-active" : "dsp-prayer-row"}>
                <div className="dsp-prayer-icon"><PrayerIcon id={row.id} /></div>
                <div className="dsp-prayer-copy">
                  <h2>{row.label}</h2>
                  {(() => {
                    const displayTime = format12Parts(row.time);
                    return (
                      <p>
                        <span>{displayTime.time}</span>
                        {displayTime.suffix ? <small>{displayTime.suffix}</small> : null}
                      </p>
                    );
                  })()}
                </div>
              </article>
            );
          })}
        </div>
      </aside>

      <div className="dsp-clock-position"><AnalogClock now={now} /></div>
    </div>
  );
}
