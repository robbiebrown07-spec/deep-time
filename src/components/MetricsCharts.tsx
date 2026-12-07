import React, { useMemo, useState } from 'react';
import { scaleLinear, scaleLog } from 'd3-scale';
import { area, curveMonotoneX, line } from 'd3-shape';
import { CosmicMetrics, DataPoint, ScaleMode, TabId } from '../types';
import {
  COSMIC_TEMP_SERIES,
  GALAXIES_SERIES,
  MILESTONES,
  OXYGEN_SERIES,
  POPULATION_SERIES,
  REACH_SERIES,
  SPECIES_SERIES,
  STARS_SERIES,
  interpolateSeries,
} from '../data/timelineData';
import {
  clamp,
  formatBigCount,
  formatCompactTime,
  formatTemperature,
  progressToYearsAgo,
  yearsAgoToProgress,
} from '../lib/timeScale';

interface MetricsChartsProps {
  tab: TabId;
  yearsAgo: number;
  scaleMode: ScaleMode;
  metrics: CosmicMetrics;
  onScrubYearsAgo: (yearsAgo: number) => void;
}

interface EditorialChartProps {
  id: string;
  tab: TabId;
  title: string;
  lede: string;
  currentValueLabel: string;
  unitNote: string;
  accent: string;
  series: DataPoint[];
  yearsAgo: number;
  scaleMode: ScaleMode;
  yMode: 'linear' | 'log';
  logMin?: number;
  allowYToggle?: boolean;
  extinctionMarkers?: Array<{ yearsAgo: number; label: string }>;
  formatTick: (v: number) => string;
  onScrubYearsAgo: (yearsAgo: number) => void;
}

const CHART_W = 540;
const CHART_H = 196;
const PAD = { top: 18, right: 16, bottom: 28, left: 58 };

const EditorialChart: React.FC<EditorialChartProps> = ({
  id,
  tab,
  title,
  lede,
  currentValueLabel,
  unitNote,
  accent,
  series,
  yearsAgo,
  scaleMode,
  yMode: defaultYMode,
  logMin = 1,
  allowYToggle = false,
  extinctionMarkers = [],
  formatTick,
  onScrubYearsAgo,
}) => {
  const [yMode, setYMode] = useState<'linear' | 'log'>(defaultYMode);
  const [isDragging, setIsDragging] = useState(false);

  const innerW = CHART_W - PAD.left - PAD.right;
  const innerH = CHART_H - PAD.top - PAD.bottom;

  // Sample dense points across the active tab's scrubber progress [0..1]
  // so the chart X-axis ALWAYS matches the timeline scrubber 1-to-1!
  const sampled = useMemo(() => {
    const count = 90;
    const pts: Array<{ p: number; yearsAgo: number; value: number }> = [];
    for (let i = 0; i <= count; i++) {
      const p = i / count;
      const yAgo = progressToYearsAgo(tab, p, scaleMode);
      const val = interpolateSeries(series, yAgo, yMode === 'log');
      pts.push({ p, yearsAgo: yAgo, value: val });
    }
    return pts;
  }, [tab, scaleMode, series, yMode]);

  const maxVal = useMemo(() => Math.max(...sampled.map((d) => d.value), logMin * 10), [sampled, logMin]);

  const xScale = useMemo(() => scaleLinear().domain([0, 1]).range([0, innerW]), [innerW]);

  const logMaxDomain = useMemo(() => Math.pow(10, Math.ceil(Math.log10(maxVal))), [maxVal]);

  const yScale = useMemo(() => {
    if (yMode === 'log') {
      return scaleLog().domain([logMin, logMaxDomain]).range([innerH, 0]).clamp(true);
    }
    return scaleLinear().domain([0, maxVal * 1.08]).range([innerH, 0]).clamp(true);
  }, [yMode, logMin, logMaxDomain, maxVal, innerH]);

  const safeY = (v: number) => yScale(yMode === 'log' ? Math.max(logMin, v) : Math.max(0, v));

  const linePath = useMemo(() => {
    const gen = line<{ p: number; value: number }>()
      .x((d) => xScale(d.p))
      .y((d) => safeY(d.value))
      .curve(curveMonotoneX);
    return gen(sampled) || '';
  }, [sampled, xScale, yScale, yMode, logMin]);

  const areaPath = useMemo(() => {
    const gen = area<{ p: number; value: number }>()
      .x((d) => xScale(d.p))
      .y0(innerH)
      .y1((d) => safeY(d.value))
      .curve(curveMonotoneX);
    return gen(sampled) || '';
  }, [sampled, xScale, yScale, innerH, yMode, logMin]);

  const playheadProgress = yearsAgoToProgress(tab, yearsAgo, scaleMode);
  const playheadX = xScale(playheadProgress);
  const currentRawVal = interpolateSeries(series, yearsAgo, yMode === 'log');
  const playheadY = safeY(currentRawVal);

  const yTicks = useMemo(() => {
    if (yMode === 'log') {
      const minPow = Math.ceil(Math.log10(logMin));
      const maxPow = Math.round(Math.log10(logMaxDomain));
      const step = Math.max(1, Math.ceil((maxPow - minPow) / 3));
      const ticks: number[] = [];
      for (let p = minPow; p <= maxPow; p += step) {
        ticks.push(Math.pow(10, p));
      }
      if (ticks[ticks.length - 1] !== logMaxDomain) ticks.push(logMaxDomain);
      return ticks;
    }
    return yScale.ticks(3);
  }, [yMode, logMin, logMaxDomain, yScale]);

  const xTickProgress = [0, 0.33, 0.67, 1];

  const handlePointerToTime = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * CHART_W - PAD.left;
    const p = clamp(relX / innerW, 0, 1);
    onScrubYearsAgo(progressToYearsAgo(tab, p, scaleMode));
  };

  return (
    <article className="chart-card">
      <div className="chart-header">
        <div className="chart-titles">
          <h3 className="chart-title">{title}</h3>
          <p className="chart-lede">{lede}</p>
        </div>
        <div className="chart-readout">
          <div className="chart-big-num" style={{ color: accent }}>
            {currentValueLabel}
          </div>
          <div className="chart-unit-row">
            <span className="chart-unit-note">{unitNote}</span>
            {allowYToggle && (
              <button
                type="button"
                className="chart-scale-btn"
                onClick={() => setYMode((m) => (m === 'linear' ? 'log' : 'linear'))}
                title="Switch between Linear and Logarithmic vertical axis"
              >
                {yMode === 'log' ? 'Log axis' : 'Linear axis'}
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="chart-svg-wrap">
        <svg
          viewBox={`0 0 ${CHART_W} ${CHART_H}`}
          className="chart-svg"
          role="img"
          aria-label={`${title}: currently ${currentValueLabel}`}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            setIsDragging(true);
            handlePointerToTime(e);
          }}
          onPointerMove={(e) => {
            if (isDragging) handlePointerToTime(e);
          }}
          onPointerUp={() => setIsDragging(false)}
          onPointerCancel={() => setIsDragging(false)}
        >
          <defs>
            <linearGradient id={`grad-${id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={accent} stopOpacity="0.32" />
              <stop offset="100%" stopColor={accent} stopOpacity="0.01" />
            </linearGradient>
          </defs>

          <g transform={`translate(${PAD.left}, ${PAD.top})`}>
            {/* Subtle horizontal gridlines */}
            {yTicks.map((t, idx) => {
              const ty = yScale(t);
              return (
                <g key={idx}>
                  <line x1={0} x2={innerW} y1={ty} y2={ty} className="chart-gridline" />
                  <text x={-8} y={ty + 3.5} textAnchor="end" className="chart-axis-text">
                    {formatTick(t)}
                  </text>
                </g>
              );
            })}

            {/* Mass extinction vertical hairlines (Life on Earth species chart) */}
            {extinctionMarkers.map((ext) => {
              const p = yearsAgoToProgress(tab, ext.yearsAgo, scaleMode);
              const ex = xScale(p);
              return (
                <g key={ext.label} className="chart-extinction">
                  <line x1={ex} x2={ex} y1={0} y2={innerH} stroke="#d96259" strokeDasharray="2 3" strokeOpacity="0.55" />
                  <circle cx={ex} cy={4} r={2.2} fill="#d96259" opacity="0.8" />
                </g>
              );
            })}

            {/* Area + curve */}
            <path d={areaPath} fill={`url(#grad-${id})`} />
            <path d={linePath} fill="none" stroke={accent} strokeWidth="2.1" />

            {/* Live playhead hairline & glowing dot */}
            <line x1={playheadX} x2={playheadX} y1={0} y2={innerH} stroke="rgba(243,239,230,0.45)" strokeWidth="1" />
            <circle cx={playheadX} cy={playheadY} r={6.5} fill={accent} opacity="0.24" />
            <circle cx={playheadX} cy={playheadY} r={3.5} fill={accent} stroke="#07090d" strokeWidth="1.5" />

            {/* X-axis ticks */}
            {xTickProgress.map((p) => {
              const yAgo = progressToYearsAgo(tab, p, scaleMode);
              const tx = xScale(p);
              const anchor = p === 0 ? 'start' : p === 1 ? 'end' : 'middle';
              return (
                <text key={p} x={tx} y={innerH + 18} textAnchor={anchor} className="chart-axis-text">
                  {formatCompactTime(yAgo)}
                </text>
              );
            })}
          </g>
        </svg>
      </div>

      {/* Accessible visually-hidden summary table */}
      <table className="sr-only">
        <caption>{title}</caption>
        <thead>
          <tr>
            <th>Time</th>
            <th>Value</th>
          </tr>
        </thead>
        <tbody>
          {series.slice(0, 6).map((pt) => (
            <tr key={pt.yearsAgo}>
              <td>{formatCompactTime(pt.yearsAgo)}</td>
              <td>{formatTick(pt.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </article>
  );
};

export const MetricsCharts: React.FC<MetricsChartsProps> = ({
  tab,
  yearsAgo,
  scaleMode,
  metrics,
  onScrubYearsAgo,
}) => {
  const extinctionMarkers = useMemo(
    () =>
      MILESTONES.filter((m) => m.tab === 'life' && m.isExtinction).map((m) => ({
        yearsAgo: m.yearsAgo,
        label: m.shortLabel,
      })),
    []
  );

  return (
    <section className="charts-section" aria-label="Scale and growth graphs">
      <div className="section-heading-row">
        <div>
          <span className="eyebrow">By the Numbers</span>
          <h2 className="section-title">
            {tab === 'universe'
              ? 'How the cosmos grew from nothing to trillions'
              : tab === 'life'
              ? 'How life multiplied — and survived five mass extinctions'
              : 'How a small African species filled the globe'}
          </h2>
        </div>
        <p className="section-hint">Click or drag any chart to travel through time.</p>
      </div>

      {tab === 'universe' && (
        <div className="charts-grid charts-grid--3">
          <EditorialChart
            id="stars"
            tab="universe"
            title="Stars in the Observable Universe"
            lede="After 200 million dark years, star birth surged to roughly 200 sextillion suns."
            currentValueLabel={formatBigCount(metrics.stars, 'stars')}
            unitNote="estimated stars"
            accent="#e6b96a"
            series={STARS_SERIES}
            yearsAgo={yearsAgo}
            scaleMode={scaleMode}
            yMode="linear"
            formatTick={(v) => (v === 0 ? '0' : `${Math.round(v / 1e21)}×10²¹`)}
            onScrubYearsAgo={onScrubYearsAgo}
          />
          <EditorialChart
            id="galaxies"
            tab="universe"
            title="Galaxies Formed"
            lede="Gravity gathered newborn stars into swirling galaxies — eventually two trillion."
            currentValueLabel={formatBigCount(metrics.galaxies, 'galaxies')}
            unitNote="galaxies"
            accent="#8cbcf2"
            series={GALAXIES_SERIES}
            yearsAgo={yearsAgo}
            scaleMode={scaleMode}
            yMode="linear"
            formatTick={(v) => (v === 0 ? '0' : v >= 1e12 ? `${(v / 1e12).toFixed(1)}T` : `${Math.round(v / 1e9)}B`)}
            onScrubYearsAgo={onScrubYearsAgo}
          />
          <EditorialChart
            id="cosmic-temp"
            tab="universe"
            title="Temperature of Space"
            lede="As space stretched outward, the universe cooled from blinding plasma to near absolute zero."
            currentValueLabel={formatTemperature(metrics.temperatureK)}
            unitNote={`${metrics.temperatureK < 10 ? metrics.temperatureK.toFixed(1) : Math.round(metrics.temperatureK).toLocaleString()} Kelvin`}
            accent="#eb8a5a"
            series={COSMIC_TEMP_SERIES}
            yearsAgo={yearsAgo}
            scaleMode={scaleMode}
            yMode="log"
            logMin={2}
            formatTick={(v) =>
              v >= 1e9
                ? `${(v / 1e9).toFixed(0)}B K`
                : v >= 1e6
                ? `${(v / 1e6).toFixed(0)}M K`
                : v >= 1000
                ? `${Math.round(v / 1000)}K`
                : `${Math.round(v)} K`
            }
            onScrubYearsAgo={onScrubYearsAgo}
          />
        </div>
      )}

      {tab === 'life' && (
        <div className="charts-grid charts-grid--2">
          <EditorialChart
            id="species"
            tab="life"
            title="Estimated Living Species on Earth"
            lede="Biodiversity bloomed after the Cambrian explosion — dashed red lines mark the five great mass extinctions."
            currentValueLabel={formatBigCount(metrics.species, 'species')}
            unitNote="estimated species"
            accent="#58c4a8"
            series={SPECIES_SERIES}
            yearsAgo={yearsAgo}
            scaleMode={scaleMode}
            yMode="linear"
            logMin={100}
            allowYToggle
            extinctionMarkers={extinctionMarkers}
            formatTick={(v) => (v === 0 ? '0' : v >= 1e6 ? `${(v / 1e6).toFixed(0)}M` : `${Math.round(v / 1000)}K`)}
            onScrubYearsAgo={onScrubYearsAgo}
          />
          <EditorialChart
            id="oxygen"
            tab="life"
            title="Oxygen in Earth's Air"
            lede="Early Earth had no breathable oxygen until tiny ocean microbes transformed the sky."
            currentValueLabel={`${metrics.oxygenPct < 1 ? metrics.oxygenPct.toFixed(1) : Math.round(metrics.oxygenPct)}%`}
            unitNote="today is 21%"
            accent="#76b9f0"
            series={OXYGEN_SERIES}
            yearsAgo={yearsAgo}
            scaleMode={scaleMode}
            yMode="linear"
            formatTick={(v) => `${Math.round(v)}%`}
            onScrubYearsAgo={onScrubYearsAgo}
          />
        </div>
      )}

      {tab === 'humanity' && (
        <div className="charts-grid charts-grid--2">
          <EditorialChart
            id="population"
            tab="humanity"
            title="Number of People on Earth"
            lede="For most of human history, fewer people lived on all of Earth than live in one modern city."
            currentValueLabel={formatBigCount(metrics.humanPopulation, 'people')}
            unitNote="people alive"
            accent="#eb8a5a"
            series={POPULATION_SERIES}
            yearsAgo={yearsAgo}
            scaleMode={scaleMode}
            yMode="log"
            logMin={10_000}
            allowYToggle
            formatTick={(v) => (v >= 1e9 ? `${(v / 1e9).toFixed(0)}B` : v >= 1e6 ? `${Math.round(v / 1e6)}M` : `${Math.round(v / 1000)}K`)}
            onScrubYearsAgo={onScrubYearsAgo}
          />
          <EditorialChart
            id="reach"
            tab="humanity"
            title="Global Reach & Shared Knowledge"
            lede={`Humans now live on ${metrics.continentsSettled} of 6 habitable continents, linked by language, farming, writing, and global connection.`}
            currentValueLabel={`${metrics.continentsSettled} / 6`}
            unitNote="habitable continents settled"
            accent="#e6b96a"
            series={REACH_SERIES}
            yearsAgo={yearsAgo}
            scaleMode={scaleMode}
            yMode="linear"
            formatTick={(v) => `${Math.round(v)}%`}
            onScrubYearsAgo={onScrubYearsAgo}
          />
        </div>
      )}
    </section>
  );
};
