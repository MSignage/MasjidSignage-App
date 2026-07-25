import "./PreAdhanCountdownOverlay.css";

const ARABIC_PRAYER_NAMES = {
  Fajr: "الفجر",
  Dhuhr: "الظهر",
  Asr: "العصر",
  Maghrib: "المغرب",
  Isha: "العشاء",
  Jumuah: "الجمعة",
  "Jumu'ah 1": "الجمعة الأولى",
  "Jumu'ah 2": "الجمعة الثانية",
};

function pad(value) {
  return String(value).padStart(2, "0");
}

function formatCountdown(secondsRemaining) {
  const safeSeconds = Math.max(0, Math.min(60, Math.ceil(secondsRemaining)));
  return `-${pad(Math.floor(safeSeconds / 60))}:${pad(safeSeconds % 60)}`;
}

function formatCurrentTime(now, timeFormat = "12h") {
  const date = now instanceof Date ? now : new Date(now);
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const seconds = date.getSeconds();

  if (timeFormat === "24h") {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }

  const suffix = hours >= 12 ? "PM" : "AM";
  return `${pad(hours % 12 || 12)}:${pad(minutes)}:${pad(seconds)} ${suffix}`;
}

export default function PreAdhanCountdownOverlay({
  event,
  secondsRemaining,
  now = new Date(),
  timeFormat = "12h",
}) {
  if (!event || secondsRemaining <= 0 || secondsRemaining > 60) {
    return null;
  }

  const englishName = event.name || event.id || "Prayer";
  const arabicName =
    ARABIC_PRAYER_NAMES[englishName] ||
    ARABIC_PRAYER_NAMES[event.id] ||
    "الصلاة";
  const progressPercent = Math.max(
    0,
    Math.min(100, (Math.ceil(secondsRemaining) / 60) * 100),
  );
  const currentTime = formatCurrentTime(now, timeFormat);

  return (
    <section
      className="pre-adhan-overlay"
      aria-live="assertive"
      aria-label={`${englishName} begins in ${Math.ceil(secondsRemaining)} seconds`}
    >
      <div className="pre-adhan-pattern" aria-hidden="true" />
      <div className="pre-adhan-glow pre-adhan-glow-left" aria-hidden="true" />
      <div className="pre-adhan-glow pre-adhan-glow-right" aria-hidden="true" />

      <div className="pre-adhan-frame">
        <div className="pre-adhan-corner pre-adhan-corner-tl" aria-hidden="true" />
        <div className="pre-adhan-corner pre-adhan-corner-tr" aria-hidden="true" />
        <div className="pre-adhan-corner pre-adhan-corner-bl" aria-hidden="true" />
        <div className="pre-adhan-corner pre-adhan-corner-br" aria-hidden="true" />

        <div className="pre-adhan-current-time" aria-label={`Current time ${currentTime}`}>
          <span>Current time</span>
          <strong>{currentTime}</strong>
        </div>

        <div className="pre-adhan-bismillah" lang="ar" dir="rtl">
          بِسْمِ اللهِ الرَّحْمٰنِ الرَّحِيْمِ
        </div>

        <div className="pre-adhan-heading">
          <span className="pre-adhan-heading-line" aria-hidden="true" />
          <div>
            <p>Time to Adhan</p>
            <span lang="ar" dir="rtl">حان وقت الأذان</span>
          </div>
          <span className="pre-adhan-heading-line" aria-hidden="true" />
        </div>

        <div className="pre-adhan-prayer">
          <h2>{englishName}</h2>
          <p lang="ar" dir="rtl">{arabicName}</p>
        </div>

        <div className="pre-adhan-countdown-wrap">
          <div className="pre-adhan-countdown-icon" aria-hidden="true">
            <svg viewBox="0 0 48 48" fill="none">
              <circle cx="24" cy="26" r="14" stroke="currentColor" strokeWidth="3" />
              <path d="M24 18v9l6 4M17 5h14M20 9h8" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div className="pre-adhan-countdown">{formatCountdown(secondsRemaining)}</div>
        </div>

        <div
          className="pre-adhan-progress"
          role="progressbar"
          aria-label="Time remaining before Adhan"
          aria-valuemin="0"
          aria-valuemax="60"
          aria-valuenow={Math.ceil(secondsRemaining)}
        >
          <span style={{ width: `${progressPercent}%` }} />
        </div>

        <p className="pre-adhan-footer">Prepare for prayer</p>
      </div>
    </section>
  );
}
