import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CalendarSearch, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { ScaleMode, TabId } from './types';
import {
  clamp,
  clampYearsForTab,
  formatTimeAgo,
  progressToYearsAgo,
  TAB_BOUNDS,
  yearsAgoToProgress,
} from './lib/timeScale';
import { getMetricsAt, getStoryPhase, STORY_PHASES } from './data/timelineData';
import { getPaleoContinentLabel } from './lib/tectonicPlates';
import { AppMark, DominantIcon } from './components/AppMark';
import { CosmicStageCanvas } from './components/CosmicStageCanvas';
import { DominantLifeInset } from './components/DominantLifeInset';
import { TimelineScrubber } from './components/TimelineScrubber';
import { MetricsCharts } from './components/MetricsCharts';
import { CosmicYearTimeline } from './components/CosmicYearTimeline';
import { DateJumpModal } from './components/DateJumpModal';

const SPEEDS = [0.5, 1, 2];

function readInitialState(): { tab: TabId; yearsAgo: number } {
  try {
    const hash = window.location.hash.replace(/^#/, '');
    const params = new URLSearchParams(hash);
    const rawTab = params.get('tab');
    const rawT = params.get('t');
    const tab: TabId = rawTab === 'universe' || rawTab === 'life' || rawTab === 'humanity' ? rawTab : 'universe';
    if (rawT !== null && !Number.isNaN(Number(rawT))) {
      return { tab, yearsAgo: clampYearsForTab(tab, Number(rawT)) };
    }
    return { tab, yearsAgo: TAB_BOUNDS[tab].maxYearsAgo };
  } catch {
    return { tab: 'universe', yearsAgo: TAB_BOUNDS.universe.maxYearsAgo };
  }
}

export const App: React.FC = () => {
  const initial = useMemo(() => readInitialState(), []);
  const [tab, setTab] = useState<TabId>(initial.tab);
  const [yearsAgo, setYearsAgo] = useState<number>(initial.yearsAgo);
  const [scaleMode, setScaleMode] = useState<ScaleMode>('story');
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [speedIdx, setSpeedIdx] = useState<number>(1);
  const [autoZoom, setAutoZoom] = useState<boolean>(true);
  const [jumpOpen, setJumpOpen] = useState<boolean>(false);
  const [scrolled, setScrolled] = useState<boolean>(false);

  const speed = SPEEDS[speedIdx];

  // Track sticky topbar subtle elevation on scroll
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Keep shareable URL hash gently synced (throttled when playing)
  useEffect(() => {
    if (isPlaying) return;
    const rounded = yearsAgo > 1_000_000 ? Math.round(yearsAgo / 100_000) * 100_000 : Math.round(yearsAgo);
    try {
      window.history.replaceState(null, '', `#tab=${tab}&t=${rounded}`);
    } catch {
      // Ignore in sandboxed iframe preview
    }
  }, [tab, yearsAgo, isPlaying]);

  // Smooth tab switching that respects nested timeline continuity
  const handleSelectTab = useCallback(
    (nextTab: TabId) => {
      setTab(nextTab);
      setYearsAgo((prev) => {
        const bounds = TAB_BOUNDS[nextTab];
        // If zooming in from before this tab existed, start cleanly at its beginning
        if (prev > bounds.maxYearsAgo) {
          return bounds.maxYearsAgo;
        }
        return clamp(prev, bounds.minYearsAgo, bounds.maxYearsAgo);
      });
    },
    []
  );

  // Movie Mode smooth animation loop
  const stateRef = useRef({ tab, yearsAgo, scaleMode, speed, autoZoom });
  stateRef.current = { tab, yearsAgo, scaleMode, speed, autoZoom };
  const zoomHoldUntilRef = useRef<number>(0);

  useEffect(() => {
    if (!isPlaying) {
      zoomHoldUntilRef.current = 0;
      return;
    }
    let rafId = 0;
    let lastTs = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      // Hold the timeline clock briefly while a Powers-of-Ten camera dive is in flight
      if (now < zoomHoldUntilRef.current) {
        rafId = requestAnimationFrame(step);
        return;
      }

      const { tab: curTab, yearsAgo: curY, scaleMode: curScale, speed: curSpeed, autoZoom: curAutoZoom } =
        stateRef.current;

      // Full single tab takes ~32 seconds at 1x speed
      const baseRate = 1 / 32;
      const curProgress = yearsAgoToProgress(curTab, curY, curScale);
      const nextProgress = curProgress + dt * baseRate * curSpeed;

      // In Auto-Zoom documentary mode, execute a full spatial zoom into the next nested scale
      if (curAutoZoom) {
        const nextY = progressToYearsAgo(curTab, Math.min(1, nextProgress), curScale);
        if (curTab === 'universe' && nextY <= TAB_BOUNDS.life.maxYearsAgo) {
          zoomHoldUntilRef.current = now + 2050;
          setTab('life');
          setYearsAgo(TAB_BOUNDS.life.maxYearsAgo);
          rafId = requestAnimationFrame(step);
          return;
        }
        if (curTab === 'life' && nextY <= TAB_BOUNDS.humanity.maxYearsAgo) {
          zoomHoldUntilRef.current = now + 1700;
          setTab('humanity');
          setYearsAgo(TAB_BOUNDS.humanity.maxYearsAgo);
          rafId = requestAnimationFrame(step);
          return;
        }
      }

      if (nextProgress >= 1) {
        setYearsAgo(0);
        setIsPlaying(false);
        return;
      }

      setYearsAgo(progressToYearsAgo(curTab, nextProgress, curScale));
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying]);

  // Global keyboard shortcuts (Space = Play, / or Cmd+K = Jump, 1/2/3 = Tabs, Arrows = Scrub)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setJumpOpen((v) => !v);
        return;
      }
      if (inInput || jumpOpen) return;

      if (e.key === '/') {
        e.preventDefault();
        setJumpOpen(true);
      } else if (e.key === ' ') {
        e.preventDefault();
        setIsPlaying((playing) => {
          if (!playing && yearsAgo <= 1) {
            setYearsAgo(TAB_BOUNDS[tab].maxYearsAgo);
          }
          return !playing;
        });
      } else if (e.key === '1') {
        handleSelectTab('universe');
      } else if (e.key === '2') {
        handleSelectTab('life');
      } else if (e.key === '3') {
        handleSelectTab('humanity');
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        setIsPlaying(false);
        const dir = e.key === 'ArrowRight' ? 1 : -1;
        const p = yearsAgoToProgress(tab, yearsAgo, scaleMode);
        setYearsAgo(progressToYearsAgo(tab, clamp(p + dir * 0.02, 0, 1), scaleMode));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [tab, yearsAgo, scaleMode, jumpOpen, handleSelectTab]);

  const phase = useMemo(() => getStoryPhase(tab, yearsAgo), [tab, yearsAgo]);
  const tabPhases = useMemo(() => STORY_PHASES.filter((p) => p.tab === tab), [tab]);
  const phaseIdx = tabPhases.findIndex((p) => p.id === phase.id);
  const metrics = useMemo(() => getMetricsAt(yearsAgo), [yearsAgo]);
  const timeDisplay = useMemo(() => formatTimeAgo(yearsAgo), [yearsAgo]);

  const handleTogglePlay = () => {
    setIsPlaying((playing) => {
      if (!playing && yearsAgo <= 1) {
        // Restart cleanly from start of current tab if already at Present Day
        setYearsAgo(TAB_BOUNDS[tab].maxYearsAgo);
      }
      return !playing;
    });
  };

  const handleScrub = useCallback((nextYearsAgo: number) => {
    setIsPlaying(false);
    setYearsAgo(nextYearsAgo);
  }, []);

  const handleStepPhase = (dir: -1 | 1) => {
    setIsPlaying(false);
    const nextIdx = clamp(phaseIdx + dir, 0, tabPhases.length - 1);
    const target = tabPhases[nextIdx];
    const mid = nextIdx === 0 ? target.startYearsAgo : (target.startYearsAgo + target.endYearsAgo) / 2;
    setYearsAgo(mid);
  };

  return (
    <div className={`app-shell app-shell--${tab}`}>
      {/* Sticky Two-Zone Editorial TopBar */}
      <header className={`topbar ${scrolled ? 'is-scrolled' : ''}`}>
        <div className="topbar-inner">
          <div className="brand">
            <AppMark size={26} />
            <div className="brand-text">
              <span className="brand-name">Deep Time</span>
              <span className="brand-tag">13.8 Billion Years</span>
            </div>
          </div>

          <nav className="tab-nav" role="tablist" aria-label="Timeline zoom levels">
            {(['universe', 'life', 'humanity'] as TabId[]).map((t, idx) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={tab === t}
                className={`tab-btn tab-btn--${t} ${tab === t ? 'is-active' : ''}`}
                onClick={() => handleSelectTab(t)}
              >
                <span className="tab-step">{idx + 1}</span>
                <span className="tab-copy">
                  <span className="tab-label">{TAB_BOUNDS[t].label}</span>
                  <span className="tab-span">{TAB_BOUNDS[t].spanLabel}</span>
                </span>
              </button>
            ))}
          </nav>

          <button
            type="button"
            className="topbar-jump-btn"
            onClick={() => setJumpOpen(true)}
            aria-label="Jump to an exact date"
          >
            <CalendarSearch size={15} />
            <span>Jump to Date</span>
          </button>
        </div>
      </header>

      <main className="main-container">
        {/* Compact Jan–Dec Cosmic Year Timeline — visible right alongside the main visual */}
        <CosmicYearTimeline
          yearsAgo={yearsAgo}
          onJump={(targetYearsAgo, targetTab) => {
            setIsPlaying(false);
            setTab(targetTab);
            setYearsAgo(clampYearsForTab(targetTab, targetYearsAgo));
          }}
        />

        {/* Cinematic Hero Stage + Plain-English Editorial Story */}
        <section className="hero-grid" aria-label="Visual stage and era story">
          {/* Left: Luminous Live Cosmos / Rotating Earth Canvas */}
          <div className="visual-card">
            <CosmicStageCanvas
              tab={tab}
              yearsAgo={yearsAgo}
              progress={yearsAgoToProgress(tab, yearsAgo, scaleMode)}
              isPlaying={isPlaying}
              speed={speed}
              onTogglePlay={handleTogglePlay}
              onCycleSpeed={() => setSpeedIdx((i) => (i + 1) % SPEEDS.length)}
              onScrubProgress={(p) => handleScrub(progressToYearsAgo(tab, p, scaleMode))}
              onZoomIntoEarth={() => handleSelectTab('life')}
              onZoomIntoHumanity={() => handleSelectTab('humanity')}
            />

            {/* Minimal floating telemetry inside the dark cinema frame */}
            <div className="stage-hud-top">
              <span className={`stage-badge stage-badge--${tab}`}>
                {tab === 'universe'
                  ? yearsAgo >= 13_780_000_000
                    ? 'Early Universe · Expanding Plasma'
                    : yearsAgo >= 13_450_000_000
                    ? 'Cosmic Web · First Stars Igniting'
                    : yearsAgo >= 5_500_000_000
                    ? `Observable Universe · ${metrics.diameterBillionLy < 1 ? `${Math.round(metrics.diameterBillionLy * 1000)}M` : Math.round(metrics.diameterBillionLy) + 'B'} light-years`
                    : yearsAgo >= 4_100_000_000
                    ? 'Solar System · Birth of Sun & Earth'
                    : 'Milky Way Galaxy · 100,000 light-years'
                  : tab === 'life'
                  ? `${getPaleoContinentLabel(yearsAgo)} · ${Math.round(metrics.earthTempC)}°C`
                  : `Planet Earth · ${metrics.continentsSettled} of 6 Continents Settled`}
              </span>
            </div>

            {/* Dominant Life Form museum specimen inset (appears once life forms on Earth) */}
            <DominantLifeInset tab={tab} yearsAgo={yearsAgo} phase={phase} />
          </div>

          {/* Right: Editorial Story & Era Details */}
          <div className="story-panel">
            <div className="story-meta-row">
              <span className={`eyebrow eyebrow--${tab}`}>
                {TAB_BOUNDS[tab].label} · {phase.superEra}
              </span>
              <div className="chapter-nav">
                <button
                  type="button"
                  className="chapter-btn"
                  disabled={phaseIdx <= 0}
                  onClick={() => handleStepPhase(-1)}
                  aria-label="Previous era"
                  title="Previous era"
                >
                  <ChevronLeft size={15} />
                </button>
                <span className="chapter-count">
                  {phaseIdx + 1} / {tabPhases.length}
                </span>
                <button
                  type="button"
                  className="chapter-btn"
                  disabled={phaseIdx >= tabPhases.length - 1}
                  onClick={() => handleStepPhase(1)}
                  aria-label="Next era"
                  title="Next era"
                >
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>

            {/* Monumental Time Readout */}
            <div className="time-readout">
              <h1 className="time-main">{timeDisplay.main}</h1>
              <p className="time-sub">{timeDisplay.sub}</p>
            </div>

            {/* Warm Plain-English Summary */}
            <div className="story-copy">
              <h2 className="story-headline">{phase.headline}</h2>
              <p className="story-summary">{phase.summary}</p>
              <div className="wonder-note">
                <Sparkles size={14} className="wonder-icon" />
                <span>{phase.wonderNote}</span>
              </div>
            </div>

            {/* Era, Dominant Life Form & Defining Trait */}
            <div className="era-facts">
              <div className="fact-row">
                <div className="fact-cell">
                  <span className="fact-label">Phase / Era</span>
                  <span className="fact-value">{phase.eraName}</span>
                </div>
                <div className="fact-cell fact-cell--dominant">
                  <span className="fact-label">{phase.dominantLabel}</span>
                  <div className="dominant-wrap">
                    <span className="dominant-icon-box">
                      <DominantIcon icon={phase.dominantIcon} color={phase.accentHex} />
                    </span>
                    <span className="fact-value">{phase.dominantForm}</span>
                  </div>
                </div>
              </div>

              <div className="fact-defining">
                <span className="fact-label">What Defines This Era</span>
                <span className="fact-value fact-value--light">{phase.definingTrait}</span>
              </div>
            </div>
          </div>
        </section>

        {/* Unified Scrubber, Movie Controls & Nested True-Scale Ribbon */}
        <TimelineScrubber
          tab={tab}
          yearsAgo={yearsAgo}
          scaleMode={scaleMode}
          isPlaying={isPlaying}
          speed={speed}
          autoZoom={autoZoom}
          onChangeYearsAgo={handleScrub}
          onChangeTab={handleSelectTab}
          onChangeScaleMode={setScaleMode}
          onTogglePlay={handleTogglePlay}
          onCycleSpeed={() => setSpeedIdx((i) => (i + 1) % SPEEDS.length)}
          onToggleAutoZoom={() => setAutoZoom((v) => !v)}
          onRestart={() => {
            setYearsAgo(TAB_BOUNDS[tab].maxYearsAgo);
          }}
          onOpenDateJump={() => setJumpOpen(true)}
        />

        {/* Interactive D3 Graphs */}
        <MetricsCharts
          tab={tab}
          yearsAgo={yearsAgo}
          scaleMode={scaleMode}
          metrics={metrics}
          onScrubYearsAgo={handleScrub}
        />
      </main>

      <footer className="site-footer">
        <div className="footer-inner">
          <span className="footer-note">
            Deep Time · Shortcuts: <kbd>Space</kbd> play/pause · <kbd>←</kbd> <kbd>→</kbd> scrub · <kbd>/</kbd> exact date · <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> zoom
          </span>
          <span className="footer-note">Approximate scientific estimates curated for visual perspective</span>
        </div>
      </footer>

      <DateJumpModal
        open={jumpOpen}
        onClose={() => setJumpOpen(false)}
        onJump={(targetYearsAgo, targetTab) => {
          setIsPlaying(false);
          setTab(targetTab);
          setYearsAgo(clampYearsForTab(targetTab, targetYearsAgo));
        }}
      />
    </div>
  );
};

export default App;
