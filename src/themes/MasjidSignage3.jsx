import { useMemo } from "react";
import "./MasjidSignage3.css";

const DAILY_PRAYERS = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];

const DISPLAY_NAMES = {
  Fajr: "FAJR",
  Dhuhr: "DHUHR",
  Asr: "ASR",
  Maghrib: "MAGHRIB",
  Isha: "ISHA",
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

function formatTime(value, timeFormat = "12h") {
  const parsed = parseTime(value);
  if (!parsed) return "--:--";

  if (timeFormat === "24h") {
    return `${pad(parsed.hours)}:${pad(parsed.minutes)}`;
  }

  const suffix = parsed.hours >= 12 ? "PM" : "AM";
  const hour = parsed.hours % 12 || 12;
  return `${pad(hour)}:${pad(parsed.minutes)} ${suffix}`;
}

function formatTimeParts(value, timeFormat = "12h") {
  const formatted = formatTime(value, timeFormat);
  if (formatted === "--:--" || timeFormat === "24h") {
    return { primary: formatted, suffix: "" };
  }

  const [primary, suffix] = formatted.split(" ");
  return { primary, suffix: suffix || "" };
}

function formatClock(now, timeFormat = "12h") {
  if (timeFormat === "24h") {
    return {
      time: `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`,
      suffix: "",
    };
  }

  const suffix = now.getHours() >= 12 ? "PM" : "AM";
  const hour = now.getHours() % 12 || 12;

  return {
    time: `${pad(hour)}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`,
    suffix,
  };
}

function formatDateBadges(now, hijriOffsetDays = 0) {
  const gregorian = new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  })
    .format(now)
    .toUpperCase();

  const hijriDate = new Date(now);
  hijriDate.setDate(hijriDate.getDate() + Number(hijriOffsetDays || 0));

  let hijri = "ISLAMIC CALENDAR";
  try {
    const parts = new Intl.DateTimeFormat("en-US-u-ca-islamic-umalqura", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).formatToParts(hijriDate);
    const get = (type) => parts.find((part) => part.type === type)?.value ?? "";
    hijri = `${get("day")} ${get("month")} ${get("year")} HIJRI`.toUpperCase();
  } catch {
    hijri = "ISLAMIC CALENDAR";
  }

  return { gregorian, hijri };
}

function dateAtTime(referenceDate, value, dayOffset = 0) {
  const parsed = parseTime(value);
  if (!parsed) return null;

  const result = new Date(referenceDate);
  result.setDate(result.getDate() + dayOffset);
  result.setHours(parsed.hours, parsed.minutes, 0, 0);
  return result;
}

function buildPrayerRows(prayers) {
  const map = Object.fromEntries(prayers.map((prayer) => [prayer.id, prayer]));

  return DAILY_PRAYERS.map((id) => ({
    id,
    name: DISPLAY_NAMES[id],
    adhan: map[id]?.adhanTime || map[id]?.time || "",
    iqamah: map[id]?.iqamahTime || "",
  }));
}

function getActivePrayerId(now, rows) {
  const events = rows
    .map((row) => ({ id: row.id, minutes: timeToMinutes(row.adhan) }))
    .filter((event) => Number.isFinite(event.minutes))
    .sort((a, b) => a.minutes - b.minutes);

  const current = now.getHours() * 60 + now.getMinutes();
  const active = [...events].reverse().find((event) => event.minutes <= current);
  return active?.id || "Isha";
}

function getNextIqamah(now, rows, settings) {
  const events = rows
    .map((row) => ({ id: row.id, name: row.name, time: row.iqamah }))
    .filter((event) => parseTime(event.time));

  if (now.getDay() === 5) {
    events.push({
      id: "Jumuah1",
      name: "JUMU'AH 1",
      time: settings.jumuah.shift1.iqamah,
    });

    if (settings.jumuah.shift2.enabled) {
      events.push({
        id: "Jumuah2",
        name: "JUMU'AH 2",
        time: settings.jumuah.shift2.iqamah,
      });
    }
  }

  const sortedEvents = events
    .map((event) => ({ ...event, target: dateAtTime(now, event.time) }))
    .filter((event) => event.target)
    .sort((a, b) => a.target.getTime() - b.target.getTime());

  let nextEvent = sortedEvents.find((event) => event.target.getTime() > now.getTime());

  if (!nextEvent) {
    const fajr = rows.find((row) => row.id === "Fajr");
    const target = dateAtTime(now, fajr?.iqamah, 1);
    nextEvent = target
      ? { id: "Fajr", name: "FAJR", time: fajr.iqamah, target }
      : null;
  }

  if (!nextEvent) {
    return { name: "NEXT IQAMAH", countdown: "--:--:--" };
  }

  const remainingSeconds = Math.max(
    0,
    Math.floor((nextEvent.target.getTime() - now.getTime()) / 1000),
  );
  const hours = Math.floor(remainingSeconds / 3600);
  const minutes = Math.floor((remainingSeconds % 3600) / 60);
  const seconds = remainingSeconds % 60;

  return {
    name: nextEvent.name,
    countdown: `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`,
  };
}

function FiligreeLine({ compact = false }) {
  return (
    <div
      className={`flex w-full items-center justify-center ${
        compact ? "gap-[0.28vw]" : "gap-[0.46vw]"
      }`}
      aria-hidden="true"
    >
      <span className="h-px flex-1 bg-gradient-to-r from-transparent via-[#e5d3b3]/70 to-[#e5d3b3]" />
      <svg
        viewBox="0 0 36 14"
        className={compact ? "h-[0.52vw] w-[1.55vw]" : "h-[0.72vw] w-[2.2vw]"}
      >
        <path
          d="M2 7c5 0 5-5 10-5 3 0 4 2 6 5 2-3 3-5 6-5 5 0 5 5 10 5-5 0-5 5-10 5-3 0-4-2-6-5-2 3-3 5-6 5-5 0-5-5-10-5Z"
          fill="none"
          stroke="#e5d3b3"
          strokeWidth="1.25"
        />
        <circle cx="18" cy="7" r="1.5" fill="#e5d3b3" />
      </svg>
      <span className="h-px flex-1 bg-gradient-to-l from-transparent via-[#e5d3b3]/70 to-[#e5d3b3]" />
    </div>
  );
}

function BackgroundArchway() {
  return (
    <svg
      viewBox="0 0 820 760"
      className="pointer-events-none absolute left-1/2 top-[7.5%] z-[1] h-[68%] w-[56%] -translate-x-1/2 opacity-[0.075]"
      aria-hidden="true"
    >
      <g fill="none" stroke="#E5D3B3" strokeWidth="3">
        <path d="M96 742V350C96 190 220 58 410 18c190 40 314 172 314 332v392" />
        <path d="M142 742V365c0-133 101-245 268-284 167 39 268 151 268 284v377" />
        <path d="M190 742V385c0-105 79-195 220-233 141 38 220 128 220 233v357" />
        <path d="M410 18v108M383 88h54M364 113h92" />
        <path d="M250 742V430c0-71 56-137 160-171 104 34 160 100 160 171v312" />
      </g>
      <g fill="none" stroke="#E5D3B3" strokeWidth="1.4" opacity="0.7">
        {Array.from({ length: 10 }, (_, index) => (
          <path
            key={index}
            d="M410 140c52 58 87 109 108 153-41-11-77-13-108-6-31-7-67-5-108 6 21-44 56-95 108-153Z"
            transform={`rotate(${index * 36} 410 287)`}
          />
        ))}
      </g>
    </svg>
  );
}

function SettingsButton({ onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="ms3-settings-button ml-[0.7vw] flex h-[2.25vw] w-[2.25vw] min-h-8 min-w-8 shrink-0 items-center justify-center rounded-full text-[#f8f2e8] transition focus:outline-none focus:ring-2 focus:ring-[#E5D3B3]"
      aria-label="Open settings"
      title="Open settings"
    >
      <svg
        viewBox="0 0 24 24"
        className="h-[62%] w-[62%]"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      >
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-2.12 2.12-.06-.06a1.7 1.7 0 0 0-1.88-.34 1.7 1.7 0 0 0-1.03 1.55V20h-3v-.09a1.7 1.7 0 0 0-1.03-1.55 1.7 1.7 0 0 0-1.88.34l-.06.06-2.12-2.12.06-.06A1.7 1.7 0 0 0 7 15a1.7 1.7 0 0 0-1.55-1.03H5v-3h.09A1.7 1.7 0 0 0 6.64 9.9 1.7 1.7 0 0 0 6.3 8.02l-.06-.06 2.12-2.12.06.06a1.7 1.7 0 0 0 1.88.34A1.7 1.7 0 0 0 11.33 4.7V4h3v.09a1.7 1.7 0 0 0 1.03 1.55 1.7 1.7 0 0 0 1.88-.34l.06-.06 2.12 2.12-.06.06a1.7 1.7 0 0 0-.34 1.88A1.7 1.7 0 0 0 20.57 11H21v3h-.09A1.7 1.7 0 0 0 19.4 15Z" />
      </svg>
    </button>
  );
}

function InfoCapsule({ label, value, align = "left", children }) {
  return (
    <div className="ms3-info-capsule flex min-h-10 items-center gap-[0.7vw] px-[1vw] py-[0.5vw]">
      <div className={`min-w-0 flex-1 ${align === "center" ? "text-center" : "text-left"}`}>
        {label ? (
          <p className="ms3-sans text-[clamp(0.42rem,0.56vw,0.68rem)] font-bold uppercase tracking-[0.18em] text-[#E5D3B3]/65">
            {label}
          </p>
        ) : null}
        <p className="ms3-sans truncate text-[clamp(0.58rem,0.8vw,0.96rem)] font-extrabold tracking-[0.03em] text-[#fffaf1]/90">
          {value}
        </p>
      </div>
      {children}
    </div>
  );
}

function PrayerArchCard({ prayer, active, timeFormat }) {
  const adhan = formatTimeParts(prayer.adhan, timeFormat);
  const iqamah = formatTimeParts(prayer.iqamah, timeFormat);

  const TimeBlock = ({ label, value, emphasis = false }) => (
    <div className="relative z-10 text-center">
      <p className="ms3-sans text-[clamp(0.36rem,0.49vw,0.6rem)] font-bold uppercase tracking-[0.18em] text-[#f8f2e8]/55">
        {label}
      </p>
      <p
        className={`ms3-sans mt-[0.2vw] flex items-baseline justify-center whitespace-nowrap font-extrabold leading-none tracking-[-0.035em] ${
          emphasis ? "text-[#fffdf7]" : "text-[#fffaf1]/92"
        }`}
      >
        <span className="text-[clamp(1.25rem,2.05vw,2.55rem)]">{value.primary}</span>
        {value.suffix ? (
          <span className="ml-[0.28vw] text-[clamp(0.38rem,0.55vw,0.68rem)] tracking-[0.06em] text-[#E5D3B3]/90">
            {value.suffix}
          </span>
        ) : null}
      </p>
    </div>
  );

  return (
    <article
      className={`ms3-prayer-arch ${active ? "ms3-prayer-arch--active" : ""}`}
      aria-label={`${prayer.name}: Adhan ${formatTime(prayer.adhan, timeFormat)}, Iqamah ${formatTime(prayer.iqamah, timeFormat)}`}
    >
      <div className="ms3-prayer-arch__frame">
        <div className="ms3-prayer-arch__inner relative flex h-full flex-col items-center justify-between overflow-hidden px-[10%] pb-[7%] pt-[12%] text-center">
          <div className="ms3-arch-glass pointer-events-none absolute inset-0" aria-hidden="true" />
          <div className="ms3-arch-motif pointer-events-none absolute inset-x-[12%] top-[7%] h-[15%]" aria-hidden="true" />

          {active ? (
            <span className="ms3-current-badge absolute left-1/2 top-[4.5%] z-20 -translate-x-1/2 whitespace-nowrap px-[0.72vw] py-[0.18vw] text-[clamp(0.34rem,0.46vw,0.56rem)] font-extrabold uppercase tracking-[0.2em]">
              Current Prayer
            </span>
          ) : null}

          <div className="relative z-10 mt-[8%] w-full">
            <TimeBlock label="Adhan" value={adhan} />
          </div>

          <div className="relative z-10 w-[78%]">
            <FiligreeLine compact />
          </div>

          <h3
            className={`ms3-serif relative z-10 text-[clamp(0.95rem,1.45vw,1.78rem)] font-semibold tracking-[0.08em] ${
              active ? "text-[#f3dfb8]" : "text-[#fff8ea]/90"
            }`}
          >
            {prayer.name}
          </h3>

          <div className="relative z-10 w-[78%]">
            <FiligreeLine compact />
          </div>

          <div className="relative z-10 w-full">
            <TimeBlock label="Iqamah" value={iqamah} emphasis />
          </div>
        </div>
      </div>
    </article>
  );
}

function JumuahPanel({ settings }) {
  const shifts = [
    {
      id: "shift1",
      label: "Jumu'ah 1",
      khutbah: settings.jumuah.shift1.khutbah,
      iqamah: settings.jumuah.shift1.iqamah,
    },
  ];

  if (settings.jumuah.shift2.enabled) {
    shifts.push({
      id: "shift2",
      label: "Jumu'ah 2",
      khutbah: settings.jumuah.shift2.khutbah,
      iqamah: settings.jumuah.shift2.iqamah,
    });
  }

  return (
    <section className="ms3-jumuah-panel absolute left-1/2 top-[58.6%] z-20 w-[62%] -translate-x-1/2">
      <div className="ms3-jumuah-arch relative overflow-hidden px-[2.2vw] pb-[0.92vw] pt-[0.82vw]">
        <div className="ms3-jumuah-pattern pointer-events-none absolute inset-0" aria-hidden="true" />
        <header className="relative z-10 flex items-center justify-center gap-[1vw]">
          <span className="h-px w-[8vw] bg-gradient-to-r from-transparent to-[#E5D3B3]/70" />
          <div className="text-center">
            <p className="ms3-serif text-[clamp(0.9rem,1.35vw,1.68rem)] font-semibold tracking-[0.12em] text-[#f4e7ce]">
              Jumu'ah
            </p>
            <p className="ms3-sans mt-[0.06vw] text-[clamp(0.34rem,0.46vw,0.56rem)] font-bold uppercase tracking-[0.24em] text-[#f8f2e8]/50">
              Friday Prayer Schedule
            </p>
          </div>
          <span className="h-px w-[8vw] bg-gradient-to-l from-transparent to-[#E5D3B3]/70" />
        </header>

        <div
          className={`relative z-10 mt-[0.68vw] grid gap-[0.9vw] ${
            shifts.length === 2 ? "grid-cols-2" : "grid-cols-1 px-[24%]"
          }`}
        >
          {shifts.map((shift) => (
            <article key={shift.id} className="ms3-jumuah-service grid grid-cols-[0.7fr_1fr_1fr] items-center gap-[0.72vw] px-[0.9vw] py-[0.62vw]">
              <h4 className="ms3-serif text-[clamp(0.7rem,0.96vw,1.18rem)] font-semibold tracking-[0.06em] text-[#fff7e8]">
                {shift.label}
              </h4>
              <div className="border-l border-[#E5D3B3]/20 pl-[0.8vw]">
                <p className="ms3-sans text-[clamp(0.32rem,0.43vw,0.52rem)] font-bold uppercase tracking-[0.18em] text-[#f8f2e8]/50">
                  Khutbah
                </p>
                <p className="ms3-sans mt-[0.08vw] whitespace-nowrap text-[clamp(0.76rem,1.05vw,1.28rem)] font-extrabold text-[#fffaf1]/92">
                  {formatTime(shift.khutbah, settings.timeFormat)}
                </p>
              </div>
              <div className="border-l border-[#E5D3B3]/20 pl-[0.8vw]">
                <p className="ms3-sans text-[clamp(0.32rem,0.43vw,0.52rem)] font-bold uppercase tracking-[0.18em] text-[#f8f2e8]/50">
                  Iqamah
                </p>
                <p className="ms3-sans mt-[0.08vw] whitespace-nowrap text-[clamp(0.76rem,1.05vw,1.28rem)] font-extrabold text-[#f3dfb8]">
                  {formatTime(shift.iqamah, settings.timeFormat)}
                </p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function TimeDock({ now, settings, nextIqamah }) {
  const clock = formatClock(now, settings.timeFormat);

  return (
    <section className="ms3-time-dock absolute inset-x-0 bottom-[5.4%] z-30 h-[18.8%]">
      <div className="ms3-mashrabiya-band pointer-events-none absolute inset-x-0 top-0 h-[0.5rem]" aria-hidden="true" />
      <div className="relative z-10 grid h-full grid-cols-[1.25fr_1px_0.75fr] items-center gap-[3.6vw] px-[5.2%]">
        <div className="text-center">
          <p className="ms3-sans flex items-center justify-center gap-[0.7vw] text-[clamp(0.4rem,0.56vw,0.68rem)] font-bold uppercase tracking-[0.26em] text-[#E5D3B3]/70">
            <span className="h-px w-[5vw] bg-gradient-to-r from-transparent to-[#E5D3B3]/55" />
            Current Time
            <span className="h-px w-[5vw] bg-gradient-to-l from-transparent to-[#E5D3B3]/55" />
          </p>
          <p className="ms3-sans mt-[0.35vw] flex items-baseline justify-center whitespace-nowrap font-extrabold leading-none tracking-[-0.04em] text-[#fffaf1]">
            <span className="text-[clamp(2rem,3.8vw,4.7rem)]">{clock.time}</span>
            {clock.suffix ? (
              <span className="ml-[0.55vw] text-[clamp(0.65rem,1vw,1.25rem)] tracking-[0.08em] text-[#E5D3B3]">
                {clock.suffix}
              </span>
            ) : null}
          </p>
        </div>

        <div className="ms3-dock-divider h-[66%] w-px" aria-hidden="true" />

        <div className="ms3-next-iqamah-card px-[2vw] py-[0.8vw] text-center">
          <p className="ms3-sans text-[clamp(0.4rem,0.55vw,0.66rem)] font-bold uppercase tracking-[0.2em] text-[#E5D3B3]/70">
            Next Iqamah In
          </p>
          <p className="ms3-sans mt-[0.18vw] whitespace-nowrap text-[clamp(1.1rem,2vw,2.45rem)] font-extrabold tracking-[0.08em] text-[#fffaf1]">
            {nextIqamah.countdown}
          </p>
          <p className="ms3-serif mt-[0.2vw] text-[clamp(0.52rem,0.72vw,0.88rem)] font-semibold tracking-[0.1em] text-[#f3dfb8]">
            {nextIqamah.name}
          </p>
        </div>
      </div>
    </section>
  );
}

function Branding() {
  return (
    <div className="absolute bottom-[1.12%] right-[1.8%] z-50 flex items-center gap-[0.55vw] text-white">
      <div className="ms3-brand-mark flex h-[1.8vw] w-[1.8vw] min-h-6 min-w-6 items-center justify-center rounded-full">
        <svg
          viewBox="0 0 32 32"
          className="h-[70%] w-[70%]"
          fill="none"
          stroke="#E5D3B3"
          strokeWidth="1.7"
          aria-hidden="true"
        >
          <path d="M5 26h22M8 26V15l8-7 8 7v11M12 26v-8h8v8M16 8V4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M14.3 4.8a3.2 3.2 0 0 0 3.5 0 2.8 2.8 0 1 1-3.5 0Z" fill="#E5D3B3" stroke="none" />
        </svg>
      </div>
      <span className="ms3-sans text-[clamp(0.46rem,0.68vw,0.82rem)] font-extrabold tracking-[0.04em] text-[#fff8ed]">
        MasjidSinage.com
      </span>
    </div>
  );
}

export default function MasjidSignage3({
  now,
  settings,
  prayers,
  rawTimings,
  prayerState,
  onOpenSettings,
}) {
  const rows = useMemo(() => buildPrayerRows(prayers), [prayers]);
  const activePrayerId = useMemo(() => getActivePrayerId(now, rows), [now, rows]);
  const nextIqamah = useMemo(
    () => getNextIqamah(now, rows, settings),
    [now, rows, settings],
  );
  const dateBadges = useMemo(
    () => formatDateBadges(now, settings.hijriOffsetDays),
    [now.toDateString(), settings.hijriOffsetDays],
  );

  const sunrise = formatTime(rawTimings?.Sunrise, settings.timeFormat);
  const sunset = formatTime(rawTimings?.Sunset || rawTimings?.Maghrib, settings.timeFormat);

  return (
    <main className="ms3-root absolute inset-0 overflow-hidden text-white">
      <div className="ms3-damask-pattern absolute inset-0" aria-hidden="true" />
      <BackgroundArchway />

      <header className="absolute inset-x-[1.6%] top-[1.7%] z-40 grid grid-cols-[20%_1fr_22%] items-start gap-[2vw]">
        <div className="space-y-[0.55vw]">
          <InfoCapsule label="Sunrise" value={sunrise} />
          <InfoCapsule label="Sunset" value={sunset} />
        </div>

        <div className="pt-[0.15vw] text-center">
          <div className="mx-auto flex w-[23vw] items-center gap-[0.6vw]">
            <span className="h-px flex-1 bg-gradient-to-r from-transparent to-[#E5D3B3]/75" />
            <span className="h-[0.38vw] w-[0.38vw] rotate-45 border border-[#E5D3B3]/80" />
            <span className="h-px flex-1 bg-gradient-to-l from-transparent to-[#E5D3B3]/75" />
          </div>
          <h1 className="ms3-serif mt-[0.22vw] text-[clamp(0.82rem,1.24vw,1.5rem)] font-semibold tracking-[0.18em] text-[#f2e4cc]">
            Daily Prayer Schedule
          </h1>
          <p className="ms3-sans mt-[0.1vw] text-[clamp(0.34rem,0.46vw,0.56rem)] font-bold uppercase tracking-[0.24em] text-[#fffaf1]/42">
            {settings.mosqueName}
          </p>
        </div>

        <div className="space-y-[0.55vw]">
          <InfoCapsule value={dateBadges.gregorian} align="center">
            <SettingsButton onClick={onOpenSettings} />
          </InfoCapsule>
          <InfoCapsule value={dateBadges.hijri} align="center" />
        </div>
      </header>

      <section
        className="absolute inset-x-[2.4%] top-[16.5%] z-20 grid h-[39.5%] grid-cols-5 items-end gap-[1.15vw]"
        aria-label="Daily prayer schedule"
      >
        {rows.map((prayer) => (
          <PrayerArchCard
            key={prayer.id}
            prayer={prayer}
            active={prayer.id === activePrayerId}
            timeFormat={settings.timeFormat}
          />
        ))}
      </section>

      <JumuahPanel settings={settings} />
      <TimeDock now={now} settings={settings} nextIqamah={nextIqamah} />

      <footer className="ms3-footer absolute inset-x-0 bottom-0 z-40 h-[5.4%]">
        <div className="absolute inset-y-0 left-[1.8%] flex max-w-[58%] items-center gap-[1.2vw]">
          <div
            className={`ms3-sync-pill flex items-center gap-2 px-3 py-1 text-[clamp(0.38rem,0.52vw,0.62rem)] font-bold ${
              prayerState.error ? "ms3-sync-pill--error" : ""
            }`}
            title={prayerState.error || prayerState.resolvedAddress}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                prayerState.loading
                  ? "animate-pulse bg-[#E5D3B3]"
                  : prayerState.error
                    ? "bg-amber-300"
                    : "bg-emerald-200"
              }`}
            />
            <span>
              {prayerState.loading
                ? "Updating prayer times"
                : prayerState.source === "live"
                  ? "Prayer times synced"
                  : prayerState.source === "cache"
                    ? "Cached prayer times"
                    : "Sync unavailable"}
            </span>
          </div>
          <p className="ms3-sans truncate text-[clamp(0.42rem,0.62vw,0.74rem)] font-semibold tracking-[0.03em] text-[#fffaf1]/62">
            {settings.mosqueAddress}
          </p>
        </div>
        <Branding />
      </footer>
    </main>
  );
}
