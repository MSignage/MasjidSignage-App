import "./PreIqamahCountdownOverlay.css";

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

function getFlipDigits(secondsRemaining) {
  const safeSeconds = Math.max(0, Math.min(60, Math.ceil(secondsRemaining)));
  const minutes = pad(Math.floor(safeSeconds / 60));
  const seconds = pad(safeSeconds % 60);
  return [...minutes, ...seconds];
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

function FlipDigit({ value, index, tick }) {
  return (
    <span
      key={`${index}-${value}-${tick}`}
      className="pre-iqamah-flip-digit"
      aria-hidden="true"
    >
      <span className="pre-iqamah-flip-top">{value}</span>
      <span className="pre-iqamah-flip-bottom">{value}</span>
      <span className="pre-iqamah-flip-shine" />
    </span>
  );
}

export default function PreIqamahCountdownOverlay({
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
  const safeSeconds = Math.max(0, Math.min(60, Math.ceil(secondsRemaining)));
  const digits = getFlipDigits(safeSeconds);
  const currentTime = formatCurrentTime(now, timeFormat);
  const progressPercent = (safeSeconds / 60) * 100;

  return (
    <section
      className="pre-iqamah-overlay"
      aria-live="assertive"
      aria-label={`${englishName} Iqamah begins in ${safeSeconds} seconds`}
    >
      <div className="pre-iqamah-photo" aria-hidden="true" />
      <div className="pre-iqamah-pattern" aria-hidden="true" />
      <div className="pre-iqamah-light pre-iqamah-light-left" aria-hidden="true" />
      <div className="pre-iqamah-light pre-iqamah-light-right" aria-hidden="true" />

      <div className="pre-iqamah-frame">
        <span className="pre-iqamah-corner pre-iqamah-corner-tl" aria-hidden="true" />
        <span className="pre-iqamah-corner pre-iqamah-corner-tr" aria-hidden="true" />
        <span className="pre-iqamah-corner pre-iqamah-corner-bl" aria-hidden="true" />
        <span className="pre-iqamah-corner pre-iqamah-corner-br" aria-hidden="true" />

        <div className="pre-iqamah-current-time">
          <span>Current time</span>
          <strong>{currentTime}</strong>
        </div>

        <p className="pre-iqamah-bismillah" lang="ar" dir="rtl">
          بِسْمِ اللهِ الرَّحْمٰنِ الرَّحِيْمِ
        </p>

        <div className="pre-iqamah-heading">
          <span aria-hidden="true" />
          <div>
            <p>Time to Iqamah</p>
            <small lang="ar" dir="rtl">حان وقت الإقامة</small>
          </div>
          <span aria-hidden="true" />
        </div>

        <div className="pre-iqamah-prayer">
          <h2>{englishName}</h2>
          <p lang="ar" dir="rtl">{arabicName}</p>
        </div>

        <div className="pre-iqamah-flip-clock" aria-label={`00 minutes and ${safeSeconds} seconds remaining`}>
          <FlipDigit value={digits[0]} index={0} tick={safeSeconds} />
          <FlipDigit value={digits[1]} index={1} tick={safeSeconds} />
          <span className="pre-iqamah-flip-colon" aria-hidden="true">
            <i />
            <i />
          </span>
          <FlipDigit value={digits[2]} index={2} tick={safeSeconds} />
          <FlipDigit value={digits[3]} index={3} tick={safeSeconds} />
        </div>

        <div
          className="pre-iqamah-progress"
          role="progressbar"
          aria-label="Time remaining before Iqamah"
          aria-valuemin="0"
          aria-valuemax="60"
          aria-valuenow={safeSeconds}
        >
          <span style={{ width: `${progressPercent}%` }} />
        </div>

        <p className="pre-iqamah-footer">Stand and straighten the rows</p>
      </div>
    </section>
  );
}
