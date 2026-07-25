import MasjidSignage2 from "./MasjidSignage2";
import MasjidSignage3 from "./MasjidSignage3";
import DynamicSliderPanel from "./DynamicSliderPanel";
import CommunityConnectPreset from "./CommunityConnectPreset";
import CelebrationRamadanPreset from "./CelebrationRamadanPreset";
import TealPrayerMatrixPreset from "./TealPrayerMatrixPreset";

export const THEME_PRESETS = Object.freeze({
  CLASSIC: "masjid-signage-classic",
  MASJID_SIGNAGE_2: "masjid-signage-2",
  MASJID_SIGNAGE_3: "masjid-signage-3",
  DYNAMIC_SLIDER_PANEL: "dynamic-slider-panel",
  CELESTIAL_GLOW: "celestial-glow-preset",
  CELEBRATION_RAMADAN: "celebration-ramadan-preset",
  TEAL_PRAYER_MATRIX: "teal-prayer-matrix-preset",
});

export const THEME_REGISTRY = Object.freeze({
  [THEME_PRESETS.CLASSIC]: {
    id: THEME_PRESETS.CLASSIC,
    name: "MasjidSinage 1",
    description: "Original panoramic mosque layout with announcements, analog clock, and bottom prayer strip.",
  },
  [THEME_PRESETS.MASJID_SIGNAGE_2]: {
    id: THEME_PRESETS.MASJID_SIGNAGE_2,
    name: "MasjidSinage 2",
    description: "High-contrast blue prayer table with a large digital clock and configurable information grid.",
  },
  [THEME_PRESETS.MASJID_SIGNAGE_3]: {
    id: THEME_PRESETS.MASJID_SIGNAGE_3,
    name: "MasjidSinage 3",
    description: "Luxury emerald prayer display with five architectural arch cards, an elegant Jumu'ah panel, and a full-width time dock.",
  },
  [THEME_PRESETS.DYNAMIC_SLIDER_PANEL]: {
    id: THEME_PRESETS.DYNAMIC_SLIDER_PANEL,
    name: "Dynamic Slider Panel Preset",
    description: "Deep-blue vertical prayer sidebar, overlapping analog clock, automated mosque image carousel, and a static dual Jumu'ah information dock.",
  },
  [THEME_PRESETS.CELESTIAL_GLOW]: {
    id: THEME_PRESETS.CELESTIAL_GLOW,
    name: "Community Connect Preset",
    description: "Clean modern mosque dashboard with a premium emerald hero, live clock, prayer countdown, Jumu'ah notice, five-card prayer grid, and QR connection panel.",
  },
  [THEME_PRESETS.CELEBRATION_RAMADAN]: {
    id: THEME_PRESETS.CELEBRATION_RAMADAN,
    name: "Celebration & Ramadan Mode",
    description: "High-end Ramadan celebration display with frosted-glass prayer circles, radiant horizon lighting, elegant lanterns, and stylized domed Jumu'ah and clock hubs.",
  },
  [THEME_PRESETS.TEAL_PRAYER_MATRIX]: {
    id: THEME_PRESETS.TEAL_PRAYER_MATRIX,
    name: "Teal Prayer Matrix Preset",
    description: "Clean 60/40 prayer board with massive Starts and Iqamah columns, a teal live-information sidebar, Jumu'ah shifts, sunrise/sunset details, and a full-width announcement ticker.",
  },
});

export const THEME_COMPONENTS = Object.freeze({
  [THEME_PRESETS.MASJID_SIGNAGE_2]: MasjidSignage2,
  [THEME_PRESETS.MASJID_SIGNAGE_3]: MasjidSignage3,
  [THEME_PRESETS.DYNAMIC_SLIDER_PANEL]: DynamicSliderPanel,
  [THEME_PRESETS.CELESTIAL_GLOW]: CommunityConnectPreset,
  [THEME_PRESETS.CELEBRATION_RAMADAN]: CelebrationRamadanPreset,
  [THEME_PRESETS.TEAL_PRAYER_MATRIX]: TealPrayerMatrixPreset,
});

export function isRegisteredTheme(themeId) {
  return Boolean(THEME_REGISTRY[themeId]);
}
