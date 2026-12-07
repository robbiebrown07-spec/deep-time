import React, { useMemo, useRef, useState } from 'react';
import { CalendarSearch, Film, Pause, Play, RotateCcw } from 'lucide-react';
import { ScaleMode, TabId } from '../types';
import {
  clamp,
  formatCompactTime,
  progressToYearsAgo,
  TAB_BOUNDS,
  yearsAgoToProgress,
} from '../lib/timeScale';
import { MILESTONES, STORY_PHASES } from '../data/timelineData';

interface TimelineScrubberProps {
  tab: TabId;
  yearsAgo: number;
  scaleMode: ScaleMode;
  isPlaying: boolean;
  speed: number;
  autoZoom: boolean;
  onChangeYearsAgo: (yearsAgo: number) => void;
  onChangeTab: (tab: TabId) => void;
  onChangeScaleMode: (mode: ScaleMode) => void;
  onTogglePlay: () => void;
  onCycleSpeed: () => void;
  onToggleAutoZoom: () => void;
  onRestart: () => void;
  onOpenDateJump: () => void;
}

export const TimelineScrubber: React.FC<TimelineScrubberProps> = ({
  tab,
  yearsAgo,
  scaleMode,
  isPlaying,
  speed,
  autoZoom,
  onChangeYearsAgo,
  onChangeTab,
  onChangeScaleMode,
  onTogglePlay,
  onCycleSpeed,
  onToggleAutoZoom,
  onRestart,
  onOpenDateJump,
}) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [hoverInfo, setHoverInfo] = useState<{ pct: number; yearsAgo: number } | null>(null);

  const progress = yearsAgoToProgress(tab, yearsAgo, scaleMode);
  const tabPhases = useMemo(() => STORY_PHASES.filter((p) => p.tab === tab), [tab]);
  const tabMilestones = useMemo(
    () => MILESTONES.filter((m) => m.tab === tab && (!m.isExtinction || m.id === 'm-ast')),
    [tab]
  );

  const updateFromClientX = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const p = clamp((clientX - rect.left) / rect.width, 0, 1);
    onChangeYearsAgo(progressToYearsAgo(tab, p, scaleMode));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    updateFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = trackRef.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      const p = clamp((e.clientX - rect.left) / rect.width, 0, 1);
      setHoverInfo({ pct: p * 100, yearsAgo: progressToYearsAgo(tab, p, scaleMode) });
    }
    if (dragging) {
      updateFromClientX(e.clientX);
    }
  };

  const handlePointerUp = () => {
    setDragging(false);
  };

  // True-linear progress for each of the 3 nested "Russian doll" bars
  const uniLinearPct = clamp(1 - yearsAgo / TAB_BOUNDS.universe.maxYearsAgo, 0, 1) * 100;
  const lifeLinearPct =
    yearsAgo <= TAB_BOUNDS.life.maxYearsAgo
      ? clamp(1 - yearsAgo / TAB_BOUNDS.life.maxYearsAgo, 0, 1) * 100
      : null;
  const humLinearPct =
    yearsAgo <= TAB_BOUNDS.humanity.maxYearsAgo
      ? clamp(1 - yearsAgo / TAB_BOUNDS.humanity.maxYearsAgo, 0, 1) * 100
      : null;

  // Nested bracket position for Earth inside Universe
  const earthStartPctOnUniverse =
    yearsAgoToProgress('universe', TAB_BOUNDS.life.maxYearsAgo, scaleMode) * 100;

  return (
    <section className="scrubber-dock" aria-label="Timeline playback and scale controls">
      {/* Row 1: Cinema Playback, Exact Date, and Scale Toggle */}
      <div className="scrubber-controls">
        <div className="scrubber-left-controls">
          <button
            type="button"
            className={`play-btn ${isPlaying ? 'is-playing' : ''}`}
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause movie mode' : 'Play movie mode'}
          >
            {isPlaying ? <Pause size={16} /> : <Play size={16} />}
            <span>{isPlaying ? 'Pause' : 'Watch Movie'}</span>
          </button>

          <button
            type="button"
            className="ctrl-pill"
            onClick={onCycleSpeed}
            title="Playback speed"
            aria-label={`Playback speed ${speed}x`}
          >
            {speed}×
          </button>

          <button
            type="button"
            className={`ctrl-pill ${autoZoom ? 'is-active' : ''}`}
            onClick={onToggleAutoZoom}
            title="Automatically zoom from Universe into Life on Earth and Humanity during Movie Mode"
          >
            <Film size={14} />
            <span className="ctrl-pill-text">Auto-Zoom</span>
          </button>

          <button
            type="button"
            className="ctrl-icon-btn"
            onClick={onRestart}
            title="Restart this timeline"
            aria-label="Restart this timeline"
          >
            <RotateCcw size={15} />
          </button>
        </div>

        <div className="scrubber-right-controls">
          <button type="button" className="ctrl-pill ctrl-pill--date" onClick={onOpenDateJump}>
            <CalendarSearch size={14} />
            <span>Exact Date</span>
            <kbd className="kbd-hint">/</kbd>
          </button>

          <div className="scale-toggle" role="group" aria-label="Timeline scale mode">
            <button
              type="button"
              className={`scale-toggle-btn ${scaleMode === 'story' ? 'is-active' : ''}`}
              onClick={() => onChangeScaleMode('story')}
            >
              Story Pace
            </button>
            <button
              type="button"
              className={`scale-toggle-btn ${scaleMode === 'linear' ? 'is-active' : ''}`}
              onClick={() => onChangeScaleMode('linear')}
            >
              True Scale
            </button>
          </div>
        </div>
      </div>

      {/* Row 2: Main Interactive Scrubber Track */}
      <div className="scrubber-track-section">
        <div
          ref={trackRef}
          className={`scrubber-track ${dragging ? 'is-dragging' : ''}`}
          role="slider"
          tabIndex={0}
          aria-label={`${TAB_BOUNDS[tab].label} timeline scrubber`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress * 100)}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerLeave={() => setHoverInfo(null)}
          onKeyDown={(e) => {
            const step = e.shiftKey ? 0.05 : 0.015;
            if (e.key === 'ArrowRight') {
              e.preventDefault();
              onChangeYearsAgo(progressToYearsAgo(tab, clamp(progress + step, 0, 1), scaleMode));
            } else if (e.key === 'ArrowLeft') {
              e.preventDefault();
              onChangeYearsAgo(progressToYearsAgo(tab, clamp(progress - step, 0, 1), scaleMode));
            }
          }}
        >
          {/* Era-colored segmented rail */}
          <div className="scrubber-rail">
            {tabPhases.map((phase) => {
              const left = yearsAgoToProgress(tab, phase.startYearsAgo, scaleMode) * 100;
              const right = yearsAgoToProgress(tab, phase.endYearsAgo, scaleMode) * 100;
              const width = Math.max(0.3, right - left);
              return (
                <div
                  key={phase.id}
                  className="scrubber-era-seg"
                  style={{
                    left: `${left}%`,
                    width: `${width}%`,
                    backgroundColor: phase.accentHex,
                  }}
                />
              );
            })}

            {/* Elapsed luminous progress fill */}
            <div className={`scrubber-fill scrubber-fill--${tab}`} style={{ width: `${progress * 100}%` }} />
          </div>

          {/* Nested zoom bracket overlay on Universe tab */}
          {tab === 'universe' && (
            <button
              type="button"
              className="nested-track-callout nested-track-callout--life"
              style={{
                left: `${earthStartPctOnUniverse}%`,
                width: `${100 - earthStartPctOnUniverse}%`,
              }}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => onChangeTab('life')}
              title="Zoom into Life on Earth (last 4.54 billion years)"
            >
              <span>Life on Earth ↗</span>
            </button>
          )}

          {/* Nested zoom pinpoint on Life on Earth tab */}
          {tab === 'life' && (
            <button
              type="button"
              className="nested-track-pin"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => onChangeTab('humanity')}
              title="All of Humanity is just the final 0.007% of Earth's life — click to zoom in"
            >
              <span>Humanity (0.007%) ↗</span>
            </button>
          )}

          {/* Milestone dots along rail */}
          {tabMilestones.map((m) => {
            const pct = yearsAgoToProgress(tab, m.yearsAgo, scaleMode) * 100;
            const isNear = Math.abs(pct - progress * 100) < 2;
            return (
              <button
                key={m.id}
                type="button"
                className={`scrubber-dot ${isNear ? 'is-near' : ''}`}
                style={{ left: `${pct}%` }}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => onChangeYearsAgo(m.yearsAgo)}
                title={`${m.label} (${formatCompactTime(m.yearsAgo)})`}
                aria-label={`Jump to ${m.label}`}
              />
            );
          })}

          {/* Hover timestamp tooltip */}
          {hoverInfo && !dragging && (
            <div className="scrubber-hover-tip" style={{ left: `${clamp(hoverInfo.pct, 6, 94)}%` }}>
              {formatCompactTime(hoverInfo.yearsAgo)}
            </div>
          )}

          {/* Glowing Playhead Thumb */}
          <div className={`scrubber-thumb scrubber-thumb--${tab}`} style={{ left: `${progress * 100}%` }} />
        </div>

        {/* Scale note + milestone quick-jump pills */}
        <div className="scrubber-milestones-row">
          <div className="milestone-pills" role="list" aria-label="Key milestones">
            {tabMilestones.map((m) => {
              const isActive = Math.abs(yearsAgoToProgress(tab, m.yearsAgo, scaleMode) - progress) < 0.03;
              return (
                <button
                  key={m.id}
                  type="button"
                  className={`milestone-pill ${isActive ? 'is-active' : ''}`}
                  onClick={() => onChangeYearsAgo(m.yearsAgo)}
                >
                  {m.shortLabel}
                </button>
              );
            })}
          </div>
          <span className="scale-caption">
            {scaleMode === 'linear'
              ? 'True Linear Scale — equal pixels = equal years'
              : 'Story Pace — stretched so every era is watchable'}
          </span>
        </div>
      </div>

      {/* Row 3: Nested "Russian Doll" True-Scale Overview Ribbon */}
      <div className="nested-scale-ribbon" aria-label="How the three timelines nest inside each other at true linear scale">
        <div className="nested-ribbon-header">
          <span className="nested-ribbon-title">True Scale Perspective</span>
          <span className="nested-ribbon-sub">
            Earth exists for the last <strong>33%</strong> of cosmic time. Humanity exists for just{' '}
            <strong>0.002%</strong>.
          </span>
        </div>

        <div className="nested-bars">
          {/* Bar 1: Universe */}
          <button
            type="button"
            className={`nested-bar-row ${tab === 'universe' ? 'is-current' : ''}`}
            onClick={() => onChangeTab('universe')}
          >
            <span className="nested-bar-label">
              <i className="dot dot--universe" />
              Universe
              <em>13.8B yrs</em>
            </span>
            <span className="nested-bar-track">
              <span className="nested-bar-slice nested-bar-slice--life" style={{ left: '67.1%', width: '32.9%' }} />
              <span className="nested-bar-cursor nested-bar-cursor--universe" style={{ left: `${uniLinearPct}%` }} />
            </span>
          </button>

          {/* Bar 2: Life on Earth */}
          <button
            type="button"
            className={`nested-bar-row ${tab === 'life' ? 'is-current' : ''}`}
            onClick={() => onChangeTab('life')}
          >
            <span className="nested-bar-label">
              <i className="dot dot--life" />
              Life on Earth
              <em>4.54B yrs</em>
            </span>
            <span className="nested-bar-track">
              <span className="nested-bar-slice nested-bar-slice--humanity" style={{ left: '99.2%', width: '0.8%' }} />
              {lifeLinearPct !== null ? (
                <span className="nested-bar-cursor nested-bar-cursor--life" style={{ left: `${lifeLinearPct}%` }} />
              ) : (
                <span className="nested-bar-before">Before Earth existed</span>
              )}
            </span>
          </button>

          {/* Bar 3: Humanity */}
          <button
            type="button"
            className={`nested-bar-row ${tab === 'humanity' ? 'is-current' : ''}`}
            onClick={() => onChangeTab('humanity')}
          >
            <span className="nested-bar-label">
              <i className="dot dot--humanity" />
              Humanity
              <em>300K yrs</em>
            </span>
            <span className="nested-bar-track">
              <span className="nested-bar-slice nested-bar-slice--history" style={{ left: '98.2%', width: '1.8%' }} title="Recorded history (last 5,300 years)" />
              {humLinearPct !== null ? (
                <span className="nested-bar-cursor nested-bar-cursor--humanity" style={{ left: `${humLinearPct}%` }} />
              ) : (
                <span className="nested-bar-before">Before humans evolved</span>
              )}
            </span>
          </button>
        </div>
      </div>
    </section>
  );
};
