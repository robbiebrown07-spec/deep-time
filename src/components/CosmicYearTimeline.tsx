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

interface CompactCallout {
  id: string;
  label: string;
  dateLabel: string;
  yearsAgo: number;
  tab: TabId;
  align?: 'left' | 'center' | 'right';
}

const YEAR_CALLOUTS: CompactCallout[] = [
  { id: 'c-bb', label: 'Big Bang', dateLabel: 'Jan 1', yearsAgo: 13_800_000_000, tab: 'universe', align: 'left' },
  { id: 'c-noon', label: 'Cosmic Noon', dateLabel: 'Apr 11', yearsAgo: 10_000_000_000, tab: 'universe', align: 'center' },
  { id: 'c-earth', label: 'Earth Born', dateLabel: 'Sep 2', yearsAgo: 4_540_000_000, tab: 'life', align: 'center' },
  { id: 'c-o2', label: 'Oxygen', dateLabel: 'Oct 29', yearsAgo: 2_400_000_000, tab: 'life', align: 'center' },
  { id: 'c-dino', label: 'Dinosaurs', dateLabel: 'Dec 25', yearsAgo: 200_000_000, tab: 'life', align: 'right' },
];

const FINAL_WINDOW_YEARS = 360_000;

const FINAL_MINUTE_CALLOUTS = [
  { id: 'f-hs', label: 'First Humans', clock: '11:48 PM', yearsAgo: 300_000, posPct: 16.7 },
  { id: 'f-ooa', label: 'Out of Africa', clock: '11:57 PM', yearsAgo: 70_000, posPct: 68 },
  { id: 'f-farm', label: 'Farming', clock: '11:59:33', yearsAgo: 11_700, posPct: 86.5 },
  { id: 'f-now', label: 'Today', clock: 'Midnight', yearsAgo: 0, posPct: 100 },
];

export const CosmicYearTimeline: React.FC<CosmicYearTimelineProps> = ({ yearsAgo, onJump }) => {
  const yearPct = clamp(1 - yearsAgo / 13_800_000_000, 0, 1) * 100;
  const calNow = getCosmicCalendar(yearsAgo);
  const monthsRef = React.useRef<HTMLDivElement | null>(null);
  const [draggingYear, setDraggingYear] = React.useState(false);

  const inFinalWindow = yearsAgo <= FINAL_WINDOW_YEARS;
  const finalPct = inFinalWindow ? clamp(1 - yearsAgo / FINAL_WINDOW_YEARS, 0, 1) * 100 : null;

  const scrubYearFromClientX = (clientX: number) => {
    const el = monthsRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const p = clamp((clientX - rect.left) / rect.width, 0, 1);
    const targetYearsAgo = Math.round(13_800_000_000 * (1 - p));
    const targetTab: TabId =
      targetYearsAgo <= 300_000 ? 'humanity' : targetYearsAgo <= 4_540_000_000 ? 'life' : 'universe';
    onJump(targetYearsAgo, targetTab);
  };

  return (
    <section className="year-strip" aria-label="The Cosmic Year: all 13.8 billion years compressed into January through December">
      {/* Compact Top Meta Row */}
      <div className="year-strip-head">
        <div className="year-strip-title-wrap">
          <span className="eyebrow">Cosmic Year</span>
          <span className="year-strip-sub">Drag across Jan 1 – Dec 31 to scrub 13.8B years</span>
        </div>
        <div className="year-strip-now">
          <span>Now at</span>
          <strong>{calNow.full}</strong>
        </div>
      </div>

      {/* Compact Jan–Dec Timeline Ruler (interactive drag-to-scrub!) */}
      <div className="year-strip-scroll">
        <div className="year-strip-inner">
          {/* Single Tight Callout Lane Above the 12 Months */}
          <div className="year-mini-callouts">
            {YEAR_CALLOUTS.map((c) => {
              const leftPct = clamp(1 - c.yearsAgo / 13_800_000_000, 0, 1) * 100;
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`year-mini-pin year-mini-pin--${c.tab} year-mini-pin--${c.align || 'center'}`}
                  style={{ left: `${leftPct}%` }}
                  onClick={() => onJump(c.yearsAgo, c.tab)}
                >
                  <em>{c.dateLabel}</em>
                  <span>{c.label}</span>
                </button>
              );
            })}
          </div>

          {/* 12 Broken-Up Month Blocks — smoothly scrubbable left/right */}
          <div
            ref={monthsRef}
            className={`year-mini-months ${draggingYear ? 'is-dragging' : ''}`}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              setDraggingYear(true);
              scrubYearFromClientX(e.clientX);
            }}
            onPointerMove={(e) => {
              if (draggingYear) scrubYearFromClientX(e.clientX);
            }}
            onPointerUp={() => setDraggingYear(false)}
            onPointerCancel={() => setDraggingYear(false)}
          >
            {MONTHS.map((m) => {
              const widthPct = (m.days / 365) * 100;
              const isDec = m.name === 'Dec';

              return (
                <div
                  key={m.name}
                  className={`year-mini-month year-mini-month--${m.section}`}
                  style={{ width: `${widthPct}%` }}
                  title={`Drag or tap ${m.name} in the Cosmic Year`}
                >
                  <span>{m.name}</span>
                  {isDec && (
                    <>
                      <i className="dec-animals-band" />
                      <i className="dec-human-spark" />
                    </>
                  )}
                </div>
              );
            })}

            <div className="year-mini-playhead" style={{ left: `${yearPct}%` }} aria-hidden="true" />
          </div>
        </div>
      </div>

      {/* Ultra-Compact Dec 31 Final 12 Minutes Strip (Humanity) */}
      <div className={`year-strip-dec31 ${inFinalWindow ? 'is-in-humanity' : ''}`}>
        <span className="dec31-mini-tag">Dec 31 · Last 12 min</span>
        <div className="dec31-mini-bar">
          <div className="dec31-mini-line" />
          {FINAL_MINUTE_CALLOUTS.map((fc) => (
            <button
              key={fc.id}
              type="button"
              className="dec31-mini-chip"
              onClick={() => onJump(fc.yearsAgo, 'humanity')}
              title={`Jump to ${fc.label} (${fc.clock})`}
            >
              <i className="dec31-mini-dot" />
              <strong>{fc.clock}</strong>
              <span>{fc.label}</span>
            </button>
          ))}
          {finalPct !== null && (
            <div className="dec31-mini-progress" style={{ width: `${finalPct}%` }} aria-hidden="true" />
          )}
        </div>
      </div>
    </section>
  );
};
