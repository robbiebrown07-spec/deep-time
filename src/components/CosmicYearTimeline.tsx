import React from 'react';
import { TabId } from '../types';
import { clamp, getCosmicCalendar } from '../lib/timeScale';

interface CosmicYearTimelineProps {
  yearsAgo: number;
  onJump: (yearsAgo: number, targetTab: TabId) => void;
}

const MONTHS = [
  { name: 'Jan', days: 31, startDay: 0, section: 'universe' as TabId },
  { name: 'Feb', days: 28, startDay: 31, section: 'universe' as TabId },
  { name: 'Mar', days: 31, startDay: 59, section: 'universe' as TabId },
  { name: 'Apr', days: 30, startDay: 90, section: 'universe' as TabId },
  { name: 'May', days: 31, startDay: 120, section: 'universe' as TabId },
  { name: 'Jun', days: 30, startDay: 151, section: 'universe' as TabId },
  { name: 'Jul', days: 31, startDay: 181, section: 'universe' as TabId },
  { name: 'Aug', days: 31, startDay: 212, section: 'universe' as TabId },
  { name: 'Sep', days: 30, startDay: 243, section: 'life' as TabId },
  { name: 'Oct', days: 31, startDay: 273, section: 'life' as TabId },
  { name: 'Nov', days: 30, startDay: 304, section: 'life' as TabId },
  { name: 'Dec', days: 31, startDay: 334, section: 'life' as TabId },
];

interface YearCallout {
  id: string;
  label: string;
  dateLabel: string;
  yearsAgo: number;
  tab: TabId;
  lane: 'top' | 'bottom';
  align?: 'left' | 'center' | 'right';
}

const YEAR_CALLOUTS: YearCallout[] = [
  { id: 'c-bb', label: 'Big Bang', dateLabel: 'Jan 1', yearsAgo: 13_800_000_000, tab: 'universe', lane: 'top', align: 'left' },
  { id: 'c-mw', label: 'Milky Way', dateLabel: 'Jan 17', yearsAgo: 13_200_000_000, tab: 'universe', lane: 'bottom', align: 'left' },
  { id: 'c-noon', label: 'Cosmic Noon', dateLabel: 'Apr 11', yearsAgo: 10_000_000_000, tab: 'universe', lane: 'top', align: 'center' },
  { id: 'c-earth', label: 'Earth Born', dateLabel: 'Sep 2', yearsAgo: 4_540_000_000, tab: 'life', lane: 'top', align: 'center' },
  { id: 'c-life', label: 'First Life', dateLabel: 'Sep 21', yearsAgo: 3_800_000_000, tab: 'life', lane: 'bottom', align: 'center' },
  { id: 'c-o2', label: 'Oxygen Sky', dateLabel: 'Oct 29', yearsAgo: 2_400_000_000, tab: 'life', lane: 'top', align: 'center' },
  { id: 'c-camb', label: 'Cambrian', dateLabel: 'Dec 17', yearsAgo: 541_000_000, tab: 'life', lane: 'bottom', align: 'right' },
  { id: 'c-dino', label: 'Dinosaurs', dateLabel: 'Dec 25', yearsAgo: 200_000_000, tab: 'life', lane: 'top', align: 'right' },
];

interface FinalMinuteCallout {
  id: string;
  label: string;
  clock: string;
  yearsAgo: number;
  posPct: number; // position inside the 11:45 PM -> 12:00 AM breakout (0..100)
  lane: 'top' | 'bottom';
}

// 15 minutes of Cosmic Year = ~360,000 years -> shows ALL of Humanity clearly!
const FINAL_WINDOW_YEARS = 360_000;

const FINAL_MINUTE_CALLOUTS: FinalMinuteCallout[] = [
  { id: 'f-hs', label: 'First Humans', clock: '11:48 PM', yearsAgo: 300_000, posPct: 16.7, lane: 'bottom' },
  { id: 'f-ooa', label: 'Out of Africa', clock: '11:57 PM', yearsAgo: 70_000, posPct: 80.5, lane: 'bottom' },
  { id: 'f-farm', label: 'Farming', clock: '11:59:33 PM', yearsAgo: 11_700, posPct: 96.7, lane: 'top' },
  { id: 'f-now', label: 'Today', clock: 'Midnight', yearsAgo: 0, posPct: 100, lane: 'bottom' },
];

export const CosmicYearTimeline: React.FC<CosmicYearTimelineProps> = ({ yearsAgo, onJump }) => {
  const yearPct = clamp(1 - yearsAgo / 13_800_000_000, 0, 1) * 100;
  const calNow = getCosmicCalendar(yearsAgo);

  const inFinalWindow = yearsAgo <= FINAL_WINDOW_YEARS;
  const finalPct = inFinalWindow ? clamp(1 - yearsAgo / FINAL_WINDOW_YEARS, 0, 1) * 100 : null;

  return (
    <section className="calendar-band" aria-label="The Cosmic Year: January to December timeline">
      <div className="section-heading-row">
        <div>
          <span className="eyebrow">The Cosmic Year · Jan 1 to Dec 31</span>
          <h2 className="section-title">If all 13.8 billion years were one single year</h2>
        </div>
        <div className="cosmic-year-now-pill">
          <span>You are at</span>
          <strong>{calNow.full}</strong>
        </div>
      </div>

      <div className="year-timeline-card">
        {/* Section Bracket Legend */}
        <div className="year-sections-legend">
          <div className="year-sec-label year-sec-label--universe" style={{ width: '67.1%' }}>
            <span>Jan – Aug · Cosmos before Earth exists (8 months)</span>
          </div>
          <div className="year-sec-label year-sec-label--life" style={{ width: '28.9%' }}>
            <span>Sep – Mid Dec · Microbes only</span>
          </div>
          <div className="year-sec-label year-sec-label--complex" style={{ width: '4%' }}>
            <span>Animals</span>
          </div>
        </div>

        {/* Full-year Jan–Dec Ruler with Top & Bottom Callouts */}
        <div className="year-ruler-wrap">
          {/* Top Callout Pins */}
          <div className="year-callout-lane year-callout-lane--top">
            {YEAR_CALLOUTS.filter((c) => c.lane === 'top').map((c) => {
              const leftPct = clamp(1 - c.yearsAgo / 13_800_000_000, 0, 1) * 100;
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`year-pin year-pin--top year-pin--${c.tab} year-pin--align-${c.align || 'center'}`}
                  style={{ left: `${leftPct}%` }}
                  onClick={() => {
                    onJump(c.yearsAgo, c.tab);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                >
                  <span className="year-pin-date">{c.dateLabel}</span>
                  <span className="year-pin-label">{c.label}</span>
                  <span className="year-pin-stem" aria-hidden="true" />
                </button>
              );
            })}
          </div>

          {/* 12 Broken-Up Month Blocks */}
          <div className="year-months-grid">
            {MONTHS.map((m) => {
              const widthPct = (m.days / 365) * 100;
              // Clicking a month jumps to its midpoint in cosmic time
              const midFraction = (m.startDay + m.days * 0.5) / 365;
              const targetYearsAgo = Math.round(13_800_000_000 * (1 - midFraction));
              const targetTab: TabId = targetYearsAgo <= 4_540_000_000 ? 'life' : 'universe';
              const isDec = m.name === 'Dec';

              return (
                <button
                  key={m.name}
                  type="button"
                  className={`year-month-block year-month-block--${m.section} ${isDec ? 'is-december' : ''}`}
                  style={{ width: `${widthPct}%` }}
                  onClick={() => {
                    onJump(targetYearsAgo, targetTab);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  title={`Jump to ${m.name} in the Cosmic Year`}
                >
                  <span className="year-month-name">{m.name}</span>
                  {/* Inside December, highlight the final 2 weeks of complex life + glowing tip for Humanity */}
                  {isDec && (
                    <>
                      <span className="dec-animals-band" title="Dec 17–31: All complex animals & dinosaurs" />
                      <span className="dec-human-spark" title="Dec 31, 11:48 PM–Midnight: All of Humanity" />
                    </>
                  )}
                </button>
              );
            })}

            {/* Live Glowing Playhead across the 12 months */}
            <div className="year-playhead" style={{ left: `${yearPct}%` }} aria-hidden="true" />
          </div>

          {/* Bottom Callout Pins */}
          <div className="year-callout-lane year-callout-lane--bottom">
            {YEAR_CALLOUTS.filter((c) => c.lane === 'bottom').map((c) => {
              const leftPct = clamp(1 - c.yearsAgo / 13_800_000_000, 0, 1) * 100;
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`year-pin year-pin--bottom year-pin--${c.tab} year-pin--align-${c.align || 'center'}`}
                  style={{ left: `${leftPct}%` }}
                  onClick={() => {
                    onJump(c.yearsAgo, c.tab);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                >
                  <span className="year-pin-stem" aria-hidden="true" />
                  <span className="year-pin-date">{c.dateLabel}</span>
                  <span className="year-pin-label">{c.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Magnified Breakout: The Final 15 Minutes of December 31 (All of Humanity!) */}
        <div className="dec31-breakout">
          <div className="dec31-header">
            <span className="dec31-badge">Magnified · Dec 31, 11:45 PM → Midnight</span>
            <span className="dec31-copy">
              Every human being who has ever lived fits inside the final <strong>12 minutes</strong> of New Year&rsquo;s Eve.
            </span>
          </div>

          <div className="dec31-track">
            <div className="dec31-fill" />
            {FINAL_MINUTE_CALLOUTS.map((fc) => (
              <button
                key={fc.id}
                type="button"
                className={`dec31-pin dec31-pin--${fc.lane}`}
                style={{ left: `${fc.posPct}%` }}
                onClick={() => {
                  onJump(fc.yearsAgo, 'humanity');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                {fc.lane === 'top' ? (
                  <>
                    <span className="dec31-pin-text">
                      <strong>{fc.clock}</strong>
                      <em>{fc.label}</em>
                    </span>
                    <span className="dec31-dot" />
                  </>
                ) : (
                  <>
                    <span className="dec31-dot" />
                    <span className="dec31-pin-text">
                      <strong>{fc.clock}</strong>
                      <em>{fc.label}</em>
                    </span>
                  </>
                )}
              </button>
            ))}

            {finalPct !== null && <div className="dec31-playhead" style={{ left: `${finalPct}%` }} aria-hidden="true" />}
          </div>
        </div>
      </div>
    </section>
  );
};
