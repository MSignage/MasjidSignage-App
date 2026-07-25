import { useMemo } from "react";

const DISPLAY_NAMES = {
  Fajr: "Fajar",
  Dhuhr: "Zuhar",
  Asr: "Asar",
  Maghrib: "Maghrib",
  Isha: "Isha",
  Jumuah: "Jumu'ah",
};

const DAILY_IDS = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];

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

function minutesToTime(totalMinutes) {
  const normalized = ((Number(totalMinutes) % 1440) + 1440) % 1440;
  return `${pad(Math.floor(normalized / 60))}:${pad(normalized % 60)}`;
}

function addMinutes(value, amount) {
  const minutes = timeToMinutes(value);
  return Number.isFinite(minutes) ? minutesToTime(minutes + amount) : "";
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
      time: `${pad(now.getHours())}:${pad(now.getMinutes())}`,
      suffix: "",
      seconds: pad(now.getSeconds()),
    };
  }

  const suffix = now.getHours() >= 12 ? "PM" : "AM";
  const hour = now.getHours() % 12 || 12;
  return {
    time: `${pad(hour)}:${pad(now.getMinutes())}`,
    suffix,
    seconds: pad(now.getSeconds()),
  };
}

function formatDate(now, hijriOffsetDays = 0) {
  const gregorian = new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(now);

  const hijriDate = new Date(now);
  hijriDate.setDate(hijriDate.getDate() + Number(hijriOffsetDays || 0));

  let hijri = "Islamic Calendar";
  try {
    const parts = new Intl.DateTimeFormat("en-US-u-ca-islamic-umalqura", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).formatToParts(hijriDate);
    const get = (type) => parts.find((part) => part.type === type)?.value ?? "";
    hijri = `${get("day")} ${get("month")} ${get("year")}`;
  } catch {
    hijri = "Islamic Calendar";
  }

  return `${gregorian}, ${hijri}`.toUpperCase();
}

function currentMinutes(now) {
  return now.getHours() * 60 + now.getMinutes();
}

function buildSidebarRows(prayers) {
  const prayerMap = Object.fromEntries(prayers.map((prayer) => [prayer.id, prayer]));

  return DAILY_IDS.map((id) => ({
    id,
    label: DISPLAY_NAMES[id],
    adhan: prayerMap[id]?.adhanTime || prayerMap[id]?.time || "",
    iqamah: prayerMap[id]?.iqamahTime || "",
  }));
}

function getActivePrayerId(now, rows) {
  const events = rows
    .map((row) => ({ id: row.id, minutes: timeToMinutes(row.adhan) }))
    .filter((event) => Number.isFinite(event.minutes))
    .sort((a, b) => a.minutes - b.minutes);

  const nowMinutes = currentMinutes(now);
  const latest = [...events].reverse().find((event) => event.minutes <= nowMinutes);
  return latest?.id || "Isha";
}

function PrayerGlyph({ id, active }) {
  const stroke = active ? "#06111c" : id === "Maghrib" || id === "Isha" ? "#21c7ff" : "#ffffff";

  if (id === "Maghrib" || id === "Isha") {
    return (
      <svg viewBox="0 0 64 64" className="h-[3.6vw] w-[3.6vw] min-h-10 min-w-10" aria-hidden="true">
        <path
          d="M44 45C27 48 16 37 19 21c1-6 5-11 10-15-13 3-22 15-22 29 0 16 13 29 29 29 12 0 23-8 27-19-6 1-12 1-19 0Z"
          fill="none"
          stroke={stroke}
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (id === "Jumuah") {
    return (
      <svg viewBox="0 0 64 64" className="h-[3.6vw] w-[3.6vw] min-h-10 min-w-10" aria-hidden="true">
        <path d="M10 53h44M16 53V32l16-12 16 12v21M24 53V37h16v16M32 20V10" fill="none" stroke={stroke} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M28 10a7 7 0 1 0 8 0 6 6 0 1 1-8 0Z" fill={stroke} />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 64 64" className="h-[3.6vw] w-[3.6vw] min-h-10 min-w-10" aria-hidden="true">
      <circle cx="32" cy="32" r="12" fill="none" stroke={stroke} strokeWidth="5" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
        <line
          key={angle}
          x1="32"
          y1="5"
          x2="32"
          y2="13"
          stroke={stroke}
          strokeWidth="5"
          strokeLinecap="round"
          transform={`rotate(${angle} 32 32)`}
        />
      ))}
    </svg>
  );
}

function PrayerRow({ row, active, timeFormat }) {
  const adhan = formatTimeParts(row.adhan, timeFormat);
  const iqamah = formatTimeParts(row.iqamah, timeFormat);

  const TimeValue = ({ value }) => (
    <p className="mt-[0.35vw] flex items-baseline whitespace-nowrap font-['Arial_Narrow',Arial,sans-serif] font-black leading-[0.9] tracking-[-0.055em]">
      <span className="text-[clamp(2rem,4.05vw,5.1rem)]">{value.primary}</span>
      {value.suffix ? (
        <span className="ml-[0.35vw] text-[clamp(0.6rem,1vw,1.2rem)] tracking-normal">
          {value.suffix}
        </span>
      ) : null}
    </p>
  );

  return (
    <div
      className={`relative grid min-h-0 grid-cols-[14%_43%_43%] items-center border-b-2 px-[3.2%] transition-colors duration-500 ${
        active
          ? "border-yellow-200 bg-[#FFD200] text-[#07111d]"
          : "border-sky-200/35 bg-gradient-to-r from-[#03477f]/95 via-[#075da5]/90 to-[#064780]/95 text-white"
      }`}
    >
      <div className="flex justify-center">
        <PrayerGlyph id={row.id} active={active} />
      </div>

      <div className="min-w-0 pl-[7%]">
        <p className="text-[clamp(0.85rem,1.55vw,1.85rem)] font-medium leading-none tracking-tight">
          {row.label}
        </p>
        <TimeValue value={adhan} />
      </div>

      <div className={`min-w-0 border-l-2 pl-[9%] ${active ? "border-slate-950/25" : "border-white/25"}`}>
        <p className="text-[clamp(0.78rem,1.42vw,1.7rem)] font-medium leading-none tracking-tight">
          Iqamah
        </p>
        <TimeValue value={iqamah} />
      </div>
    </div>
  );
}

function MosqueSilhouette() {
  return (
    <svg viewBox="0 0 900 500" className="absolute bottom-8 right-0 h-[57%] w-[88%] opacity-[0.18]" preserveAspectRatio="xMaxYMax meet" aria-hidden="true">
      <g fill="#022c65">
        <path d="M0 455h900v45H0z" />
        <path d="M84 455V320h160v135zM104 320c21-66 99-66 120 0z" />
        <path d="M302 455V248h240v207zM333 248c31-102 147-102 178 0z" />
        <path d="M592 455V300h160v155zM614 300c20-75 94-75 116 0z" />
        <path d="M252 455V104h35v351zM258 104l12-55 11 55z" />
        <path d="M758 455V75h40v380zM765 75l13-62 13 62z" />
        <path d="M42 455V192h27v263zM47 192l9-42 9 42z" />
        <path d="M549 455V164h29v291zM554 164l10-47 9 47z" />
      </g>
    </svg>
  );
}

function DefaultBrandMark() {
  return (
    <svg viewBox="0 0 130 120" className="h-full w-full" aria-hidden="true">
      <path d="M18 99h94M30 99V68l35-27 35 27v31M45 99V72h40v27M65 41V20" fill="none" stroke="#0758a8" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M57 18a12 12 0 1 0 15 0 10 10 0 1 1-15 0Z" fill="#0758a8" />
      <path d="M16 106h98" stroke="#0758a8" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

function BrandLogo({ settings }) {
  return (
    <div className="absolute right-[8%] top-[1.5%] z-20 flex h-[15%] w-[18%] items-center justify-center">
      {settings.logoDataUrl ? (
        <img
          src={settings.logoDataUrl}
          alt={`${settings.mosqueName} logo`}
          className="h-full w-full object-contain drop-shadow-[0_5px_8px_rgba(0,35,80,0.2)]"
        />
      ) : (
        <DefaultBrandMark />
      )}
    </div>
  );
}

function InfoGrid({ settings, rawTimings }) {
  const mode = settings.display.secondaryGridMode;
  const timeFormat = settings.timeFormat;
  const isJumuahMode = mode !== "extra-times";

  const items = mode === "extra-times"
    ? [
        { label: "SUNRISE", time: rawTimings?.Sunrise },
        { label: "ISHRAQ", time: addMinutes(rawTimings?.Sunrise, settings.extraTimes.ishraqOffsetMinutes) },
        { label: "TAHAJJUD", time: rawTimings?.Lastthird || rawTimings?.Midnight },
        { label: "CHASHT", time: addMinutes(rawTimings?.Sunrise, settings.extraTimes.chashtOffsetMinutes) },
      ]
    : [
        { label: "JUMU'AH 1 KHUTBAH", time: settings.jumuah.shift1.khutbah },
        { label: "JUMU'AH 1 IQAMAH", time: settings.jumuah.shift1.iqamah },
        { label: "JUMU'AH 2 KHUTBAH", time: settings.jumuah.shift2.enabled ? settings.jumuah.shift2.khutbah : "" },
        { label: "JUMU'AH 2 IQAMAH", time: settings.jumuah.shift2.enabled ? settings.jumuah.shift2.iqamah : "" },
      ];

  return (
    <div className="absolute left-1/2 top-[60.5%] z-20 flex h-[28%] w-[78%] -translate-x-1/2 flex-col overflow-hidden rounded-[2.15rem] border-[0.22rem] border-sky-100/90 bg-gradient-to-br from-[#063d7d]/95 via-[#0759a5]/95 to-[#022d63]/98 shadow-[0_24px_60px_rgba(0,18,55,0.56)] ring-1 ring-white/25 backdrop-blur-md">
      <div className="relative flex h-[22%] shrink-0 items-center justify-center overflow-hidden border-b border-white/15 bg-white/[0.07] px-5">
        <div className="absolute inset-x-[8%] bottom-0 h-px bg-gradient-to-r from-transparent via-sky-100/70 to-transparent" aria-hidden="true" />
        <div className="flex items-center gap-[0.7vw] rounded-full border border-white/15 bg-black/10 px-[1.2vw] py-[0.35vw] shadow-inner">
          <svg viewBox="0 0 48 48" className="h-[1.55vw] w-[1.55vw] min-h-5 min-w-5 text-[#FFD200]" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
            <path d="M8 38h32M12 38V22l12-9 12 9v16M18 38V26h12v12M24 13V7" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M20 7a5 5 0 1 0 8 0 4 4 0 1 1-8 0Z" fill="currentColor" stroke="none" />
          </svg>
          <span className="text-[clamp(0.65rem,0.95vw,1.1rem)] font-black tracking-[0.17em] text-sky-50">
            {isJumuahMode ? "FRIDAY PRAYER SCHEDULE" : "SUPPLEMENTARY TIMES"}
          </span>
        </div>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-2 grid-rows-2 gap-px bg-white/20">
        {items.map((item, index) => (
          <div
            key={item.label}
            className="group relative flex min-h-0 flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#0a62ad]/95 via-[#07549b]/95 to-[#043e7a]/98 px-4 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
          >
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(82,190,255,0.22),transparent_58%)]" aria-hidden="true" />
            <span className={`absolute left-1/2 top-[10%] h-[0.22rem] w-[18%] -translate-x-1/2 rounded-full ${index % 2 === 0 ? "bg-[#FFD200]" : "bg-sky-300"} shadow-[0_0_14px_rgba(125,211,252,0.45)]`} aria-hidden="true" />
            <p className="relative z-10 max-w-[96%] text-[clamp(0.66rem,1.12vw,1.38rem)] font-black leading-tight tracking-[0.045em] text-white drop-shadow-sm">
              {item.label}
            </p>
            <p className="relative z-10 mt-[0.45vw] whitespace-nowrap font-['Arial_Narrow',Arial,sans-serif] text-[clamp(1.15rem,2.08vw,2.55rem)] font-bold leading-none tracking-tight text-white drop-shadow-[0_3px_8px_rgba(0,20,55,0.45)]">
              {formatTime(item.time, timeFormat)}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

function SettingsControl({ onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="absolute right-5 top-5 z-50 flex h-12 w-12 items-center justify-center rounded-full border border-white/60 bg-[#0758a8]/90 text-white shadow-[0_8px_24px_rgba(0,41,92,0.35)] backdrop-blur transition hover:scale-105 hover:bg-[#064988]"
      aria-label="Open settings"
      title="Open settings"
    >
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-2.12 2.12-.06-.06a1.7 1.7 0 0 0-1.88-.34 1.7 1.7 0 0 0-1.03 1.55V20h-3v-.09a1.7 1.7 0 0 0-1.03-1.55 1.7 1.7 0 0 0-1.88.34l-.06.06-2.12-2.12.06-.06A1.7 1.7 0 0 0 7 15a1.7 1.7 0 0 0-1.55-1.03H5v-3h.09A1.7 1.7 0 0 0 6.64 9.9 1.7 1.7 0 0 0 6.3 8.02l-.06-.06 2.12-2.12.06.06a1.7 1.7 0 0 0 1.88.34A1.7 1.7 0 0 0 11.33 4.7V4h3v.09a1.7 1.7 0 0 0 1.03 1.55 1.7 1.7 0 0 0 1.88-.34l.06-.06 2.12 2.12-.06.06a1.7 1.7 0 0 0-.34 1.88A1.7 1.7 0 0 0 20.57 11H21v3h-.09A1.7 1.7 0 0 0 19.4 15Z" />
      </svg>
    </button>
  );
}

export default function MasjidSignage2({
  now,
  settings,
  prayers,
  rawTimings,
  nextPrayer,
  prayerState,
  onOpenSettings,
}) {
  const rows = useMemo(() => buildSidebarRows(prayers), [prayers]);
  const activePrayerId = useMemo(() => getActivePrayerId(now, rows), [now, rows]);
  const clock = formatClock(now, settings.timeFormat);
  const dateLabel = useMemo(
    () => formatDate(now, settings.hijriOffsetDays),
    [now.toDateString(), settings.hijriOffsetDays],
  );
  const marqueeText = `${settings.slider.marqueeText.trim()}  •  `;
  const marqueeDuration = Math.max(10, 70 - Number(settings.slider.marqueeSpeed || 35));

  return (
    <div className="absolute inset-0 overflow-hidden bg-gradient-to-br from-[#031d3f] via-[#075985] to-[#032a5b] text-white">
      <style>{`
        @keyframes ms2-marquee {
          from { transform: translateX(0); }
          to { transform: translateX(-50%); }
        }
        .ms2-marquee-track {
          animation: ms2-marquee var(--ms2-marquee-duration, 35s) linear infinite;
          will-change: transform;
        }
        @media (prefers-reduced-motion: reduce) {
          .ms2-marquee-track { animation: none !important; }
        }
      `}</style>

      <MosqueSilhouette />

      <aside className="absolute inset-y-0 left-0 z-30 w-[41%] overflow-hidden border-r-[0.22rem] border-white/90 bg-gradient-to-b from-[#002f68] via-[#064f91] to-[#012d63] shadow-[18px_0_50px_rgba(0,25,66,0.38)]">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/25 via-transparent to-black/10" aria-hidden="true" />
        <div className="relative z-10 grid h-[calc(100%_-_3.2rem)] grid-rows-5">
          {rows.map((row) => (
            <PrayerRow
              key={row.id}
              row={row}
              active={row.id === activePrayerId}
              timeFormat={settings.timeFormat}
            />
          ))}
        </div>
      </aside>

      <section className="absolute inset-y-0 right-0 z-10 w-[59%] overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_48%_28%,rgba(29,139,197,0.35),transparent_38%),linear-gradient(135deg,rgba(1,17,45,0.74),rgba(3,63,105,0.62)_52%,rgba(1,28,62,0.86))]" aria-hidden="true" />
        <div className="pointer-events-none absolute inset-y-0 left-0 w-[22%] bg-gradient-to-r from-black/30 to-transparent" aria-hidden="true" />
        <BrandLogo settings={settings} />

        <div className="absolute left-[12%] top-[5.2%] z-30 flex min-w-[43%] items-center justify-center gap-[1vw] rounded-full border border-yellow-100/70 bg-[#FFD200] px-[2.6vw] py-[0.9vw] text-[#07111d] shadow-[0_14px_30px_rgba(0,38,84,0.38)]" aria-live="polite">
          <svg viewBox="0 0 48 48" className="h-[2.55vw] w-[2.55vw] min-h-8 min-w-8" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
            <circle cx="24" cy="27" r="13" />
            <path d="M24 27V18M24 27l7 4M17 6h14M20 6l-4 6M28 6l4 6" strokeLinecap="round" />
          </svg>
          <span className="text-[clamp(0.95rem,1.55vw,1.9rem)] font-semibold">
            {DISPLAY_NAMES[nextPrayer?.prayer?.id] || nextPrayer?.prayer?.name || "Next Prayer"}
          </span>
          <strong className="whitespace-nowrap font-mono text-[clamp(1.05rem,1.85vw,2.3rem)] font-black tracking-tight">
            {String(nextPrayer?.countdown || "--:--:--").replace(/^-/, "")}
          </strong>
        </div>

        <div className="absolute left-[50%] top-[21.2%] z-30 flex h-[4.1vw] min-h-10 w-[56%] -translate-x-1/2 items-center justify-center rounded-2xl border border-white/70 bg-white/90 px-[1.8vw] text-center text-[clamp(0.72rem,1.18vw,1.42rem)] font-bold tracking-[0.045em] text-slate-900 shadow-[0_10px_25px_rgba(0,42,96,0.22)] backdrop-blur-md">
          {dateLabel}
        </div>

        <div className="absolute left-[4%] top-[25.1%] z-20 h-[32.5%] w-[90%] rounded-[2.6rem] border-[0.26rem] border-white/90 bg-gradient-to-br from-[#073a78] via-[#0759aa] to-[#022d65] p-[0.7vw] shadow-[0_22px_60px_rgba(0,29,72,0.48)] ring-[0.16rem] ring-sky-100/75 ring-offset-[0.55rem] ring-offset-[#168dc8]/45">
          <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-[2rem] border border-sky-200/35 bg-[radial-gradient(circle_at_50%_15%,rgba(58,166,231,0.34),transparent_48%),linear-gradient(180deg,rgba(7,85,165,0.78),rgba(2,43,96,0.94))] shadow-[inset_0_0_45px_rgba(0,20,58,0.52)]">
            <div className="absolute inset-x-[7%] top-[8%] h-px bg-gradient-to-r from-transparent via-white/65 to-transparent" aria-hidden="true" />
            <div className="absolute left-[5%] top-[10%] text-[clamp(0.55rem,0.72vw,0.85rem)] font-black tracking-[0.28em] text-sky-100/70">CURRENT TIME</div>
            <div className="flex items-center justify-center whitespace-nowrap font-['Arial_Narrow',Arial,sans-serif] font-black leading-none tracking-[-0.055em]">
              <span className="text-[clamp(4rem,8.9vw,10.8rem)] drop-shadow-[0_5px_2px_rgba(0,20,60,0.28)]">{clock.time}</span>
              <div className="ml-[1vw] flex flex-col items-center gap-[0.5vw]">
                {clock.suffix ? <span className="text-[clamp(1.8rem,3.8vw,4.6rem)] tracking-normal">{clock.suffix}</span> : null}
                <span className="rounded-lg border border-white/25 bg-black/20 px-[0.7vw] py-[0.25vw] font-mono text-[clamp(0.8rem,1.25vw,1.5rem)] tracking-[0.08em] text-sky-100">:{clock.seconds}</span>
              </div>
            </div>
          </div>
        </div>

        <InfoGrid settings={settings} rawTimings={rawTimings} />

        <div
          className={`absolute bottom-[5.7%] right-[2.5%] z-20 flex items-center gap-2 rounded-full border px-3 py-1 text-[clamp(0.52rem,0.72vw,0.8rem)] font-bold backdrop-blur ${
            prayerState.error
              ? "border-amber-200/50 bg-amber-950/70 text-amber-50"
              : "border-white/35 bg-[#064d93]/70 text-white"
          }`}
          title={prayerState.error || prayerState.resolvedAddress}
        >
          <span className={`h-2 w-2 rounded-full ${prayerState.loading ? "animate-pulse bg-sky-200" : prayerState.error ? "bg-amber-300" : "bg-emerald-300"}`} />
          <span>{prayerState.loading ? "Updating" : prayerState.source === "live" ? "Prayer times synced" : prayerState.source === "cache" ? "Cached prayer times" : "Sync unavailable"}</span>
        </div>

        <SettingsControl onClick={onOpenSettings} />
      </section>

      <footer className="absolute bottom-0 left-0 z-50 flex h-[3.2rem] w-full bg-[#075aa7] shadow-[0_-3px_14px_rgba(0,40,84,0.28)]">
        <div className="flex w-[22%] shrink-0 items-center justify-center px-5 text-[clamp(0.72rem,1.05vw,1.25rem)] font-black tracking-wide text-white">
          {settings.websiteUrl || "www.masjidsinage.com"}
        </div>
        <div className="relative min-w-0 flex-1 overflow-hidden border-l border-white/25">
          <div
            className="ms2-marquee-track flex h-full w-max items-center whitespace-nowrap text-[clamp(0.72rem,1.05vw,1.25rem)] font-medium text-white"
            style={{ "--ms2-marquee-duration": `${marqueeDuration}s` }}
          >
            <span className="pr-12">{marqueeText}</span>
            <span className="pr-12" aria-hidden="true">{marqueeText}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
