import React, { useEffect, useRef, useState } from 'react';
import { geoCircle, geoOrthographic, geoPath } from 'd3-geo';
import { Move, Pause, Play } from 'lucide-react';
import { TabId } from '../types';
import { getCosmos3DSim, renderCosmos3D } from '../lib/cosmos3D';
import {
  getAncientCratonsGeoJSON,
  getTectonicWorld,
  getTransformedPlateGeoJSON,
  PlateId,
} from '../lib/tectonicPlates';
import { clamp, formatCompactTime, yearsAgoToProgress } from '../lib/timeScale';

interface CosmicStageCanvasProps {
  tab: TabId;
  yearsAgo: number;
  progress: number;
  isPlaying: boolean;
  speed: number;
  onTogglePlay: () => void;
  onCycleSpeed: () => void;
  onScrubProgress: (progress: number) => void;
  onZoomIntoEarth: () => void;
  onZoomIntoHumanity: () => void;
}

interface PlayModeCue {
  id: string;
  tab: TabId;
  startYearsAgo: number;
  endYearsAgo: number;
  title: string;
  subtitle: string;
}

/** Curated occasional documentary lower-third labels shown briefly during Play mode */
const PLAY_MODE_CUES: PlayModeCue[] = [
  // Universe
  { id: 'u-bb', tab: 'universe', startYearsAgo: 13_800_000_000, endYearsAgo: 13_799_850_000, title: 'The Big Bang', subtitle: 'Space and time begin' },
  { id: 'u-cmb', tab: 'universe', startYearsAgo: 13_799_720_000, endYearsAgo: 13_750_000_000, title: 'First Light', subtitle: 'The universe turns transparent' },
  { id: 'u-stars', tab: 'universe', startYearsAgo: 13_680_000_000, endYearsAgo: 13_420_000_000, title: 'First Stars', subtitle: 'Gravity ignites the dark' },
  { id: 'u-gal', tab: 'universe', startYearsAgo: 13_250_000_000, endYearsAgo: 10_800_000_000, title: 'Galaxies Form', subtitle: 'Billions of spinning star worlds' },
  { id: 'u-noon', tab: 'universe', startYearsAgo: 10_200_000_000, endYearsAgo: 7_200_000_000, title: 'Cosmic Noon', subtitle: 'Peak age of star birth' },
  { id: 'u-sun', tab: 'universe', startYearsAgo: 5_200_000_000, endYearsAgo: 4_550_000_000, title: 'Our Sun Ignites', subtitle: 'A golden planet disk swirls to life' },
  { id: 'u-mw', tab: 'universe', startYearsAgo: 4_100_000_000, endYearsAgo: 800_000_000, title: 'The Milky Way', subtitle: 'Our home spiral galaxy' },
  // Life on Earth
  { id: 'l-molten', tab: 'life', startYearsAgo: 4_540_000_000, endYearsAgo: 4_050_000_000, title: 'Molten Earth', subtitle: 'Magma ocean and cooling crust' },
  { id: 'l-oceans', tab: 'life', startYearsAgo: 3_880_000_000, endYearsAgo: 3_000_000_000, title: 'First Oceans & Life', subtitle: 'Microbes in an ancient water world' },
  { id: 'l-oxygen', tab: 'life', startYearsAgo: 2_550_000_000, endYearsAgo: 2_000_000_000, title: 'Oxygen Fills the Sky', subtitle: 'Blue oceans and breathable air' },
  { id: 'l-rodinia', tab: 'life', startYearsAgo: 1_050_000_000, endYearsAgo: 790_000_000, title: 'Rodinia', subtitle: 'An early supercontinent forms' },
  { id: 'l-snowball', tab: 'life', startYearsAgo: 725_000_000, endYearsAgo: 625_000_000, title: 'Snowball Earth', subtitle: 'Ice sheets span the globe' },
  { id: 'l-cambrian', tab: 'life', startYearsAgo: 560_000_000, endYearsAgo: 455_000_000, title: 'Cambrian Explosion', subtitle: 'Complex animal life blooms' },
  { id: 'l-forests', tab: 'life', startYearsAgo: 400_000_000, endYearsAgo: 325_000_000, title: 'First Forests', subtitle: 'Green life claims the continents' },
  { id: 'l-pangaea', tab: 'life', startYearsAgo: 275_000_000, endYearsAgo: 205_000_000, title: 'Pangaea', subtitle: 'One supercontinent from pole to pole' },
  { id: 'l-dinos', tab: 'life', startYearsAgo: 170_000_000, endYearsAgo: 92_000_000, title: 'Age of Dinosaurs', subtitle: 'Pangaea splits and oceans open' },
  { id: 'l-impact', tab: 'life', startYearsAgo: 71_000_000, endYearsAgo: 58_000_000, title: 'Asteroid Impact', subtitle: 'Dinosaurs vanish, mammals rise' },
  { id: 'l-ice', tab: 'life', startYearsAgo: 4_500_000, endYearsAgo: 500_000, title: 'Ice Ages', subtitle: 'Modern continents take shape' },
  // Humanity
  { id: 'h-origin', tab: 'humanity', startYearsAgo: 300_000, endYearsAgo: 215_000, title: 'First Humans', subtitle: 'Homo sapiens in East Africa' },
  { id: 'h-out', tab: 'humanity', startYearsAgo: 82_000, endYearsAgo: 52_000, title: 'Out of Africa', subtitle: 'Journeys into Asia and Europe' },
  { id: 'h-americas', tab: 'humanity', startYearsAgo: 22_000, endYearsAgo: 14_000, title: 'Into the Americas', subtitle: 'Crossing Ice Age land bridges' },
  { id: 'h-farming', tab: 'humanity', startYearsAgo: 12_500, endYearsAgo: 8_500, title: 'Dawn of Farming', subtitle: 'First villages and harvests' },
  { id: 'h-cities', tab: 'humanity', startYearsAgo: 5_800, endYearsAgo: 3_200, title: 'Cities & Writing', subtitle: 'Early civilizations emerge' },
  { id: 'h-connected', tab: 'humanity', startYearsAgo: 700, endYearsAgo: 0, title: 'Connected World', subtitle: 'Humanity spans every continent' },
];

interface BgStar {
  x: number;
  y: number;
  z: number;
  size: number;
  hue: string;
  twinkleOffset: number;
}

interface CloudPatch {
  lon: number;
  lat: number;
  radiusDeg: number;
  opacity: number;
  speed: number;
}

function createBgStars(count: number): BgStar[] {
  const stars: BgStar[] = [];
  const palette = ['#f7f3e8', '#d4e6ff', '#ffe2ad', '#bfd8ff', '#ffffff'];
  for (let i = 0; i < count; i++) {
    const s1 = Math.sin(i * 12.9898 + 4.1414) * 43758.5453;
    const s2 = Math.sin(i * 78.233 + 1.618) * 43758.5453;
    const s3 = Math.sin(i * 45.164 + 9.21) * 43758.5453;
    const r1 = s1 - Math.floor(s1);
    const r2 = s2 - Math.floor(s2);
    const r3 = s3 - Math.floor(s3);
    stars.push({
      x: (r1 * 2 - 1) * 1.15,
      y: (r2 * 2 - 1) * 1.15,
      z: 0.08 + r3 * 0.92,
      size: 0.45 + Math.pow(r3, 2.5) * 1.55,
      hue: palette[i % palette.length],
      twinkleOffset: r1 * Math.PI * 2,
    });
  }
  return stars;
}

function createClouds(count: number): CloudPatch[] {
  const clouds: CloudPatch[] = [];
  for (let i = 0; i < count; i++) {
    const s1 = Math.sin(i * 37.2 + 1.9) * 43758.5453;
    const s2 = Math.sin(i * 91.7 + 4.3) * 43758.5453;
    const s3 = Math.sin(i * 19.4 + 8.1) * 43758.5453;
    const r1 = s1 - Math.floor(s1);
    const r2 = s2 - Math.floor(s2);
    const r3 = s3 - Math.floor(s3);
    clouds.push({
      lon: r1 * 360 - 180,
      lat: (r2 - 0.5) * 125,
      radiusDeg: 7 + r3 * 13,
      opacity: 0.08 + r3 * 0.1,
      speed: 1.2 + r1 * 1.4,
    });
  }
  return clouds;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp(t, 0, 1);
}

function wrapDegDelta(delta: number): number {
  let d = (((delta + 180) % 360) + 360) % 360 - 180;
  if (d < -180) d += 360;
  return d;
}

function getTargetGlobeFocus(tab: TabId, yearsAgo: number): { lat: number; lon: number } | null {
  if (tab === 'life') {
    if (yearsAgo <= 67_500_000 && yearsAgo >= 63_500_000) return { lat: 21, lon: -89.5 }; // Chicxulub Yucatan
    if (yearsAgo <= 130_000_000 && yearsAgo > 67_500_000) return { lat: -4, lon: 10 }; // Cretaceous South Atlantic & India
    if (yearsAgo <= 185_000_000 && yearsAgo > 130_000_000) return { lat: 6, lon: -6 }; // Jurassic Central Atlantic rift
    if (yearsAgo <= 310_000_000 && yearsAgo > 185_000_000) return { lat: -4, lon: 15 }; // Pangaea C-shape
    if (yearsAgo <= 560_000_000 && yearsAgo > 330_000_000) return { lat: -42, lon: 15 }; // Southern Gondwana
    if (yearsAgo <= 1_150_000_000 && yearsAgo > 730_000_000) return { lat: 0, lon: 0 }; // Rodinia around Laurentia
    if (yearsAgo <= 2_100_000_000 && yearsAgo > 1_300_000_000) return { lat: 4, lon: -4 }; // Columbia/Nuna
    if (yearsAgo <= 4_000_000 && yearsAgo > 300_000) return { lat: 4, lon: 24 };
    return null;
  }

  if (tab === 'humanity') {
    if (yearsAgo > 105_000) return { lat: 2, lon: 24 };
    if (yearsAgo > 58_000) return { lat: 18, lon: 54 };
    if (yearsAgo > 36_000) return { lat: 6, lon: 108 };
    if (yearsAgo > 12_500) return { lat: 22, lon: -96 };
    if (yearsAgo > 3_500) return { lat: 28, lon: 42 };
    if (yearsAgo > 1_200) return { lat: 28, lon: 34 };
    if (yearsAgo > 260) return { lat: 16, lon: -24 };
    return null;
  }

  return null;
}

function getPlateFillColor(
  plateId: PlateId,
  yearsAgo: number,
  hadeanFactor: number,
  greenLandFactor: number
): string {
  if (hadeanFactor > 0.2) {
    return `rgb(${Math.round(lerp(56, 78, hadeanFactor))}, ${Math.round(lerp(42, 34, hadeanFactor))}, ${Math.round(
      lerp(36, 28, hadeanFactor)
    )})`;
  }

  // Modern glacier-covered polar plates (Antarctica stayed green & ice-free until ~34M ya!)
  if (plateId === 'antarctica' && yearsAgo < 34_000_000) {
    return '#d7e3ee';
  }
  if (plateId === 'greenland' && yearsAgo < 15_000_000) {
    return '#ccdbe8';
  }

  // Barren ochre rocky cratons before plants colonize land (~460M ya)
  const barren: [number, number, number] = [138, 102, 74];

  // Lush living biomes once land plants & forests thrive
  let living: [number, number, number] = [56, 114, 72];
  if (yearsAgo < 65_000_000) {
    if (plateId === 'arabia') living = [166, 140, 102];
    else if (plateId === 'australia') living = [148, 118, 84];
    else if (plateId === 'africa') living = [94, 120, 74];
    else if (plateId === 'southAmerica') living = [48, 112, 66];
    else if (plateId === 'india') living = [76, 116, 68];
    else living = [58, 108, 70];
  } else if (yearsAgo < 300_000_000) {
    // Lush warm Mesozoic & Paleozoic emerald (including green temperate Antarctica!)
    living = plateId === 'africa' || plateId === 'arabia' ? [82, 116, 70] : [52, 112, 68];
  }

  const r = Math.round(lerp(barren[0], living[0], greenLandFactor));
  const g = Math.round(lerp(barren[1], living[1], greenLandFactor));
  const b = Math.round(lerp(barren[2], living[2], greenLandFactor));
  return `rgb(${r}, ${g}, ${b})`;
}

export const CosmicStageCanvas: React.FC<CosmicStageCanvasProps> = ({
  tab,
  yearsAgo,
  progress,
  isPlaying,
  speed,
  onTogglePlay,
  onCycleSpeed,
  onScrubProgress,
  onZoomIntoEarth,
  onZoomIntoHumanity,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageScrubRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({ tab, yearsAgo, isPlaying, speed });
  stateRef.current = { tab, yearsAgo, isPlaying, speed };

  const [isDraggingGlobe, setIsDraggingGlobe] = useState(false);
  const [hasSpunGlobe, setHasSpunGlobe] = useState(false);
  const [isDraggingScrub, setIsDraggingScrub] = useState(false);
  const [isZoomingScale, setIsZoomingScale] = useState(false);

  // Occasional documentary lower-third title card shown briefly during Play mode
  const [activePlayCue, setActivePlayCue] = useState<{
    id: string;
    title: string;
    subtitle: string;
    visible: boolean;
  } | null>(null);
  const shownCueIdsRef = useRef<Set<string>>(new Set());
  const lastCueTabRef = useRef<TabId>(tab);
  const cueHideTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isPlaying) {
      shownCueIdsRef.current.clear();
      setActivePlayCue((prev) => (prev ? { ...prev, visible: false } : null));
      if (cueHideTimerRef.current) {
        window.clearTimeout(cueHideTimerRef.current);
        cueHideTimerRef.current = null;
      }
      return;
    }

    if (tab !== lastCueTabRef.current) {
      lastCueTabRef.current = tab;
      shownCueIdsRef.current.clear();
    }

    if (isZoomingScale) {
      setActivePlayCue((prev) => (prev ? { ...prev, visible: false } : null));
      return;
    }

    const match = PLAY_MODE_CUES.find(
      (c) =>
        c.tab === tab &&
        yearsAgo <= c.startYearsAgo &&
        yearsAgo >= c.endYearsAgo &&
        !shownCueIdsRef.current.has(c.id)
    );

    if (match) {
      shownCueIdsRef.current.add(match.id);
      if (cueHideTimerRef.current) {
        window.clearTimeout(cueHideTimerRef.current);
      }
      setActivePlayCue({
        id: match.id,
        title: match.title,
        subtitle: match.subtitle,
        visible: true,
      });
      const holdMs = Math.round(clamp(2800 / Math.max(0.75, speed * 0.85), 1900, 3200));
      cueHideTimerRef.current = window.setTimeout(() => {
        setActivePlayCue((prev) => (prev && prev.id === match.id ? { ...prev, visible: false } : prev));
      }, holdMs);
    }
  }, [isPlaying, isZoomingScale, tab, yearsAgo, speed]);

  useEffect(() => {
    return () => {
      if (cueHideTimerRef.current) window.clearTimeout(cueHideTimerRef.current);
    };
  }, []);

  const parallaxRef = useRef({ targetX: 0, targetY: 0, curX: 0, curY: 0 });

  // Interactive 2-axis globe camera in geographic degrees [camLonDeg, camLatDeg]
  // Note: d3 geoOrthographic.rotate([-lon, -lat]) places (lon, lat) dead-center!
  const globeCtrlRef = useRef({
    camLonDeg: 22,
    camLatDeg: 6,
    velLon: 0,
    velLat: 0,
    dragging: false,
    userControlled: false,
    lastX: 0,
    lastY: 0,
    lastUserInteractMs: 0,
    lastTrackedYearsAgo: yearsAgo,
    lastTrackedTab: tab,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cosmosSim = getCosmos3DSim();
    const world = getTectonicWorld();
    const bgStars = createBgStars(220);
    const clouds = createClouds(26);

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let animTime = 0;
    let lastTs = performance.now();

    const targetZoomFor = (t: TabId) => (t === 'universe' ? 0 : t === 'life' ? 1 : 2);
    const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

    let currentZoom = targetZoomFor(stateRef.current.tab);
    let zoomAnim = {
      from: currentZoom,
      to: currentZoom,
      elapsed: 1,
      duration: 1,
      active: false,
    };
    let lastRequestedTarget = currentZoom;
    let lastNonZeroDir = 1; // +1 = zooming in, -1 = zooming out
    let lastUniverseYearsAgo = stateRef.current.yearsAgo;
    let reportedZooming = false;

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      const { tab: activeTab, yearsAgo: currentYearsAgo, isPlaying: playingNow, speed: playSpeed } = stateRef.current;

      const targetZoom = targetZoomFor(activeTab);
      if (targetZoom !== lastRequestedTarget) {
        lastRequestedTarget = targetZoom;
        if (reducedMotion) {
          currentZoom = targetZoom;
          zoomAnim.active = false;
        } else {
          const span = Math.abs(targetZoom - currentZoom);
          lastNonZeroDir = targetZoom > currentZoom ? 1 : -1;
          zoomAnim = {
            from: currentZoom,
            to: targetZoom,
            elapsed: 0,
            // Deliberate documentary Powers-of-Ten timing:
            // Universe <-> Earth: ~2.1s | Life <-> Humanity: ~1.75s | Universe <-> Humanity: ~2.8s
            duration: span > 1.2 ? 2.8 : targetZoom === 2 || currentZoom > 1.2 ? 1.75 : 2.1,
            active: span > 0.005,
          };
        }
      }

      // Track the exact Universe timestamp whenever on Universe tab so diving IN never cuts on frame 1!
      if (activeTab === 'universe') {
        lastUniverseYearsAgo = currentYearsAgo;
      }

      const prevZoom = currentZoom;
      if (zoomAnim.active) {
        zoomAnim.elapsed += dt;
        const rawT = clamp(zoomAnim.elapsed / zoomAnim.duration, 0, 1);
        const eased = easeInOutCubic(rawT);
        currentZoom = lerp(zoomAnim.from, zoomAnim.to, eased);
        if (rawT >= 1) {
          currentZoom = zoomAnim.to;
          zoomAnim.active = false;
        }
      } else {
        currentZoom = targetZoom;
      }

      if (zoomAnim.active !== reportedZooming) {
        reportedZooming = zoomAnim.active;
        setIsZoomingScale(reportedZooming);
      }

      const zoomVel = dt > 0.0001 ? (currentZoom - prevZoom) / dt : 0;
      const zoomSpeedAbs = Math.abs(zoomVel);

      if (!reducedMotion) {
        animTime += dt;
        // Stars accelerate forward when zooming IN and stream backward when zooming OUT!
        const baseStarSpeed = playingNow ? 0.065 * playSpeed : 0.01;
        const zoomStarBoost = zoomVel * 0.42;
        const totalStarStep = dt * (baseStarSpeed + zoomStarBoost);
        for (let i = 0; i < bgStars.length; i++) {
          const st = bgStars[i];
          st.z -= totalStarStep;
          if (st.z <= 0.04) st.z += 0.96;
          else if (st.z >= 1.0) st.z -= 0.96;
        }
      }

      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.max(1, Math.floor(rect.width * dpr));
      const targetH = Math.max(1, Math.floor(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      const w = rect.width;
      const h = rect.height;
      const cx = w * 0.5;
      const cy = h * 0.5;
      const minDim = Math.min(w, h);

      const pRef = parallaxRef.current;
      pRef.curX += (pRef.targetX - pRef.curX) * Math.min(1, dt * 4);
      pRef.curY += (pRef.targetY - pRef.curY) * Math.min(1, dt * 4);

      // 1. Deep obsidian space backdrop
      ctx.fillStyle = '#04060a';
      ctx.fillRect(0, 0, w, h);

      // 2. Continuous 3D forward/backward starfield with subtle radial optical streaks during zooms!
      const starVis =
        currentZoom > 0.25 ? 0.9 : clamp((13_740_000_000 - currentYearsAgo) / 300_000_000, 0, 1) * 0.58;
      if (starVis > 0.01) {
        const starStreak = reducedMotion ? 0 : clamp(zoomSpeedAbs * 0.45, 0, 0.85);
        ctx.save();
        for (let i = 0; i < bgStars.length; i++) {
          const st = bgStars[i];
          const invZ = 1 / (0.35 + st.z * 1.45);
          const sx = cx + st.x * w * 0.44 * invZ + pRef.curX * 10 * (1 - st.z);
          const sy = cy + st.y * h * 0.44 * invZ + pRef.curY * 8 * (1 - st.z);
          if (sx < -24 || sx > w + 24 || sy < -24 || sy > h + 24) continue;
          const depthFade = clamp((1 - st.z) * 1.4, 0, 1) * clamp((st.z - 0.05) * 6, 0, 1);
          const twinkle = reducedMotion ? 0.85 : 0.65 + 0.35 * Math.sin(animTime * 1.5 + st.twinkleOffset);
          const alpha = starVis * depthFade * twinkle * 0.78;

          if (starStreak > 0.05) {
            const dx = sx - cx;
            const dy = sy - cy;
            const dist = Math.hypot(dx, dy);
            if (dist > 12) {
              const tail = Math.min(dist * 0.35, (8 + dist * 0.14) * starStreak * (1.2 - st.z * 0.6));
              const ux = dx / dist;
              const uy = dy / dist;
              ctx.globalAlpha = alpha * 0.65;
              ctx.strokeStyle = st.hue;
              ctx.lineWidth = Math.max(0.75, st.size * 0.85);
              ctx.beginPath();
              ctx.moveTo(sx, sy);
              ctx.lineTo(sx - ux * tail, sy - uy * tail);
              ctx.stroke();
            }
          }

          ctx.globalAlpha = alpha;
          ctx.fillStyle = st.hue;
          ctx.beginPath();
          ctx.arc(sx, sy, st.size * (0.55 + (1 - st.z) * 0.8), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // =====================================================================
      // LAYER A: REAL-TIME 3D PARTICLE COSMOLOGY (ZERO STILL PHOTOS!)
      // Camera tracks Earth's 3D coordinate & dives exponentially into it!
      // =====================================================================
      const universeOpacity = clamp(1 - Math.pow(clamp((currentZoom - 0.04) / 0.62, 0, 1), 1.45), 0, 1);
      if (universeOpacity > 0.006) {
        const cosmosTime = activeTab === 'universe' ? currentYearsAgo : lastUniverseYearsAgo;
        const uStoryProgress = yearsAgoToProgress('universe', cosmosTime, 'story');
        renderCosmos3D(ctx, cosmosSim, {
          w,
          h,
          uProgress: uStoryProgress,
          yearsAgo: cosmosTime,
          animTime,
          opacity: universeOpacity,
          diveZoom: clamp(currentZoom, 0, 1),
          diveSpeed: zoomVel,
          parallaxX: pRef.curX,
          parallaxY: pRef.curY,
          reducedMotion,
        });
      }

      // =====================================================================
      // LAYER A.5: POWERS-OF-TEN SOLAR SYSTEM ORBITAL CORRIDOR (currentZoom 0.18 -> 0.82)
      // Visually bridges Milky Way <-> Planet Earth so you watch the Sun & orbital rings
      // expand past the camera as our Pale Blue Dot on the 3rd orbit grows into Planet Earth!
      // =====================================================================
      if (currentZoom > 0.16 && currentZoom < 0.84) {
        const cT = clamp((currentZoom - 0.18) / 0.62, 0, 1);
        const envIn = clamp(cT / 0.24, 0, 1);
        const envOut = clamp((1 - cT) / 0.28, 0, 1);
        const corridorAlpha = envIn * envOut;

        if (corridorAlpha > 0.01) {
          // Exponentially expand Earth's orbital radius from 16px (galactic scale) -> 2.8 * minDim (planetary arrival)
          const earthOrbitRx = minDim * 0.032 * Math.pow(95, cT);
          const orbitTilt = 0.44;
          const earthOrbitRy = earthOrbitRx * orbitTilt;

          // Place the Sun at the left focus so Earth's 3rd orbit passes cleanly RIGHT THROUGH screen center (cx, cy)!
          const sunX = cx - earthOrbitRx;
          const sunY = cy;

          ctx.save();
          ctx.globalAlpha = corridorAlpha;

          // Subtle concentric planetary orbits (Mercury 0.39, Venus 0.72, Earth 1.00, Mars 1.52 AU)
          const orbits = [
            { au: 0.39, color: 'rgba(235, 198, 146, 0.26)', width: 0.8, isEarth: false },
            { au: 0.72, color: 'rgba(238, 214, 174, 0.32)', width: 0.9, isEarth: false },
            { au: 1.0, color: 'rgba(88, 196, 168, 0.68)', width: 1.4, isEarth: true },
            { au: 1.52, color: 'rgba(224, 146, 114, 0.24)', width: 0.8, isEarth: false },
          ];

          for (const orb of orbits) {
            const rx = earthOrbitRx * orb.au;
            const ry = earthOrbitRy * orb.au;
            ctx.strokeStyle = orb.color;
            ctx.lineWidth = orb.width;
            ctx.beginPath();
            ctx.ellipse(sunX, sunY, rx, ry, 0, 0, Math.PI * 2);
            ctx.stroke();

            // Tiny companion inner planets gliding along their orbits
            if (!orb.isEarth && rx > 18 && rx < minDim * 2.2) {
              const pAng = orb.au * 4.2 + (reducedMotion ? 0 : animTime * (0.4 / orb.au));
              const px = sunX + Math.cos(pAng) * rx;
              const py = sunY + Math.sin(pAng) * ry;
              if (px > -12 && px < w + 12 && py > -12 && py < h + 12) {
                ctx.fillStyle = orb.au < 1 ? '#e8cfa6' : '#e09574';
                ctx.beginPath();
                ctx.arc(px, py, clamp(2 + cT * 3.5, 1.5, 4.5), 0, Math.PI * 2);
                ctx.fill();
              }
            }
          }

          // Luminous Golden Sun at the orbital focus (sweeps smoothly off-left as we dive onto Earth!)
          if (sunX > -minDim * 0.9) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const sunR = clamp(10 + earthOrbitRx * 0.22, 10, minDim * 0.42);
            const sunG = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, sunR);
            sunG.addColorStop(0, `rgba(255, 253, 240, ${corridorAlpha * 0.95})`);
            sunG.addColorStop(0.24, `rgba(255, 214, 134, ${corridorAlpha * 0.72})`);
            sunG.addColorStop(0.58, `rgba(238, 152, 72, ${corridorAlpha * 0.22})`);
            sunG.addColorStop(1, 'rgba(238, 152, 72, 0)');
            ctx.fillStyle = sunG;
            ctx.beginPath();
            ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          // Luminous Pale Blue Dot seed glowing at (cx, cy) right on the 3rd orbit before the 3D globe expands out of it!
          if (cT < 0.65) {
            const dotFade = clamp(1 - (cT - 0.35) / 0.3, 0, 1);
            const dotR = lerp(3.2, 12, cT / 0.65);
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const dg = ctx.createRadialGradient(cx, cy, 0, cx, cy, dotR * 2.8);
            dg.addColorStop(0, `rgba(218, 255, 246, ${corridorAlpha * dotFade})`);
            dg.addColorStop(0.35, `rgba(88, 196, 168, ${corridorAlpha * dotFade * 0.75})`);
            dg.addColorStop(1, 'rgba(88, 196, 168, 0)');
            ctx.fillStyle = dg;
            ctx.beginPath();
            ctx.arc(cx, cy, dotR * 2.8, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          ctx.restore();
        }
      }

      // =====================================================================
      // LAYER B: RAZOR-SHARP 3D VECTOR EARTH WITH REAL SLIDING TECTONIC PLATES
      // Grows continuously out of the Pale Blue Dot at (cx, cy) on its orbit!
      // And when zooming Life <-> Humanity, executes an orbital close-up dive into East Africa!
      // =====================================================================
      const earthArriveT = clamp((currentZoom - 0.42) / 0.58, 0, 1);
      const earthOpacity = clamp((currentZoom - 0.4) / 0.16, 0, 1);
      if (earthOpacity > 0.008) {
        const ctrl = globeCtrlRef.current;
        const earthYearsAgo = Math.min(currentYearsAgo, 4_540_000_000);
        const isHumanity = currentZoom > 1.38;

        const tabChanged = activeTab !== ctrl.lastTrackedTab;
        const timeDelta = Math.abs(currentYearsAgo - ctrl.lastTrackedYearsAgo);
        const significantTimeMove = activeTab === 'humanity' ? timeDelta > 800 : timeDelta > 1_500_000;
        if (tabChanged || significantTimeMove) {
          ctrl.userControlled = false;
          ctrl.lastTrackedTab = activeTab;
          ctrl.lastTrackedYearsAgo = currentYearsAgo;
        }

        if (!ctrl.dragging) {
          const focus = !ctrl.userControlled ? getTargetGlobeFocus(activeTab, currentYearsAgo) : null;
          if (focus) {
            const easeRate = reducedMotion ? 1 : Math.min(1, dt * 4.4);
            ctrl.camLonDeg += wrapDegDelta(focus.lon - ctrl.camLonDeg) * easeRate;
            ctrl.camLatDeg += (focus.lat - ctrl.camLatDeg) * easeRate;
            ctrl.velLon *= 0.85;
            ctrl.velLat *= 0.85;
          } else {
            ctrl.camLonDeg += ctrl.velLon;
            ctrl.camLatDeg = clamp(ctrl.camLatDeg + ctrl.velLat, -65, 65);
            ctrl.velLon *= 0.92;
            ctrl.velLat *= 0.9;

            const idleMs = now - ctrl.lastUserInteractMs;
            if (!reducedMotion && idleMs > 4000 && !ctrl.userControlled) {
              ctrl.camLonDeg += dt * (isHumanity ? 4.2 : 7.5);
            }
          }
        }

        // Exponential perspective growth from Pale Blue Dot (0.01 * minDim) -> Full Planet (0.37 * minDim)
        const basePlanetRadius = minDim * (0.01 + Math.pow(earthArriveT, 2.2) * 0.36);
        // Orbital Close-Up Dive when transitioning Life on Earth <-> Humanity!
        // Swells smoothly up to 0.62 * minDim (dramatic close-up over East Africa!) then eases to 0.43 interactive globe
        const humT = clamp(currentZoom - 1, 0, 1);
        const orbitalDiveBump = Math.sin(humT * Math.PI) * 0.21;
        const globeRadius =
          currentZoom <= 1
            ? basePlanetRadius
            : minDim * (lerp(0.37, 0.43, humT) + (reducedMotion ? 0 : orbitalDiveBump));

        const hadeanFactor = clamp((earthYearsAgo - 3_900_000_000) / 600_000_000, 0, 1);
        const archeanFactor = clamp(1 - Math.abs(earthYearsAgo - 3_100_000_000) / 900_000_000, 0, 1);
        const oxygenFactor = clamp((2_450_000_000 - earthYearsAgo) / 400_000_000, 0, 1);
        const greenLandFactor = clamp((460_000_000 - earthYearsAgo) / 150_000_000, 0, 1);
        const snowballFactor =
          earthYearsAgo <= 730_000_000 && earthYearsAgo >= 620_000_000
            ? Math.sin(clamp((730_000_000 - earthYearsAgo) / 110_000_000, 0, 1) * Math.PI)
            : 0;
        const asteroidDust =
          earthYearsAgo <= 67_500_000 && earthYearsAgo >= 63_500_000
            ? Math.sin(clamp((67_500_000 - earthYearsAgo) / 4_000_000, 0, 1) * Math.PI)
            : 0;
        const iceAgeFactor =
          earthYearsAgo <= 120_000 && earthYearsAgo >= 10_000
            ? clamp(1 - Math.abs(earthYearsAgo - 22_000) / 55_000, 0.25, 1)
            : earthYearsAgo < 2_600_000
            ? 0.22
            : 0;

        const projection = geoOrthographic()
          .translate([cx, cy])
          .scale(globeRadius)
          .clipAngle(90)
          .rotate([-ctrl.camLonDeg, -ctrl.camLatDeg, 0]);
        const pathGen = geoPath(projection, ctx);

        ctx.save();
        ctx.globalAlpha = earthOpacity;

        // 1. Atmospheric outer Fresnel glow (BBC Planet Earth sapphire limb / fiery Hadean haze)
        const haloGrad = ctx.createRadialGradient(cx, cy, globeRadius * 0.92, cx, cy, globeRadius * 1.24);
        if (hadeanFactor > 0.25) {
          haloGrad.addColorStop(0, `rgba(242, 118, 62, ${0.44 * hadeanFactor})`);
          haloGrad.addColorStop(0.5, `rgba(196, 82, 44, ${0.14 * hadeanFactor})`);
          haloGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        } else {
          const haloRgb = oxygenFactor > 0.4 ? '78, 174, 246' : '106, 186, 168';
          haloGrad.addColorStop(0, `rgba(${haloRgb}, 0.36)`);
          haloGrad.addColorStop(0.45, `rgba(${haloRgb}, 0.11)`);
          haloGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        }
        ctx.fillStyle = haloGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, globeRadius * 1.24, 0, Math.PI * 2);
        ctx.fill();

        // Clip cleanly to the 3D Earth sphere
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, globeRadius, 0, Math.PI * 2);
        ctx.clip();

        // 2. Luminous 3D Sunlit Ocean Sphere Base
        const sunCx = cx - globeRadius * 0.34;
        const sunCy = cy - globeRadius * 0.28;
        const oceanGrad = ctx.createRadialGradient(sunCx, sunCy, globeRadius * 0.08, cx, cy, globeRadius * 1.15);
        if (hadeanFactor > 0.25) {
          oceanGrad.addColorStop(0, '#5a2318');
          oceanGrad.addColorStop(0.55, '#2b120e');
          oceanGrad.addColorStop(1, '#120706');
        } else {
          const oR0 = Math.round(lerp(36, 22, oxygenFactor) + archeanFactor * 14);
          const oG0 = Math.round(lerp(116, 82, oxygenFactor) + archeanFactor * 26);
          const oB0 = Math.round(lerp(106, 152, oxygenFactor) - archeanFactor * 18);

          const oR1 = Math.round(lerp(18, 11, oxygenFactor));
          const oG1 = Math.round(lerp(72, 44, oxygenFactor));
          const oB1 = Math.round(lerp(68, 96, oxygenFactor));

          oceanGrad.addColorStop(0, `rgb(${oR0}, ${oG0}, ${oB0})`);
          oceanGrad.addColorStop(0.62, `rgb(${oR1}, ${oG1}, ${oB1})`);
          oceanGrad.addColorStop(1, '#061529');
        }
        ctx.fillStyle = oceanGrad;
        ctx.fillRect(cx - globeRadius, cy - globeRadius, globeRadius * 2, globeRadius * 2);

        // 3. AUTHENTIC DEEP-TIME CONTINENTS
        // 4.54B -> 1.18B ya: Authentic Hadean basaltic crusts, Archean volcanic cratons, & Columbia (Nuna)
        // 1.18B -> 920M ya : Smooth cross-fade into our 12 mathematically fitted tectonic plates
        // 920M  -> 0 ya    : Exact 12-plate Rodinia -> Gondwana -> Pangaea -> Jurassic -> Cretaceous -> Modern Earth
        const ancientWeight = clamp((earthYearsAgo - 920_000_000) / 260_000_000, 0, 1);
        const plateWeight = clamp((1_180_000_000 - earthYearsAgo) / 260_000_000, 0, 1);

        if (ancientWeight > 0.01) {
          const cratonsGeo = getAncientCratonsGeoJSON(earthYearsAgo);

          // Glowing Hadean magma rifts or Archean shallow coastal shelves
          ctx.save();
          ctx.globalAlpha = earthOpacity * ancientWeight;
          ctx.lineJoin = 'round';
          ctx.lineCap = 'round';
          if (hadeanFactor > 0.2) {
            ctx.strokeStyle = `rgba(255, 132, 46, ${0.88 * hadeanFactor})`;
            ctx.lineWidth = Math.max(2.5, globeRadius * 0.036);
          } else {
            ctx.strokeStyle = 'rgba(56, 186, 198, 0.28)';
            ctx.lineWidth = Math.max(2, globeRadius * 0.03);
          }
          ctx.beginPath();
          pathGen(cratonsGeo);
          ctx.stroke();

          // Filled Hadean cooled basalt islands or barren ochre Archean/Columbia shields
          ctx.beginPath();
          pathGen(cratonsGeo);
          ctx.fillStyle =
            hadeanFactor > 0.2
              ? `rgb(${Math.round(lerp(88, 52, hadeanFactor))}, ${Math.round(lerp(56, 26, hadeanFactor))}, ${Math.round(
                  lerp(42, 22, hadeanFactor)
                )})`
              : 'rgb(138, 102, 74)';
          ctx.fill();
          ctx.strokeStyle = hadeanFactor > 0.2 ? 'rgba(255, 188, 86, 0.78)' : 'rgba(240, 246, 250, 0.16)';
          ctx.lineWidth = hadeanFactor > 0.2 ? 1.1 : 0.7;
          ctx.stroke();
          ctx.restore();
        }

        if (plateWeight > 0.01) {
          const transformedPlates = world.plates.map((plate) => ({
            plate,
            geo: getTransformedPlateGeoJSON(plate, Math.min(earthYearsAgo, 900_000_000)),
          }));

          // Pass 3a: Glowing shallow turquoise continental shelves
          ctx.save();
          ctx.globalAlpha = earthOpacity * plateWeight;
          ctx.lineJoin = 'round';
          ctx.lineCap = 'round';
          ctx.strokeStyle = 'rgba(52, 184, 206, 0.24)';
          ctx.lineWidth = Math.max(2, globeRadius * 0.03);
          for (const { geo } of transformedPlates) {
            ctx.beginPath();
            pathGen(geo);
            ctx.stroke();
          }
          ctx.restore();

          // Pass 3b: Crisp filled continents with realistic era-appropriate natural colors & coastlines
          ctx.save();
          ctx.globalAlpha = earthOpacity * plateWeight;
          for (const { plate, geo } of transformedPlates) {
            ctx.beginPath();
            pathGen(geo);
            ctx.fillStyle = getPlateFillColor(plate.id, earthYearsAgo, hadeanFactor, greenLandFactor);
            ctx.fill();
            ctx.strokeStyle = 'rgba(240, 246, 250, 0.13)';
            ctx.lineWidth = 0.65;
            ctx.stroke();
          }
          ctx.restore();
        }

        // 4. Dynamic Polar Ice Caps & Snowball Earth (using exact spherical geoCircle!)
        const northIceDeg = snowballFactor > 0.02 ? lerp(12, 86, snowballFactor) : lerp(0, 26, iceAgeFactor);
        const southIceDeg =
          snowballFactor > 0.02
            ? lerp(12, 86, snowballFactor)
            : earthYearsAgo < 34_000_000
            ? lerp(16, 24, iceAgeFactor)
            : 0;

        if (northIceDeg > 2) {
          ctx.save();
          ctx.fillStyle = snowballFactor > 0.2 ? 'rgba(232, 242, 250, 0.92)' : 'rgba(226, 238, 248, 0.78)';
          ctx.beginPath();
          pathGen(geoCircle().center([0, 90]).radius(northIceDeg)());
          ctx.fill();
          ctx.restore();
        }
        if (southIceDeg > 2) {
          ctx.save();
          ctx.fillStyle = snowballFactor > 0.2 ? 'rgba(232, 242, 250, 0.92)' : 'rgba(226, 238, 248, 0.82)';
          ctx.beginPath();
          pathGen(geoCircle().center([0, -90]).radius(southIceDeg)());
          ctx.fill();
          ctx.restore();
        }

        // Exact 3D front-hemisphere camera normal for razor-accurate backface culling!
        const camLonRad = (ctrl.camLonDeg * Math.PI) / 180;
        const camLatRad = (ctrl.camLatDeg * Math.PI) / 180;
        const camVx = Math.cos(camLatRad) * Math.cos(camLonRad);
        const camVy = Math.cos(camLatRad) * Math.sin(camLonRad);
        const camVz = Math.sin(camLatRad);

        const frontDot = (lonDeg: number, latDeg: number): number => {
          const lo = (lonDeg * Math.PI) / 180;
          const la = (latDeg * Math.PI) / 180;
          const cl = Math.cos(la);
          return cl * Math.cos(lo) * camVx + cl * Math.sin(lo) * camVy + Math.sin(la) * camVz;
        };

        // 5. Soft Feathered Orbital Cloud Wisps (backface-culled radial gradients — no hard circular discs!)
        if (hadeanFactor < 0.5) {
          ctx.save();
          const cloudAlphaScale = (isHumanity ? 0.45 : 0.72) * (1 - snowballFactor * 0.45);
          for (let i = 0; i < clouds.length; i++) {
            const cl = clouds[i];
            const driftLon = cl.lon + (reducedMotion ? 0 : animTime * cl.speed);
            const nd = frontDot(driftLon, cl.lat);
            if (nd <= 0.1) continue;
            const pt = projection([driftLon, cl.lat]);
            if (!pt) continue;
            const rPx = (cl.radiusDeg / 90) * globeRadius * 1.45;
            const fade = clamp((nd - 0.1) * 2.2, 0, 1) * cl.opacity * cloudAlphaScale;
            ctx.save();
            ctx.translate(pt[0], pt[1]);
            ctx.scale(1.65, 0.52);
            const cg = ctx.createRadialGradient(0, 0, 0, 0, 0, rPx);
            cg.addColorStop(0, `rgba(244, 248, 255, ${fade})`);
            cg.addColorStop(0.55, `rgba(240, 246, 255, ${fade * 0.35})`);
            cg.addColorStop(1, 'rgba(240, 246, 255, 0)');
            ctx.fillStyle = cg;
            ctx.beginPath();
            ctx.arc(0, 0, rPx, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          ctx.restore();
        }

        // Chicxulub Impact Atmospheric Dust Veil
        if (asteroidDust > 0.02) {
          ctx.fillStyle = `rgba(176, 112, 68, ${asteroidDust * 0.36})`;
          ctx.fillRect(cx - globeRadius, cy - globeRadius, globeRadius * 2, globeRadius * 2);
        }

        // 6. 3D Directional Day/Night Terminator Shading & Inner Atmospheric Fresnel Rim
        const shadeGrad = ctx.createRadialGradient(
          cx - globeRadius * 0.32,
          cy - globeRadius * 0.26,
          globeRadius * 0.18,
          cx + globeRadius * 0.18,
          cy + globeRadius * 0.14,
          globeRadius * 1.18
        );
        shadeGrad.addColorStop(0, 'rgba(255, 252, 240, 0.08)');
        shadeGrad.addColorStop(0.55, 'rgba(0, 0, 0, 0)');
        shadeGrad.addColorStop(0.84, `rgba(3, 8, 18, ${isHumanity ? 0.44 : 0.56})`);
        shadeGrad.addColorStop(1, `rgba(2, 5, 12, ${isHumanity ? 0.72 : 0.82})`);
        ctx.fillStyle = shadeGrad;
        ctx.fillRect(cx - globeRadius, cy - globeRadius, globeRadius * 2, globeRadius * 2);

        // Crisp inner Planet Earth rim highlight
        const innerRim = ctx.createRadialGradient(cx, cy, globeRadius * 0.82, cx, cy, globeRadius);
        innerRim.addColorStop(0, 'rgba(0, 0, 0, 0)');
        innerRim.addColorStop(
          1,
          hadeanFactor > 0.25 ? 'rgba(255, 138, 72, 0.45)' : 'rgba(116, 202, 255, 0.38)'
        );
        ctx.fillStyle = innerRim;
        ctx.fillRect(cx - globeRadius, cy - globeRadius, globeRadius * 2, globeRadius * 2);

        // 7. Chicxulub Asteroid Impact Flash Ring at 66M years ago (real Yucatan coordinates, backface-culled!)
        if (earthYearsAgo <= 67_200_000 && earthYearsAgo >= 64_500_000 && frontDot(-89.5, 21.4) > 0.04) {
          const impactIntensity = Math.sin(clamp((67_200_000 - earthYearsAgo) / 2_700_000, 0, 1) * Math.PI);
          const pt = projection([-89.5, 21.4]);
          if (pt) {
            const blastGrad = ctx.createRadialGradient(pt[0], pt[1], 0, pt[0], pt[1], globeRadius * 0.42 * impactIntensity);
            blastGrad.addColorStop(0, `rgba(255, 248, 218, ${impactIntensity})`);
            blastGrad.addColorStop(0.32, `rgba(246, 132, 68, ${impactIntensity * 0.88})`);
            blastGrad.addColorStop(1, 'rgba(217, 98, 89, 0)');
            ctx.fillStyle = blastGrad;
            ctx.beginPath();
            ctx.arc(pt[0], pt[1], globeRadius * 0.42 * impactIntensity, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // 8. LAYER C: GLOBAL HUMAN SPREAD DOTS & NIGHTTIME CITY LIGHTS (strictly front-hemisphere culled!)
        const humanityLayerAlpha = clamp(currentZoom - 1.2, 0, 1) * 1.25;
        if (humanityLayerAlpha > 0.02 && currentYearsAgo <= 300_000) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';

          const densityRamp = clamp(1 - Math.log10(Math.max(100, currentYearsAgo)) / Math.log10(300_000), 0.25, 1);

          for (let i = 0; i < world.humanDots.length; i++) {
            const dot = world.humanDots[i];
            if (currentYearsAgo > dot.arrivalYearsAgo) continue;

            // Exact 3D front-hemisphere culling so backside continents NEVER bleed through the ocean!
            const nd = frontDot(dot.lon, dot.lat);
            if (nd <= 0.04) continue;

            const pt = projection([dot.lon, dot.lat]);
            if (!pt) continue;

            const settleAge = clamp(
              (dot.arrivalYearsAgo - currentYearsAgo) / Math.max(2500, dot.arrivalYearsAgo * 0.14),
              0.18,
              1
            );
            const limbFade = clamp((nd - 0.04) * 3.8, 0, 1);
            const alpha = humanityLayerAlpha * settleAge * limbFade;

            const glowR = (3.6 + densityRamp * 4.8) * dot.densityWeight;
            const gGrad = ctx.createRadialGradient(pt[0], pt[1], 0, pt[0], pt[1], glowR);
            gGrad.addColorStop(0, `rgba(255, 214, 134, ${alpha * (0.48 + densityRamp * 0.34)})`);
            gGrad.addColorStop(0.5, `rgba(235, 136, 76, ${alpha * (0.22 + densityRamp * 0.16)})`);
            gGrad.addColorStop(1, 'rgba(235, 136, 76, 0)');
            ctx.fillStyle = gGrad;
            ctx.beginPath();
            ctx.arc(pt[0], pt[1], glowR, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = `rgba(255, 242, 202, ${alpha * 0.94})`;
            ctx.beginPath();
            ctx.arc(pt[0], pt[1], 1.1 + densityRamp * 0.65, 0, Math.PI * 2);
            ctx.fill();
          }

          // Modern Connected Age golden city hubs (strictly front-hemisphere culled!)
          const cityFactor = clamp((350 - currentYearsAgo) / 350, 0, 1);
          if (cityFactor > 0.02) {
            for (const hub of world.cityHubs) {
              const nd = frontDot(hub.lon, hub.lat);
              if (nd <= 0.04) continue;
              const pt = projection([hub.lon, hub.lat]);
              if (!pt) continue;
              const limbFade = clamp((nd - 0.04) * 3.5, 0, 1);
              const r = 7 + hub.intensity * 8;
              const cg = ctx.createRadialGradient(pt[0], pt[1], 0, pt[0], pt[1], r);
              cg.addColorStop(0, `rgba(255, 236, 178, ${cityFactor * hub.intensity * limbFade * 0.72})`);
              cg.addColorStop(0.45, `rgba(248, 172, 86, ${cityFactor * hub.intensity * limbFade * 0.3})`);
              cg.addColorStop(1, 'rgba(248, 172, 86, 0)');
              ctx.fillStyle = cg;
              ctx.beginPath();
              ctx.arc(pt[0], pt[1], r, 0, Math.PI * 2);
              ctx.fill();
            }
          }

          ctx.restore();
        }

        // 9. Orbital Descent Target Reticle during Life <-> Humanity zoom (locks onto Cradle of Humanity!)
        if (currentZoom > 1.04 && currentZoom < 1.94) {
          const humZoomT = clamp((currentZoom - 1.04) / 0.9, 0, 1);
          const reticleAlpha = Math.sin(humZoomT * Math.PI);
          const focusLoc = getTargetGlobeFocus('humanity', Math.min(currentYearsAgo, 300_000)) ?? { lat: 2, lon: 34 };
          if (frontDot(focusLoc.lon, focusLoc.lat) > 0.06) {
            const pt = projection([focusLoc.lon, focusLoc.lat]);
            if (pt) {
              const lockR = lerp(globeRadius * 0.24, globeRadius * 0.09, humZoomT);
              ctx.save();
              ctx.globalAlpha = reticleAlpha * 0.92;
              ctx.strokeStyle = 'rgba(255, 198, 128, 0.9)';
              ctx.lineWidth = 1.4;
              ctx.setLineDash([5, 4]);
              ctx.beginPath();
              ctx.arc(pt[0], pt[1], lockR, 0, Math.PI * 2);
              ctx.stroke();
              ctx.setLineDash([]);

              // Warm orbital bloom right as first human fires ignite
              ctx.globalCompositeOperation = 'lighter';
              const bloomR = lockR * 1.4;
              const bg = ctx.createRadialGradient(pt[0], pt[1], 0, pt[0], pt[1], bloomR);
              bg.addColorStop(0, `rgba(255, 224, 152, ${reticleAlpha * 0.55})`);
              bg.addColorStop(0.5, `rgba(235, 138, 90, ${reticleAlpha * 0.22})`);
              bg.addColorStop(1, 'rgba(235, 138, 90, 0)');
              ctx.fillStyle = bg;
              ctx.beginPath();
              ctx.arc(pt[0], pt[1], bloomR, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }
          }
        }

        ctx.restore(); // end sphere clip
        ctx.restore(); // end earth opacity
      }

      // =====================================================================
      // LAYER D: LIVE EDITORIAL SCALE-ZOOM TELEMETRY PILL (Only during zoom!)
      // Clearly shows HOW we are traveling across orders of magnitude!
      // =====================================================================
      const zoomTransitionEnv = zoomAnim.active
        ? Math.sin(clamp(zoomAnim.elapsed / zoomAnim.duration, 0, 1) * Math.PI)
        : 0;
      if (zoomTransitionEnv > 0.04 && !reducedMotion) {
        const zoomingIn = lastNonZeroDir > 0;
        let scaleLabel = '';
        let accentHex = '#58c4a8';

        if (currentZoom < 0.28) {
          scaleLabel = 'Milky Way · 100,000 light-years';
          accentHex = '#e6b96a';
        } else if (currentZoom < 0.58) {
          scaleLabel = 'Solar System · 150 million km';
          accentHex = '#e6b96a';
        } else if (currentZoom < 1.04) {
          scaleLabel = 'Planet Earth · 12,742 km';
          accentHex = '#58c4a8';
        } else if (currentZoom < 1.56) {
          scaleLabel = zoomingIn ? 'Descending to East Africa' : 'Pulling Back to Planetary Orbit';
          accentHex = '#eb8a5a';
        } else {
          scaleLabel = 'Human World · 300,000-Year Scale';
          accentHex = '#eb8a5a';
        }

        const dirLabel = zoomingIn ? '↘ ZOOMING IN' : '↖ ZOOMING OUT';
        const fullText = `${dirLabel}  ·  ${scaleLabel}`;

        ctx.save();
        ctx.globalAlpha = clamp(zoomTransitionEnv * 1.45, 0, 0.96);
        ctx.font = '600 10.5px "JetBrains Mono", "Plus Jakarta Sans", monospace';
        const textW = ctx.measureText(fullText).width;
        const pillW = Math.min(w - 28, textW + 26);
        const pillH = 26;
        const pillX = cx - pillW * 0.5;
        const pillY = 52; // sits cleanly below top-left badge on both desktop & mobile

        // Frosted obsidian pill backdrop
        ctx.fillStyle = 'rgba(7, 10, 16, 0.86)';
        ctx.strokeStyle = `${accentHex}77`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(pillX, pillY, pillW, pillH, 13);
        ctx.fill();
        ctx.stroke();

        // Mini continuous scale progress bar along the bottom edge of the pill
        const barW = (pillW - 22) * clamp(currentZoom / 2, 0, 1);
        ctx.fillStyle = 'rgba(243, 239, 230, 0.14)';
        ctx.fillRect(pillX + 11, pillY + pillH - 4, pillW - 22, 1.5);
        ctx.fillStyle = accentHex;
        ctx.fillRect(pillX + 11, pillY + pillH - 4, Math.max(4, barW), 1.5);

        ctx.fillStyle = '#f3efe6';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(fullText, cx, pillY + pillH * 0.45);
        ctx.textAlign = 'start';
        ctx.textBaseline = 'alphabetic';
        ctx.restore();
      }

      ctx.restore();
      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const canSpinGlobe = tab === 'life' || tab === 'humanity';
  const showEarthZoomBtn = !isZoomingScale && tab === 'universe' && yearsAgo <= 4_540_000_000;
  const showHumanityZoomBtn = !isZoomingScale && tab === 'life' && yearsAgo <= 5_000_000;

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!canSpinGlobe) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const ctrl = globeCtrlRef.current;
    ctrl.dragging = true;
    ctrl.userControlled = true;
    ctrl.lastTrackedYearsAgo = stateRef.current.yearsAgo;
    ctrl.lastTrackedTab = stateRef.current.tab;
    ctrl.lastX = e.clientX;
    ctrl.lastY = e.clientY;
    ctrl.velLon = 0;
    ctrl.velLat = 0;
    ctrl.lastUserInteractMs = performance.now();
    setIsDraggingGlobe(true);
    setHasSpunGlobe(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (tab === 'universe') {
      const rect = e.currentTarget.getBoundingClientRect();
      parallaxRef.current.targetX = ((e.clientX - rect.left) / rect.width - 0.5) * -2;
      parallaxRef.current.targetY = ((e.clientY - rect.top) / rect.height - 0.5) * -2;
    }

    const ctrl = globeCtrlRef.current;
    if (!ctrl.dragging) return;
    const dx = e.clientX - ctrl.lastX;
    const dy = e.clientY - ctrl.lastY;
    ctrl.lastX = e.clientX;
    ctrl.lastY = e.clientY;

    // Dragging right spins Earth eastward (decreases center longitude cleanly like a real globe!)
    const dLon = -dx * 0.45;
    const dLat = dy * 0.36;
    ctrl.camLonDeg += dLon;
    ctrl.camLatDeg = clamp(ctrl.camLatDeg + dLat, -65, 65);
    ctrl.velLon = dLon * 0.6;
    ctrl.velLat = dLat * 0.5;
    ctrl.lastUserInteractMs = performance.now();
  };

  const handlePointerUp = () => {
    const ctrl = globeCtrlRef.current;
    if (!ctrl.dragging) return;
    ctrl.dragging = false;
    ctrl.lastUserInteractMs = performance.now();
    setIsDraggingGlobe(false);
  };

  const scrubStageFromClientX = (clientX: number) => {
    const el = stageScrubRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const p = clamp((clientX - rect.left) / rect.width, 0, 1);
    onScrubProgress(p);
  };

  return (
    <div className="stage-canvas-wrap">
      <canvas
        ref={canvasRef}
        className={`stage-canvas ${canSpinGlobe ? 'is-spinnable' : ''} ${isDraggingGlobe ? 'is-grabbing' : ''}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={() => {
          parallaxRef.current.targetX = 0;
          parallaxRef.current.targetY = 0;
        }}
        aria-label={
          tab === 'universe'
            ? 'Real-time 3D particle simulation flowing smoothly from the Big Bang and Cosmic Web through first stars, 3D galaxies, our Solar System, and the Milky Way'
            : tab === 'life'
            ? 'Interactive 3D Earth with real sliding Natural Earth tectonic plates drifting from Rodinia, Gondwana, and Pangaea into modern continents — drag to spin'
            : 'Interactive 3D Earth showing human population spreading across every continent including New Zealand — drag to spin the globe'
        }
      />

      {canSpinGlobe && !hasSpunGlobe && !isZoomingScale && (
        <div className="stage-spin-hint" aria-hidden="true">
          <Move size={12} />
          <span>Drag globe to spin</span>
        </div>
      )}

      {showEarthZoomBtn && (
        <button type="button" className="stage-zoom-cta stage-zoom-cta--life" onClick={onZoomIntoEarth}>
          Zoom into Earth&rsquo;s story ↗
        </button>
      )}
      {showHumanityZoomBtn && (
        <button type="button" className="stage-zoom-cta stage-zoom-cta--humanity" onClick={onZoomIntoHumanity}>
          Zoom into Humanity ↗
        </button>
      )}

      {/* Occasional BBC Planet Earth / NYT Documentary Lower-Third Label (Play mode only) */}
      {activePlayCue && (
        <div
          className={`stage-play-cue stage-play-cue--${tab} ${activePlayCue.visible ? 'is-visible' : ''} ${
            tab !== 'universe' && yearsAgo <= 3_800_000_000 ? 'has-inset' : ''
          }`}
          aria-live="polite"
        >
          <span className="stage-play-cue-title">{activePlayCue.title}</span>
          <span className="stage-play-cue-sub">{activePlayCue.subtitle}</span>
        </div>
      )}

      {/* Always-visible On-Stage Movie Player + Interactive Back-and-Forth Scrubber */}
      <div className="stage-player-bar">
        <button
          type="button"
          className={`stage-play-btn ${isPlaying ? 'is-playing' : ''}`}
          onClick={onTogglePlay}
          aria-label={isPlaying ? 'Pause movie' : 'Play movie'}
        >
          {isPlaying ? <Pause size={14} /> : <Play size={14} />}
          <span>{isPlaying ? 'Pause' : 'Play'}</span>
        </button>

        {isPlaying && (
          <button
            type="button"
            className="stage-speed-btn"
            onClick={onCycleSpeed}
            aria-label={`Playback speed ${speed}x`}
            title="Change playback speed"
          >
            {speed}×
          </button>
        )}

        <div
          ref={stageScrubRef}
          className={`stage-scrubber ${isDraggingScrub ? 'is-dragging' : ''}`}
          role="slider"
          tabIndex={0}
          aria-label="Scrub timeline forward or backward"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(clamp(progress, 0, 1) * 100)}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            setIsDraggingScrub(true);
            scrubStageFromClientX(e.clientX);
          }}
          onPointerMove={(e) => {
            if (isDraggingScrub) scrubStageFromClientX(e.clientX);
          }}
          onPointerUp={() => setIsDraggingScrub(false)}
          onPointerCancel={() => setIsDraggingScrub(false)}
          onKeyDown={(e) => {
            const step = e.shiftKey ? 0.05 : 0.02;
            if (e.key === 'ArrowRight') {
              e.preventDefault();
              onScrubProgress(clamp(progress + step, 0, 1));
            } else if (e.key === 'ArrowLeft') {
              e.preventDefault();
              onScrubProgress(clamp(progress - step, 0, 1));
            }
          }}
        >
          <div className="stage-scrubber-rail">
            <div
              className={`stage-scrubber-fill stage-scrubber-fill--${tab}`}
              style={{ width: `${clamp(progress, 0, 1) * 100}%` }}
            />
          </div>
          <div className="stage-scrubber-thumb" style={{ left: `${clamp(progress, 0, 1) * 100}%` }} />
        </div>

        <span className="stage-scrubber-time">{formatCompactTime(yearsAgo)}</span>
      </div>
    </div>
  );
};
