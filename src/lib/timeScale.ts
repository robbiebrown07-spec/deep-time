import { ScaleAnchor, ScaleMode, TabId, ParsedDateResult } from '../types';

export const PRESENT_YEAR = 2026;

export const TAB_BOUNDS: Record<TabId, { maxYearsAgo: number; minYearsAgo: number; label: string; spanLabel: string; subtitle: string }> = {
  universe: {
    maxYearsAgo: 13_800_000_000,
    minYearsAgo: 0,
    label: 'Universe',
    spanLabel: '13.8B years',
    subtitle: 'Big Bang to Today',
  },
  life: {
    maxYearsAgo: 4_540_000_000,
    minYearsAgo: 0,
    label: 'Life on Earth',
    spanLabel: '4.5B years',
    subtitle: 'Molten Rock to Living World',
  },
  humanity: {
    maxYearsAgo: 300_000,
    minYearsAgo: 0,
    label: 'Humanity',
    spanLabel: '300K years',
    subtitle: 'First Footprints to Today',
  },
};

/**
 * Story-paced anchors: progress 0 -> 1 maps smoothly from tabMax -> 0.
 * Carefully proportioned so every major turning point breathes visually
 * while keeping the last century compact and in true big-picture perspective.
 */
export const STORY_ANCHORS: Record<TabId, ScaleAnchor[]> = {
  universe: [
    { progress: 0.0, yearsAgo: 13_800_000_000 },
    { progress: 0.11, yearsAgo: 13_799_620_000 }, // First Light (CMB)
    { progress: 0.22, yearsAgo: 13_600_000_000 }, // First Stars
    { progress: 0.36, yearsAgo: 13_200_000_000 }, // Milky Way & Galaxies
    { progress: 0.52, yearsAgo: 10_000_000_000 }, // Cosmic Noon
    { progress: 0.68, yearsAgo: 4_600_000_000 },  // Our Sun Ignites
    { progress: 0.78, yearsAgo: 4_540_000_000 },  // Earth Born
    { progress: 0.90, yearsAgo: 540_000_000 },    // Complex Life on Earth
    { progress: 1.0, yearsAgo: 0 },               // Today
  ],
  life: [
    { progress: 0.0, yearsAgo: 4_540_000_000 },   // Molten Earth
    { progress: 0.12, yearsAgo: 3_800_000_000 },  // First Oceans & Microbes
    { progress: 0.24, yearsAgo: 2_400_000_000 },  // Great Oxidation
    { progress: 0.35, yearsAgo: 1_800_000_000 },  // Complex Cells
    { progress: 0.46, yearsAgo: 700_000_000 },    // Snowball Earth
    { progress: 0.57, yearsAgo: 541_000_000 },    // Cambrian Explosion
    { progress: 0.68, yearsAgo: 375_000_000 },    // Land Plants & Forests
    { progress: 0.77, yearsAgo: 252_000_000 },    // Great Dying / Dinosaurs Begin
    { progress: 0.85, yearsAgo: 145_000_000 },    // Peak Dinosaurs
    { progress: 0.92, yearsAgo: 66_000_000 },     // Asteroid Impact
    { progress: 0.97, yearsAgo: 2_600_000 },      // Ice Ages
    { progress: 1.0, yearsAgo: 0 },               // Today
  ],
  humanity: [
    { progress: 0.0, yearsAgo: 300_000 },         // First Homo sapiens
    { progress: 0.16, yearsAgo: 150_000 },        // Language & Fire
    { progress: 0.31, yearsAgo: 70_000 },         // Out of Africa
    { progress: 0.45, yearsAgo: 40_000 },         // Cave Art & Eurasia
    { progress: 0.58, yearsAgo: 18_000 },         // Ice Age & Americas
    { progress: 0.70, yearsAgo: 11_700 },         // Dawn of Farming
    { progress: 0.81, yearsAgo: 5_300 },          // Writing & Cities
    { progress: 0.90, yearsAgo: 2_026 },          // 1 CE — Connected Empires
    { progress: 0.96, yearsAgo: 526 },            // 1500 CE — Printing & Oceans
    { progress: 0.985, yearsAgo: 226 },           // 1800 CE — Industrial Age
    { progress: 1.0, yearsAgo: 0 },               // Today (compact big picture)
  ],
};

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function clampYearsForTab(tab: TabId, yearsAgo: number): number {
  const bounds = TAB_BOUNDS[tab];
  return clamp(yearsAgo, bounds.minYearsAgo, bounds.maxYearsAgo);
}

/** Convert scrubber progress [0..1] to yearsAgo for the active tab & scale mode */
export function progressToYearsAgo(tab: TabId, progress: number, mode: ScaleMode): number {
  const p = clamp(progress, 0, 1);
  const maxY = TAB_BOUNDS[tab].maxYearsAgo;

  if (mode === 'linear') {
    return maxY * (1 - p);
  }

  const anchors = STORY_ANCHORS[tab];
  for (let i = 0; i < anchors.length - 1; i++) {
    const a = anchors[i];
    const b = anchors[i + 1];
    if (p >= a.progress && p <= b.progress) {
      const localT = (p - a.progress) / (b.progress - a.progress || 1);
      return a.yearsAgo + (b.yearsAgo - a.yearsAgo) * localT;
    }
  }
  return 0;
}

/** Convert yearsAgo to scrubber progress [0..1] for the active tab & scale mode */
export function yearsAgoToProgress(tab: TabId, yearsAgo: number, mode: ScaleMode): number {
  const maxY = TAB_BOUNDS[tab].maxYearsAgo;
  const y = clamp(yearsAgo, 0, maxY);

  if (mode === 'linear') {
    return clamp(1 - y / maxY, 0, 1);
  }

  const anchors = STORY_ANCHORS[tab];
  for (let i = 0; i < anchors.length - 1; i++) {
    const a = anchors[i];
    const b = anchors[i + 1];
    if (y <= a.yearsAgo && y >= b.yearsAgo) {
      const span = a.yearsAgo - b.yearsAgo;
      const localT = span > 0 ? (a.yearsAgo - y) / span : 0;
      return clamp(a.progress + (b.progress - a.progress) * localT, 0, 1);
    }
  }
  return y >= maxY ? 0 : 1;
}

/** Human-friendly display of any moment from 13.8 billion years ago to today */
export function formatTimeAgo(yearsAgo: number): { main: string; sub: string } {
  if (yearsAgo >= 13_799_999_000) {
    return { main: '13.8 Billion Years Ago', sub: 'The Big Bang · Moment Zero' };
  }
  if (yearsAgo >= 13_790_000_000) {
    const afterBb = 13_800_000_000 - yearsAgo;
    if (afterBb < 1_000_000) {
      return {
        main: '13.8 Billion Years Ago',
        sub: `${Math.max(1, Math.round(afterBb / 1000)).toLocaleString()} thousand years after the Big Bang`,
      };
    }
    return {
      main: '13.8 Billion Years Ago',
      sub: `${(afterBb / 1_000_000).toFixed(1)} million years after the Big Bang`,
    };
  }
  if (yearsAgo >= 1_000_000_000) {
    const billions = yearsAgo / 1_000_000_000;
    return {
      main: `${billions.toFixed(2)} Billion Years Ago`,
      sub: `${(13.8 - billions).toFixed(2)}B years after the Big Bang`,
    };
  }
  if (yearsAgo >= 1_000_000) {
    const millions = yearsAgo / 1_000_000;
    const formatted = millions >= 100 ? Math.round(millions).toLocaleString() : millions >= 10 ? millions.toFixed(1) : millions.toFixed(2);
    return {
      main: `${formatted} Million Years Ago`,
      sub: `${(millions / 1000).toFixed(3)} billion years before today`,
    };
  }
  if (yearsAgo >= 15_000) {
    const thousands = Math.round(yearsAgo / 1000);
    return {
      main: `${thousands.toLocaleString()},000 Years Ago`,
      sub: `Approx. ${(thousands * 1000 - PRESENT_YEAR).toLocaleString()} BCE`,
    };
  }
  if (yearsAgo > PRESENT_YEAR) {
    const bce = Math.round(yearsAgo - PRESENT_YEAR);
    const roundedBce = bce > 1000 ? Math.round(bce / 50) * 50 : Math.round(bce / 10) * 10;
    return {
      main: `${roundedBce.toLocaleString()} BCE`,
      sub: `${Math.round(yearsAgo).toLocaleString()} years ago`,
    };
  }
  const ceYear = Math.round(PRESENT_YEAR - yearsAgo);
  if (ceYear >= PRESENT_YEAR - 1) {
    return {
      main: `${PRESENT_YEAR} CE`,
      sub: 'Present Day',
    };
  }
  return {
    main: `${Math.max(1, ceYear)} CE`,
    sub: `${Math.round(yearsAgo).toLocaleString()} years ago`,
  };
}

/** Compact time label for axis ticks and tooltips */
export function formatCompactTime(yearsAgo: number): string {
  if (yearsAgo <= 2) return 'Today';
  if (yearsAgo >= 1_000_000_000) {
    return `${(yearsAgo / 1_000_000_000).toFixed(1)}B ya`;
  }
  if (yearsAgo >= 1_000_000) {
    const m = yearsAgo / 1_000_000;
    return `${m >= 10 ? Math.round(m) : m.toFixed(1)}M ya`;
  }
  if (yearsAgo >= 15_000) {
    return `${Math.round(yearsAgo / 1000)}K ya`;
  }
  if (yearsAgo > PRESENT_YEAR) {
    const bce = Math.round(yearsAgo - PRESENT_YEAR);
    return `${bce >= 1000 ? `${(bce / 1000).toFixed(1)}K` : bce} BCE`;
  }
  return `${Math.max(1, Math.round(PRESENT_YEAR - yearsAgo))} CE`;
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

/**
 * Maps 13.8 billion years onto a single 365-day Cosmic Calendar year
 * (Jan 1 00:00:00 = Big Bang, Dec 31 23:59:59 = Today).
 */
export function getCosmicCalendar(yearsAgo: number): { dateStr: string; timeStr: string; full: string } {
  const totalSecondsInYear = 365 * 86400;
  const elapsedFraction = clamp(1 - yearsAgo / 13_800_000_000, 0, 1);

  if (elapsedFraction <= 0.000001) {
    return { dateStr: 'Jan 1', timeStr: '12:00:00 AM', full: 'Jan 1 · 12:00 AM' };
  }
  if (elapsedFraction >= 0.99999995) {
    return { dateStr: 'Dec 31', timeStr: 'Midnight', full: 'Dec 31 · Midnight' };
  }

  const secondsElapsed = elapsedFraction * totalSecondsInYear;
  let dayIndex = Math.floor(secondsElapsed / 86400);
  if (dayIndex >= 365) dayIndex = 364;
  const secondsIntoDay = secondsElapsed - dayIndex * 86400;

  let month = 0;
  let day = dayIndex;
  while (month < 11 && day >= MONTH_DAYS[month]) {
    day -= MONTH_DAYS[month];
    month++;
  }

  const dateStr = `${MONTH_NAMES[month]} ${day + 1}`;
  const hours24 = Math.floor(secondsIntoDay / 3600);
  const minutes = Math.floor((secondsIntoDay % 3600) / 60);
  const seconds = Math.floor(secondsIntoDay % 60);
  const ampm = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;

  // Show seconds during the final 15 minutes of Dec 31 (all of Humanity!)
  if (month === 11 && day === 30 && hours24 === 23 && minutes >= 45) {
    const timeStr = `11:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')} PM`;
    return { dateStr, timeStr, full: `${dateStr} · ${timeStr}` };
  }

  const timeStr = `${hours12}:${String(minutes).padStart(2, '0')} ${ampm}`;
  return { dateStr, timeStr, full: `${dateStr} · ${timeStr}` };
}

/** Suggest the most natural tab for a given yearsAgo */
export function suggestTabForYearsAgo(yearsAgo: number): TabId {
  if (yearsAgo <= 300_000) return 'humanity';
  if (yearsAgo <= 4_540_000_000) return 'life';
  return 'universe';
}

/**
 * Forgiving, natural-language date jumper.
 * Understands inputs like:
 * - "66 million years ago", "66M", "66 Ma", "4.5B", "13.8 billion"
 * - "300,000 years ago", "50k", "10,000 BCE", "3000 BC", "1492", "1969", "today"
 * - Keyword shortcuts: "big bang", "dinosaurs", "earth", "snowball", "farming", "pyramids"
 */
export function parseDateInput(raw: string): ParsedDateResult | null {
  const text = raw.trim().toLowerCase().replace(/,/g, '');
  if (!text) return null;

  // Friendly keyword shortcuts
  const keywords: Record<string, { yearsAgo: number; tab: TabId; label: string }> = {
    'big bang': { yearsAgo: 13_800_000_000, tab: 'universe', label: 'The Big Bang (13.8B ya)' },
    'first stars': { yearsAgo: 13_600_000_000, tab: 'universe', label: 'First Stars (13.6B ya)' },
    'milky way': { yearsAgo: 13_200_000_000, tab: 'universe', label: 'Milky Way Forms (13.2B ya)' },
    sun: { yearsAgo: 4_600_000_000, tab: 'universe', label: 'Birth of the Sun (4.6B ya)' },
    earth: { yearsAgo: 4_540_000_000, tab: 'life', label: 'Earth Forms (4.54B ya)' },
    'first life': { yearsAgo: 3_800_000_000, tab: 'life', label: 'First Life (3.8B ya)' },
    oxygen: { yearsAgo: 2_400_000_000, tab: 'life', label: 'Great Oxidation (2.4B ya)' },
    snowball: { yearsAgo: 700_000_000, tab: 'life', label: 'Snowball Earth (700M ya)' },
    cambrian: { yearsAgo: 541_000_000, tab: 'life', label: 'Cambrian Explosion (541M ya)' },
    dinosaurs: { yearsAgo: 150_000_000, tab: 'life', label: 'Age of Dinosaurs (150M ya)' },
    asteroid: { yearsAgo: 66_000_000, tab: 'life', label: 'Asteroid Impact (66M ya)' },
    'ice age': { yearsAgo: 20_000, tab: 'humanity', label: 'Last Ice Age Peak (20K ya)' },
    humans: { yearsAgo: 300_000, tab: 'humanity', label: 'First Homo sapiens (300K ya)' },
    farming: { yearsAgo: 11_700, tab: 'humanity', label: 'Dawn of Farming (~9,700 BCE)' },
    agriculture: { yearsAgo: 11_700, tab: 'humanity', label: 'Dawn of Farming (~9,700 BCE)' },
    writing: { yearsAgo: 5_300, tab: 'humanity', label: 'Invention of Writing (~3,300 BCE)' },
    pyramids: { yearsAgo: 4_576, tab: 'humanity', label: 'Great Pyramids (~2,550 BCE)' },
    today: { yearsAgo: 0, tab: 'humanity', label: `Present Day (${PRESENT_YEAR} CE)` },
    now: { yearsAgo: 0, tab: 'humanity', label: `Present Day (${PRESENT_YEAR} CE)` },
  };

  for (const [key, match] of Object.entries(keywords)) {
    if (text === key || text.includes(key)) {
      return { yearsAgo: match.yearsAgo, suggestedTab: match.tab, displayLabel: match.label };
    }
  }

  // Match BCE / BC
  const bceMatch = text.match(/^(\d+(?:\.\d+)?)\s*(k|thousand|m|million)?\s*(bce|bc)$/);
  if (bceMatch) {
    let val = parseFloat(bceMatch[1]);
    const mult = bceMatch[2];
    if (mult === 'k' || mult === 'thousand') val *= 1_000;
    if (mult === 'm' || mult === 'million') val *= 1_000_000;
    const yearsAgo = clamp(val + PRESENT_YEAR, 0, 13_800_000_000);
    return {
      yearsAgo,
      suggestedTab: suggestTabForYearsAgo(yearsAgo),
      displayLabel: formatTimeAgo(yearsAgo).main,
    };
  }

  // Match CE / AD
  const ceMatch = text.match(/^(?:ad\s*)?(\d{1,4})\s*(ce|ad)?$/);
  if (ceMatch && parseFloat(ceMatch[1]) <= PRESENT_YEAR) {
    const year = parseFloat(ceMatch[1]);
    // Treat plain 4-digit numbers <= 2026 (or explicit CE/AD) as calendar years
    if (ceMatch[2] || year >= 100) {
      const yearsAgo = clamp(PRESENT_YEAR - year, 0, 13_800_000_000);
      return {
        yearsAgo,
        suggestedTab: 'humanity',
        displayLabel: `${Math.round(year)} CE`,
      };
    }
  }

  // Match Billion / Million / Thousand years ago (e.g. "13.8b", "66 million years ago", "66 Ma", "250k ya")
  const agoMatch = text.match(
    /^(\d+(?:\.\d+)?)\s*(billion|bya|b|ga|gya|million|mya|m|ma|thousand|kya|k|ka)?\s*(?:years?\s*ago|yrs?\s*ago|ya|ago)?$/
  );
  if (agoMatch) {
    let val = parseFloat(agoMatch[1]);
    const unit = agoMatch[2] || '';
    if (['billion', 'bya', 'b', 'ga', 'gya'].includes(unit)) {
      val *= 1_000_000_000;
    } else if (['million', 'mya', 'm', 'ma'].includes(unit)) {
      val *= 1_000_000;
    } else if (['thousand', 'kya', 'k', 'ka'].includes(unit)) {
      val *= 1_000;
    }
    const yearsAgo = clamp(val, 0, 13_800_000_000);
    return {
      yearsAgo,
      suggestedTab: suggestTabForYearsAgo(yearsAgo),
      displayLabel: formatTimeAgo(yearsAgo).main,
    };
  }

  return null;
}

/** Clean human-readable formatting for astronomical & population counts */
export function formatBigCount(value: number, unit: 'stars' | 'galaxies' | 'species' | 'people'): string {
  if (value <= 0) return '0';
  if (unit === 'stars') {
    if (value < 1e9) return `${Math.round(value / 1e6)}M`;
    if (value < 1e12) return `${(value / 1e9).toFixed(1)} billion`;
    if (value < 1e15) return `${(value / 1e12).toFixed(1)} trillion`;
    if (value < 1e18) return `${(value / 1e15).toFixed(1)} quadrillion`;
    if (value < 1e21) return `${(value / 1e18).toFixed(1)} quintillion`;
    return `${(value / 1e21).toFixed(0)} sextillion`;
  }
  if (unit === 'galaxies') {
    if (value < 1e6) return `${Math.round(value).toLocaleString()}`;
    if (value < 1e9) return `${Math.round(value / 1e6)} million`;
    if (value < 1e12) return `${(value / 1e9).toFixed(0)} billion`;
    return `${(value / 1e12).toFixed(2)} trillion`;
  }
  if (unit === 'species') {
    if (value < 1000) return `${Math.round(value)}`;
    if (value < 1_000_000) return `${Math.round(value / 1000).toLocaleString()}K`;
    return `${(value / 1_000_000).toFixed(1)} million`;
  }
  // people
  if (value < 1_000_000) return `${Math.round(value / 1000).toLocaleString()},000`;
  if (value < 1_000_000_000) return `${Math.round(value / 1_000_000).toLocaleString()} million`;
  return `${(value / 1_000_000_000).toFixed(2)} billion`;
}

export function formatTemperature(kelvin: number): string {
  if (kelvin >= 1e9) return `${(kelvin / 1e9).toFixed(0)}B °C`;
  if (kelvin >= 1e6) return `${(kelvin / 1e6).toFixed(1)}M °C`;
  if (kelvin >= 1000) return `${Math.round(kelvin - 273).toLocaleString()} °C`;
  const celsius = kelvin - 273.15;
  return `${celsius.toFixed(0)} °C`;
}
