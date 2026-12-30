import React, { useEffect, useRef, useState } from 'react';
import { Move } from 'lucide-react';
import { TabId } from '../types';
import { getPlanetMaps, MAP_H, MAP_W, projectLatLonToSphere, sampleMapBilinear } from '../lib/planetTextures';
import { getCosmosPlates } from '../lib/cosmosPlates';
import { clamp } from '../lib/timeScale';

interface CosmicStageCanvasProps {
  tab: TabId;
  yearsAgo: number;
  isPlaying: boolean;
  onZoomIntoEarth: () => void;
  onZoomIntoHumanity: () => void;
}

interface Star {
  x: number;
  y: number;
  depth: number;
  size: number;
  hue: string;
  twinkleOffset: number;
}

const GLOBE_BUF = 320;

function createStars(count: number): Star[] {
  const stars: Star[] = [];
  const palette = ['#f7f3e8', '#d4e6ff', '#ffe2ad', '#bfd8ff', '#ffffff'];
  for (let i = 0; i < count; i++) {
    const s1 = Math.sin(i * 12.9898 + 4.1414) * 43758.5453;
    const s2 = Math.sin(i * 78.233 + 1.618) * 43758.5453;
    const s3 = Math.sin(i * 45.164 + 9.21) * 43758.5453;
    const r1 = s1 - Math.floor(s1);
    const r2 = s2 - Math.floor(s2);
    const r3 = s3 - Math.floor(s3);
    stars.push({
      x: r1 * 2 - 1,
      y: r2 * 2 - 1,
      depth: 0.25 + r3 * 0.95,
      size: 0.45 + Math.pow(r3, 2.8) * 1.75,
      hue: palette[i % palette.length],
      twinkleOffset: r1 * Math.PI * 2,
    });
  }
  return stars;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp(t, 0, 1);
}

function smoothstepRange(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/** Draw an observatory plate in crisp object-fit:cover with subtle expansion scale & parallax offset */
function drawCoverPlate(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  w: number,
  h: number,
  alpha: number,
  scale: number,
  offsetX = 0,
  offsetY = 0
) {
  if (alpha <= 0.005 || !img.complete || img.naturalWidth === 0) return;
  const imgAspect = img.naturalWidth / img.naturalHeight;
  const boxAspect = w / h;
  let drawW: number;
  let drawH: number;
  if (boxAspect > imgAspect) {
    drawW = w * scale;
    drawH = (w / imgAspect) * scale;
  } else {
    drawH = h * scale;
    drawW = h * imgAspect * scale;
  }
  const dx = (w - drawW) * 0.5 + offsetX;
  const dy = (h - drawH) * 0.5 + offsetY;

  ctx.save();
  ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, dx, dy, drawW, drawH);
  ctx.restore();
}

function wrapAngleDelta(delta: number): number {
  let d = ((delta + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/**
 * Returns the geographic landmass (lat, lon) that should face the viewer at a given moment,
 * or null if the globe should gently spin freely to showcase the whole planet.
 */
function getTargetGlobeFocus(tab: TabId, yearsAgo: number): { lat: number; lon: number } | null {
  if (tab === 'life') {
    // Chicxulub Asteroid Impact (67.5M - 63.5M) -> frame Yucatan Peninsula, Mexico
    if (yearsAgo <= 67_500_000 && yearsAgo >= 63_500_000) {
      return { lat: 21, lon: -89.5 };
    }
    // Cretaceous Earth (150M - 68M) -> showcase narrow Atlantic, Western Interior Seaway & island India
    if (yearsAgo <= 160_000_000 && yearsAgo > 67_500_000) {
      return { lat: 14, lon: -28 };
    }
    // Pangaea Supercontinent (300M - 180M) -> frame C-shaped Pangaea & Tethys Ocean
    if (yearsAgo <= 310_000_000 && yearsAgo > 180_000_000) {
      return { lat: 4, lon: 18 };
    }
    // Gondwana & Equatorial Seas (550M - 340M) -> tilt south to reveal giant southern Gondwana + equatorial Laurentia
    if (yearsAgo <= 560_000_000 && yearsAgo > 330_000_000) {
      return { lat: -22, lon: 16 };
    }
    // Rodinia Supercontinent (1.1B - 740M) -> frame equatorial Rodinia assembly
    if (yearsAgo <= 1_150_000_000 && yearsAgo > 730_000_000) {
      return { lat: 6, lon: -8 };
    }
    // Early hominins emerging in Africa (< 4M ya on Life tab)
    if (yearsAgo <= 4_000_000 && yearsAgo > 300_000) {
      return { lat: 4, lon: 28 };
    }
    return null;
  }

  if (tab === 'humanity') {
    // Dawn of Homo sapiens -> East & Southern Africa
    if (yearsAgo > 105_000) return { lat: 2, lon: 26 };
    // Out of Africa -> Northeast Africa, Arabia & South Asia
    if (yearsAgo > 58_000) return { lat: 18, lon: 56 };
    // Spread across Asia, Indonesia & Australia
    if (yearsAgo > 36_000) return { lat: 6, lon: 108 };
    // Last Ice Age & Crossing Beringia into the Americas
    if (yearsAgo > 12_500) return { lat: 24, lon: -102 };
    // Dawn of Farming & First Writing -> Fertile Crescent, Nile & Eurasia
    if (yearsAgo > 3_500) return { lat: 30, lon: 42 };
    // Classical & Medieval Worlds -> Mediterranean, Silk Road & Eurasia
    if (yearsAgo > 1_200) return { lat: 30, lon: 34 };
    // Polynesian Voyages / Global Voyages -> Atlantic / Global view
    if (yearsAgo > 260) return { lat: 16, lon: -24 };
    // Present / Connected Age -> gently rotate so all hemispheres & city lights shine
    return null;
  }

  return null;
}

export const CosmicStageCanvas: React.FC<CosmicStageCanvasProps> = ({
  tab,
  yearsAgo,
  isPlaying,
  onZoomIntoEarth,
  onZoomIntoHumanity,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({ tab, yearsAgo, isPlaying });
  stateRef.current = { tab, yearsAgo, isPlaying };

  const [isDraggingGlobe, setIsDraggingGlobe] = useState(false);
  const [hasSpunGlobe, setHasSpunGlobe] = useState(false);

  // Subtle interactive pointer parallax for deep space
  const parallaxRef = useRef({ targetX: 0, targetY: 0, curX: 0, curY: 0 });

  // Interactive 2-axis globe spin state + automatic era focus tracking
  const globeCtrlRef = useRef({
    spinRad: -0.45, // Faces Africa cleanly by default
    tiltRad: -0.04,
    velSpin: 0,
    velTilt: 0,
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

    const maps = getPlanetMaps();
    const cosmosPlates = getCosmosPlates();
    const stars = createStars(280);

    const globeCanvas = document.createElement('canvas');
    globeCanvas.width = GLOBE_BUF;
    globeCanvas.height = GLOBE_BUF;
    const globeCtx = globeCanvas.getContext('2d');
    const globeImage = globeCtx ? globeCtx.createImageData(GLOBE_BUF, GLOBE_BUF) : null;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let animTime = 0;
    let lastTs = performance.now();

    const targetZoomFor = (t: TabId) => (t === 'universe' ? 0 : t === 'life' ? 1 : 2);
    let currentZoom = targetZoomFor(stateRef.current.tab);

    const renderEarthSphere = (
      yearsAgoNow: number,
      isHumanity: boolean,
      spin: number,
      tilt: number,
      cloudShift: number
    ) => {
      if (!globeCtx || !globeImage) return;
      const data = globeImage.data;

      const hadeanFactor = clamp((yearsAgoNow - 3_900_000_000) / 600_000_000, 0, 1);
      const archeanFactor = clamp(1 - Math.abs(yearsAgoNow - 3_100_000_000) / 900_000_000, 0, 1);
      const oxygenFactor = clamp((2_450_000_000 - yearsAgoNow) / 400_000_000, 0, 1);
      const snowballFactor =
        yearsAgoNow <= 730_000_000 && yearsAgoNow >= 620_000_000
          ? Math.sin(clamp((730_000_000 - yearsAgoNow) / 110_000_000, 0, 1) * Math.PI)
          : 0;
      const greenLandFactor = clamp((460_000_000 - yearsAgoNow) / 150_000_000, 0, 1);
      const modernBiomeBlend = clamp((70_000_000 - yearsAgoNow) / 50_000_000, 0, 1);
      const exactModernBlend = clamp((38_000_000 - yearsAgoNow) / 28_000_000, 0, 1);
      const asteroidDust =
        yearsAgoNow <= 67_500_000 && yearsAgoNow >= 63_500_000
          ? Math.sin(clamp((67_500_000 - yearsAgoNow) / 4_000_000, 0, 1) * Math.PI)
          : 0;

      // Select the two surrounding paleogeographic tectonic fields once per frame (zero per-pixel branching!)
      let fieldA = maps.modernField;
      let fieldB = maps.modernField;
      let fieldBlend = 0;

      if (yearsAgoNow >= 900_000_000) {
        fieldA = maps.archeanField;
        fieldB = maps.rodiniaField;
        fieldBlend = clamp((3_200_000_000 - yearsAgoNow) / (3_200_000_000 - 900_000_000), 0, 1);
      } else if (yearsAgoNow >= 450_000_000) {
        fieldA = maps.rodiniaField;
        fieldB = maps.gondwanaField;
        fieldBlend = clamp((900_000_000 - yearsAgoNow) / (900_000_000 - 450_000_000), 0, 1);
      } else if (yearsAgoNow >= 250_000_000) {
        fieldA = maps.gondwanaField;
        fieldB = maps.pangaeaField;
        fieldBlend = clamp((450_000_000 - yearsAgoNow) / (450_000_000 - 250_000_000), 0, 1);
      } else if (yearsAgoNow >= 90_000_000) {
        fieldA = maps.pangaeaField;
        fieldB = maps.cretaceousField;
        fieldBlend = clamp((250_000_000 - yearsAgoNow) / (250_000_000 - 90_000_000), 0, 1);
      } else {
        fieldA = maps.cretaceousField;
        fieldB = maps.modernField;
        fieldBlend = clamp((90_000_000 - yearsAgoNow) / (90_000_000 - 25_000_000), 0, 1);
      }

      const iceAgeFactor =
        yearsAgoNow <= 120_000 && yearsAgoNow >= 10_000
          ? clamp(1 - Math.abs(yearsAgoNow - 22_000) / 55_000, 0.25, 1)
          : yearsAgoNow < 2_600_000
          ? 0.2
          : yearsAgoNow < 34_000_000
          ? 0.14
          : 0.02; // Warm ice-free Cretaceous/Mesozoic poles!

      const cityLightFactor = isHumanity ? clamp((350 - yearsAgoNow) / 350, 0, 1) : 0;

      const lx = isHumanity ? -0.45 : -0.56;
      const ly = -0.24;
      const lz = isHumanity ? 0.86 : 0.79;
      const lLen = Math.hypot(lx, ly, lz);
      const sunX = lx / lLen;
      const sunY = ly / lLen;
      const sunZ = lz / lLen;

      const cosT = Math.cos(-tilt);
      const sinT = Math.sin(-tilt);

      const half = GLOBE_BUF / 2;
      const rMax = half - 2;

      for (let py = 0; py < GLOBE_BUF; py++) {
        const ny = (py - half) / rMax;
        const nySq = ny * ny;
        for (let px = 0; px < GLOBE_BUF; px++) {
          const nx = (px - half) / rMax;
          const dSq = nx * nx + nySq;
          const pIdx = (py * GLOBE_BUF + px) * 4;

          if (dSq > 1) {
            data[pIdx + 3] = 0;
            continue;
          }

          const nz = Math.sqrt(Math.max(0, 1 - dSq));

          const gy = ny * cosT - nz * sinT;
          const gz = ny * sinT + nz * cosT;
          const gx = nx;

          const lat = Math.asin(clamp(-gy, -1, 1));
          let lon = Math.atan2(gx, gz) - spin;
          lon = ((lon + Math.PI * 3) % (Math.PI * 2)) - Math.PI;

          const uFloat = ((lon + Math.PI) / (Math.PI * 2)) * MAP_W;
          const vFloat = ((Math.PI / 2 - lat) / Math.PI) * (MAP_H - 1);

          let landMask: number;
          let shelfVal: number;

          if (exactModernBlend >= 0.99) {
            landMask = sampleMapBilinear(maps.modernLand, uFloat, vFloat);
            shelfVal = sampleMapBilinear(maps.coastalShelf, uFloat, vFloat);
          } else {
            const fA = sampleMapBilinear(fieldA, uFloat, vFloat);
            const fB = fieldBlend > 0.001 ? sampleMapBilinear(fieldB, uFloat, vFloat) : fA;
            const rawField = lerp(fA, fB, fieldBlend);
            const cNoise = sampleMapBilinear(maps.coastNoise, uFloat, vFloat);
            // Add realistic organic fractal peninsulas & bays to ancient supercontinents
            const organicField = rawField + (cNoise - 0.5) * 0.22 * (1 - exactModernBlend);
            const paleoMask = clamp((organicField - 0.45) * 14, 0, 1);
            const paleoShelf = clamp((organicField - 0.24) * 3.1, 0, 1);

            if (exactModernBlend > 0.01) {
              const modMask = sampleMapBilinear(maps.modernLand, uFloat, vFloat);
              const modShelf = sampleMapBilinear(maps.coastalShelf, uFloat, vFloat);
              landMask = lerp(paleoMask, modMask, exactModernBlend);
              shelfVal = lerp(paleoShelf, modShelf, exactModernBlend);
            } else {
              landMask = paleoMask;
              shelfVal = paleoShelf;
            }
          }

          const reliefVal = sampleMapBilinear(maps.relief, uFloat, vFloat);
          const aridVal = sampleMapBilinear(maps.aridity, uFloat, vFloat) * modernBiomeBlend;
          const cloudVal = sampleMapBilinear(maps.clouds, uFloat + cloudShift, vFloat);

          const absLat = Math.abs(gy);

          const ndotl = nx * sunX + ny * sunY + nz * sunZ;
          const minAmbient = isHumanity ? 0.16 : 0.07;
          const dayLight = clamp(ndotl * 1.08 + 0.16, minAmbient, 1.0);
          const nightSide = clamp((-ndotl + 0.25) * 1.9, 0, 1);

          let r = 12;
          let g = 38;
          let b = 82;

          if (hadeanFactor > 0.02) {
            const fissure = clamp(1 - Math.abs(reliefVal - 0.5) * 12, 0, 1);
            const hR = lerp(34, 255, fissure);
            const hG = lerp(22, 114, fissure);
            const hB = lerp(20, 34, fissure);

            const baseR = lerp(20, 74, landMask);
            const baseG = lerp(68, 56, landMask);
            const baseB = lerp(68, 48, landMask);

            r = lerp(baseR * dayLight, hR * (0.45 + 0.55 * dayLight + fissure * 0.7), hadeanFactor);
            g = lerp(baseG * dayLight, hG * (0.38 + 0.62 * dayLight + fissure * 0.5), hadeanFactor);
            b = lerp(baseB * dayLight, hB * (0.35 + 0.65 * dayLight), hadeanFactor);
          } else {
            const deepR = lerp(20, 9, oxygenFactor) + archeanFactor * 8;
            const deepG = lerp(82, 42, oxygenFactor) + archeanFactor * 22;
            const deepB = lerp(74, 108, oxygenFactor) - archeanFactor * 14;

            const shallow = clamp(shelfVal * 1.25 * (1 - landMask), 0, 1);
            const oceanR = lerp(deepR, 28, shallow * 0.72);
            const oceanG = lerp(deepG, 124, shallow * 0.72);
            const oceanB = lerp(deepB, 154, shallow * 0.72);

            const barrenR = 132 + reliefVal * 26;
            const barrenG = 94 + reliefVal * 20;
            const barrenB = 66 + reliefVal * 14;

            const boreal = clamp((absLat - 0.58) * 3.5, 0, 1);
            const forestR = lerp(34, 52, boreal);
            const forestG = lerp(98, 86, boreal);
            const forestB = lerp(52, 62, boreal);

            // Warm interior desert band on Pangaea & modern subtropical deserts
            const pangaeaInteriorArid =
              yearsAgoNow > 160_000_000 && yearsAgoNow < 300_000_000
                ? clamp(1 - Math.abs(absLat - 0.28) * 3.8, 0, 1) * 0.55
                : 0;
            const effectiveArid = Math.max(aridVal * 0.85, pangaeaInteriorArid);

            const desertR = 176;
            const desertG = 148;
            const desertB = 104;

            let livingLandR = lerp(forestR, desertR, effectiveArid);
            let livingLandG = lerp(forestG, desertG, effectiveArid);
            let livingLandB = lerp(forestB, desertB, effectiveArid);

            const highSnow = clamp((reliefVal - 0.72) * 3.4, 0, 1) * modernBiomeBlend;
            livingLandR = lerp(livingLandR + reliefVal * 24, 218, highSnow * 0.7);
            livingLandG = lerp(livingLandG + reliefVal * 22, 224, highSnow * 0.7);
            livingLandB = lerp(livingLandB + reliefVal * 18, 232, highSnow * 0.7);

            const landR = lerp(barrenR, livingLandR, greenLandFactor);
            const landG = lerp(barrenG, livingLandG, greenLandFactor);
            const landB = lerp(barrenB, livingLandB, greenLandFactor);

            r = lerp(oceanR, landR, landMask);
            g = lerp(oceanG, landG, landMask);
            b = lerp(oceanB, landB, landMask);

            if (landMask < 0.45 && ndotl > 0.35) {
              const spec = Math.pow(clamp(ndotl, 0, 1), 16) * 52 * (1 - landMask);
              r += spec * 0.75;
              g += spec * 0.88;
              b += spec;
            }

            const iceEdge = lerp(lerp(0.94, 0.74, iceAgeFactor), 0.04, snowballFactor);
            const iceBlend = clamp((absLat - iceEdge + (landMask - 0.4) * 0.14) * 8, 0, 1);
            if (iceBlend > 0) {
              r = lerp(r, 232, iceBlend);
              g = lerp(g, 240, iceBlend);
              b = lerp(b, 248, iceBlend);
            }

            r *= dayLight;
            g *= dayLight;
            b *= dayLight;

            const maxCloud = isHumanity ? 0.42 : 0.62;
            const cloudOpacity = clamp(cloudVal * (maxCloud - snowballFactor * 0.22) * dayLight, 0, maxCloud);
            r = lerp(r, 244 * dayLight, cloudOpacity);
            g = lerp(g, 247 * dayLight, cloudOpacity);
            b = lerp(b, 252 * dayLight, cloudOpacity);

            if (asteroidDust > 0.02) {
              const veil = asteroidDust * (0.35 + cloudVal * 0.48);
              r = lerp(r, 178 * (0.3 + 0.7 * dayLight), veil);
              g = lerp(g, 114 * (0.3 + 0.7 * dayLight), veil);
              b = lerp(b, 72 * (0.3 + 0.7 * dayLight), veil);
            }

            if (cityLightFactor > 0.02 && nightSide > 0.05) {
              const cGlow = sampleMapBilinear(maps.cities, uFloat, vFloat) * cityLightFactor * nightSide * 1.85;
              if (cGlow > 0.01) {
                r += cGlow * 255;
                g += cGlow * 196;
                b += cGlow * 102;
              }
            }
          }

          const fresnel = Math.pow(1 - nz, 3.4) * (0.35 + 0.65 * dayLight);
          const rimR = hadeanFactor > 0.2 ? 245 : lerp(175, 84, oxygenFactor);
          const rimG = hadeanFactor > 0.2 ? 120 : lerp(196, 178, oxygenFactor);
          const rimB = hadeanFactor > 0.2 ? 68 : lerp(168, 250, oxygenFactor);

          r = clamp(r + rimR * fresnel * 0.72, 0, 255);
          g = clamp(g + rimG * fresnel * 0.72, 0, 255);
          b = clamp(b + rimB * fresnel * 0.72, 0, 255);

          const edgeAlpha = clamp((1 - Math.sqrt(dSq)) * 42, 0, 1);

          data[pIdx] = r;
          data[pIdx + 1] = g;
          data[pIdx + 2] = b;
          data[pIdx + 3] = Math.round(edgeAlpha * 255);
        }
      }

      globeCtx.putImageData(globeImage, 0, 0);
    };

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      if (!reducedMotion) {
        animTime += dt;
      }

      const { tab: activeTab, yearsAgo: currentYearsAgo } = stateRef.current;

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

      const targetZoom = targetZoomFor(activeTab);
      if (reducedMotion) {
        currentZoom = targetZoom;
      } else {
        currentZoom += (targetZoom - currentZoom) * Math.min(1, dt * 6.5);
      }

      // Smooth pointer parallax
      const pRef = parallaxRef.current;
      pRef.curX += (pRef.targetX - pRef.curX) * Math.min(1, dt * 4);
      pRef.curY += (pRef.targetY - pRef.curY) * Math.min(1, dt * 4);

      // 1. Deep pitch-obsidian space backdrop
      ctx.fillStyle = '#04060a';
      ctx.fillRect(0, 0, w, h);

      // =====================================================================
      // LAYER A: OBSERVATORY-GRADE HYBRID UNIVERSE STAGE
      // Smoothly transitions across Big Bang -> Cosmic Web -> Cosmic Dawn ->
      // JWST Ultra Deep Field -> Birth of Solar System -> Milky Way Deep Field
      // =====================================================================
      const universeOpacity = clamp(1 - currentZoom * 1.18, 0, 1);
      if (universeOpacity > 0.01) {
        ctx.save();
        const zoomScale = 1 + currentZoom * 2.2;
        ctx.translate(cx, cy);
        ctx.scale(zoomScale, zoomScale);
        ctx.translate(-cx, -cy);
        ctx.globalAlpha = universeOpacity;

        // Subtle continuous breathing/expansion drift so space feels vast and alive
        const gentleDrift = reducedMotion ? 0 : Math.sin(animTime * 0.14) * 0.018;
        const pxOff = pRef.curX * 14;
        const pyOff = pRef.curY * 10;

        // Compute smooth overlapping weights for all 5 observatory cosmic plates
        // (Remember: larger yearsAgo = earlier in time!)
        const y = currentYearsAgo;

        // 1. Big Bang & Primordial Plasma Flash (13.8B -> 13.798B)
        const bigBangWeight = smoothstepRange(13_785_000_000, 13_799_800_000, y);

        // 2. Cosmic Web (Dark Ages & early filament assembly: 13.799B -> 13.52B)
        const webIn = smoothstepRange(13_799_900_000, 13_795_000_000, y);
        const webOut = 1 - smoothstepRange(13_580_000_000, 13_380_000_000, y);
        const webWeight = webIn * webOut;

        // 3. Cosmic Dawn (First Population III Stars: 13.62B -> 12.8B)
        const dawnIn = smoothstepRange(13_640_000_000, 13_520_000_000, y);
        const dawnOut = 1 - smoothstepRange(13_220_000_000, 12_700_000_000, y);
        const dawnWeight = dawnIn * dawnOut;

        // 4. JWST Ultra Deep Field (Age of Galaxies & Cosmic Noon: 13.2B -> 5.2B)
        const deepIn = smoothstepRange(13_250_000_000, 12_650_000_000, y);
        const deepOut = 1 - smoothstepRange(5_600_000_000, 4_850_000_000, y);
        const deepWeight = deepIn * deepOut;

        // 5. Birth of Our Solar System (Protoplanetary Disk: 5.4B -> 4.15B, peaking at 4.6B)
        const solarIn = smoothstepRange(5_400_000_000, 4_750_000_000, y);
        const solarOut = 1 - smoothstepRange(4_450_000_000, 3_950_000_000, y);
        const solarWeight = solarIn * solarOut;

        // 6. Our Milky Way & Expanding Local Cosmos (4.45B -> Present)
        const mwWeight = smoothstepRange(4_480_000_000, 3_900_000_000, y);

        // Draw active observatory plates with subtle continuous expansion scale!
        if (webWeight > 0.005) {
          const webExpand = 1.04 + clamp((13_800_000_000 - y) / 400_000_000, 0, 1) * 0.14 + gentleDrift;
          drawCoverPlate(ctx, cosmosPlates.web, w, h, webWeight * 0.92, webExpand, pxOff * 0.7, pyOff * 0.7);
        }

        if (dawnWeight > 0.005) {
          const dawnScale = 1.05 + clamp((13_640_000_000 - y) / 900_000_000, 0, 1) * 0.1 + gentleDrift;
          drawCoverPlate(ctx, cosmosPlates.dawn, w, h, dawnWeight, dawnScale, pxOff * 0.9, pyOff * 0.9);
        }

        if (deepWeight > 0.005) {
          // Real radial expansion feel as the universe grows across 7 billion years!
          const deepExpand = 1.03 + clamp((13_200_000_000 - y) / 8_200_000_000, 0, 1) * 0.2 + gentleDrift;
          drawCoverPlate(ctx, cosmosPlates.deepfield, w, h, deepWeight, deepExpand, pxOff, pyOff);
        }

        if (solarWeight > 0.005) {
          const solarScale = 1.06 + (reducedMotion ? 0 : Math.sin(animTime * 0.2) * 0.02);
          drawCoverPlate(ctx, cosmosPlates.solarBirth, w, h, solarWeight, solarScale, pxOff * 0.8, pyOff * 0.8);
        }

        if (mwWeight > 0.005) {
          const mwExpand = 1.04 + clamp((4_540_000_000 - y) / 4_540_000_000, 0, 1) * 0.1 + gentleDrift;
          drawCoverPlate(ctx, cosmosPlates.milkyway, w, h, mwWeight, mwExpand, pxOff * 0.85, pyOff * 0.85);
        }

        // Live incandescent Big Bang singularity & golden plasma inflation overlay (13.8B -> 13.79B)
        if (bigBangWeight > 0.005) {
          const flashExpand = clamp((13_800_000_000 - y) / 14_000_000, 0.04, 1);
          const rOuter = minDim * (0.18 + flashExpand * 0.68);
          const bbGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, rOuter);
          bbGrad.addColorStop(0, `rgba(255, 253, 246, ${bigBangWeight})`);
          bbGrad.addColorStop(0.18, `rgba(255, 228, 164, ${bigBangWeight * 0.95})`);
          bbGrad.addColorStop(0.45, `rgba(232, 146, 74, ${bigBangWeight * 0.52})`);
          bbGrad.addColorStop(0.78, `rgba(116, 62, 34, ${bigBangWeight * 0.22})`);
          bbGrad.addColorStop(1, 'rgba(4, 6, 10, 0)');
          ctx.fillStyle = bbGrad;
          ctx.beginPath();
          ctx.arc(cx, cy, rOuter, 0, Math.PI * 2);
          ctx.fill();

          // Delicate inflationary horizon rings
          for (let ring = 0; ring < 3; ring++) {
            const rr = rOuter * (0.38 + ring * 0.24 + (reducedMotion ? 0 : (animTime * 0.045) % 0.16));
            ctx.strokeStyle = `rgba(255, 236, 192, ${bigBangWeight * (0.26 - ring * 0.07)})`;
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.arc(cx, cy, rr, 0, Math.PI * 2);
            ctx.stroke();
          }
        }

        // Subtle live foreground twinkling stars for continuous depth motion across all plates
        const fgStarsAlpha = clamp((13_680_000_000 - y) / 300_000_000, 0, 1) * 0.55;
        if (fgStarsAlpha > 0.02) {
          for (let i = 0; i < 90; i++) {
            const s = stars[i];
            const sx = cx + s.x * w * 0.54 + pxOff * s.depth * 0.6;
            const sy = cy + s.y * h * 0.54 + pyOff * s.depth * 0.6;
            const twinkle = reducedMotion ? 0.8 : 0.45 + 0.55 * Math.sin(animTime * 1.6 + s.twinkleOffset);
            ctx.globalAlpha = universeOpacity * fgStarsAlpha * twinkle * 0.7;
            ctx.fillStyle = s.hue;
            ctx.beginPath();
            ctx.arc(sx, sy, s.size * 0.9, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = universeOpacity;
        }

        // Soft cinematic dark radial edge vignette so HUD pills stay razor-legible
        const vig = ctx.createRadialGradient(cx, cy, minDim * 0.36, cx, cy, Math.max(w, h) * 0.72);
        vig.addColorStop(0, 'rgba(4, 6, 10, 0)');
        vig.addColorStop(1, 'rgba(4, 6, 10, 0.58)');
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, w, h);

        // Pale Blue Dot Editorial Callout on the Orion Arm of the Milky Way (4.54B -> Present)
        if (y <= 4_540_000_000 && mwWeight > 0.25) {
          const dotX = cx + w * 0.145 + pxOff * 0.85;
          const dotY = cy - h * 0.035 + pyOff * 0.85;
          const pulse = reducedMotion ? 1 : 0.85 + 0.15 * Math.sin(animTime * 2.4);

          ctx.save();
          ctx.globalAlpha = universeOpacity * clamp(mwWeight * 1.2, 0, 1);

          ctx.strokeStyle = 'rgba(88, 196, 168, 0.85)';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.arc(dotX, dotY, 12 * pulse, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = '#9cf5de';
          ctx.beginPath();
          ctx.arc(dotX, dotY, 3.2, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = 'rgba(243, 239, 230, 0.65)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(dotX + 10, dotY - 9);
          ctx.lineTo(dotX + 32, dotY - 30);
          ctx.lineTo(dotX + 102, dotY - 30);
          ctx.stroke();

          ctx.fillStyle = '#f3efe6';
          ctx.font = '600 10.5px "Plus Jakarta Sans", sans-serif';
          ctx.fillText('OUR EARTH', dotX + 36, dotY - 36);
          ctx.restore();
        }

        ctx.restore();
      }

      // =====================================================================
      // LAYER B: INTERACTIVE 3D NATURAL EARTH GLOBE (Life on Earth & Humanity)
      // =====================================================================
      const earthOpacity = clamp((currentZoom - 0.12) / 0.72, 0, 1);
      if (earthOpacity > 0.01) {
        // Deep starry orbital backdrop behind Earth
        ctx.save();
        ctx.globalAlpha = earthOpacity;
        const bgGrad = ctx.createRadialGradient(cx, cy, minDim * 0.04, cx, cy, Math.max(w, h) * 0.82);
        bgGrad.addColorStop(0, '#0b1420');
        bgGrad.addColorStop(0.6, '#06090f');
        bgGrad.addColorStop(1, '#030508');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, w, h);

        for (let i = 0; i < stars.length; i++) {
          const s = stars[i];
          const sx = cx + s.x * w * 0.56;
          const sy = cy + s.y * h * 0.56;
          const twinkle = reducedMotion ? 0.85 : 0.65 + 0.35 * Math.sin(animTime * 1.4 + s.twinkleOffset);
          ctx.globalAlpha = earthOpacity * twinkle * (0.28 + s.depth * 0.58);
          ctx.fillStyle = s.hue;
          ctx.beginPath();
          ctx.arc(sx, sy, s.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        const ctrl = globeCtrlRef.current;

        // If the user switched tabs or moved time significantly, re-engage automatic landmass focus
        const tabChanged = activeTab !== ctrl.lastTrackedTab;
        const timeDelta = Math.abs(currentYearsAgo - ctrl.lastTrackedYearsAgo);
        const significantTimeMove =
          activeTab === 'humanity' ? timeDelta > 800 : timeDelta > 1_500_000;
        if (tabChanged || significantTimeMove) {
          ctrl.userControlled = false;
          ctrl.lastTrackedTab = activeTab;
          ctrl.lastTrackedYearsAgo = currentYearsAgo;
        }

        if (!ctrl.dragging) {
          const focus = !ctrl.userControlled ? getTargetGlobeFocus(activeTab, currentYearsAgo) : null;

          if (focus) {
            // Smoothly rotate globe to face the relevant landmass (e.g. Africa, Fertile Crescent, Yucatan, Americas)
            const targetSpin = -(focus.lon * Math.PI) / 180;
            const targetTilt = clamp(-(focus.lat * Math.PI) / 180 * 0.52, -0.45, 0.45);
            const easeRate = reducedMotion ? 1 : Math.min(1, dt * 3.8);
            ctrl.spinRad += wrapAngleDelta(targetSpin - ctrl.spinRad) * easeRate;
            ctrl.tiltRad += (targetTilt - ctrl.tiltRad) * easeRate;
            ctrl.velSpin *= 0.85;
            ctrl.velTilt *= 0.85;
          } else {
            ctrl.spinRad += ctrl.velSpin;
            ctrl.tiltRad = clamp(ctrl.tiltRad + ctrl.velTilt, -0.78, 0.78);
            ctrl.velSpin *= 0.92;
            ctrl.velTilt *= 0.9;

            const idleMs = now - ctrl.lastUserInteractMs;
            if (!reducedMotion && idleMs > 4500 && !ctrl.userControlled) {
              ctrl.spinRad += dt * (currentZoom > 1.45 ? 0.065 : 0.11);
            }
          }
        }

        const cloudShift = reducedMotion ? 40 : animTime * 4.8;
        renderEarthSphere(
          Math.min(currentYearsAgo, 4_540_000_000),
          currentZoom > 1.35,
          ctrl.spinRad,
          ctrl.tiltRad,
          cloudShift
        );

        const globeRadius = minDim * lerp(0.24, lerp(0.36, 0.42, clamp(currentZoom - 1, 0, 1)), earthOpacity);

        ctx.save();
        ctx.globalAlpha = earthOpacity;

        const hadean = clamp((currentYearsAgo - 3_900_000_000) / 600_000_000, 0, 1);
        const oxygen = clamp((2_450_000_000 - currentYearsAgo) / 400_000_000, 0, 1);
        const haloGrad = ctx.createRadialGradient(cx, cy, globeRadius * 0.9, cx, cy, globeRadius * 1.26);
        if (hadean > 0.25) {
          haloGrad.addColorStop(0, `rgba(242, 120, 64, ${0.42 * hadean})`);
          haloGrad.addColorStop(0.55, `rgba(196, 86, 48, ${0.15 * hadean})`);
          haloGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        } else {
          const haloColor = oxygen > 0.4 ? '84, 178, 246' : '116, 188, 168';
          haloGrad.addColorStop(0, `rgba(${haloColor}, 0.34)`);
          haloGrad.addColorStop(0.45, `rgba(${haloColor}, 0.11)`);
          haloGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        }
        ctx.fillStyle = haloGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, globeRadius * 1.26, 0, Math.PI * 2);
        ctx.fill();

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(globeCanvas, cx - globeRadius, cy - globeRadius, globeRadius * 2, globeRadius * 2);

        // Chicxulub Asteroid Impact Flash Ring at 66M years ago
        if (currentYearsAgo <= 67_200_000 && currentYearsAgo >= 64_500_000) {
          const impactIntensity = Math.sin(clamp((67_200_000 - currentYearsAgo) / 2_700_000, 0, 1) * Math.PI);
          const impactPt = projectLatLonToSphere(21.4, -89.5, ctrl.spinRad, ctrl.tiltRad, cx, cy, globeRadius);
          const ix = impactPt.visible ? impactPt.x : cx - globeRadius * 0.26;
          const iy = impactPt.visible ? impactPt.y : cy - globeRadius * 0.14;

          const blastGrad = ctx.createRadialGradient(ix, iy, 0, ix, iy, globeRadius * 0.4 * impactIntensity);
          blastGrad.addColorStop(0, `rgba(255, 248, 215, ${impactIntensity})`);
          blastGrad.addColorStop(0.32, `rgba(245, 134, 72, ${impactIntensity * 0.85})`);
          blastGrad.addColorStop(1, 'rgba(217, 98, 89, 0)');
          ctx.fillStyle = blastGrad;
          ctx.beginPath();
          ctx.arc(ix, iy, globeRadius * 0.4 * impactIntensity, 0, Math.PI * 2);
          ctx.fill();
        }

        // LAYER C: GLOBAL HUMAN SPREAD — LUMINOUS POPULATION DOTS & WARM GLOW
        const humanityLayerAlpha = clamp(currentZoom - 1.2, 0, 1) * 1.25;
        if (humanityLayerAlpha > 0.02 && currentYearsAgo <= 300_000) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';

          const densityRamp = clamp(1 - Math.log10(Math.max(100, currentYearsAgo)) / Math.log10(300_000), 0.25, 1);

          for (let i = 0; i < maps.humanDots.length; i++) {
            const dot = maps.humanDots[i];
            if (currentYearsAgo > dot.arrivalYearsAgo) continue;

            const pt = projectLatLonToSphere(dot.lat, dot.lon, ctrl.spinRad, ctrl.tiltRad, cx, cy, globeRadius * 1.003);
            if (!pt.visible) continue;

            const settleAge = clamp(
              (dot.arrivalYearsAgo - currentYearsAgo) / Math.max(2500, dot.arrivalYearsAgo * 0.14),
              0.15,
              1
            );
            const limbFade = clamp((pt.z - 0.03) * 3.2, 0, 1);
            const alpha = humanityLayerAlpha * settleAge * limbFade;

            const glowR = (3.4 + densityRamp * 4.8) * dot.densityWeight;
            const gGrad = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, glowR);
            gGrad.addColorStop(0, `rgba(255, 214, 134, ${alpha * (0.45 + densityRamp * 0.35)})`);
            gGrad.addColorStop(0.5, `rgba(235, 136, 76, ${alpha * (0.2 + densityRamp * 0.16)})`);
            gGrad.addColorStop(1, 'rgba(235, 136, 76, 0)');
            ctx.fillStyle = gGrad;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, glowR, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = `rgba(255, 240, 198, ${alpha * 0.92})`;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 1.05 + densityRamp * 0.65, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.restore();
        }

        ctx.restore();
      }

      ctx.restore();
      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const canSpinGlobe = tab === 'life' || tab === 'humanity';
  const showEarthZoomBtn = tab === 'universe' && yearsAgo <= 4_540_000_000;
  const showHumanityZoomBtn = tab === 'life' && yearsAgo <= 5_000_000;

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
    ctrl.velSpin = 0;
    ctrl.velTilt = 0;
    ctrl.lastUserInteractMs = performance.now();
    setIsDraggingGlobe(true);
    setHasSpunGlobe(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    // Subtle mouse parallax in Universe mode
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

    const dSpin = dx * 0.0085;
    const dTilt = dy * 0.0065;
    ctrl.spinRad += dSpin;
    ctrl.tiltRad = clamp(ctrl.tiltRad + dTilt, -0.78, 0.78);
    ctrl.velSpin = dSpin * 0.65;
    ctrl.velTilt = dTilt * 0.55;
    ctrl.lastUserInteractMs = performance.now();
  };

  const handlePointerUp = () => {
    const ctrl = globeCtrlRef.current;
    if (!ctrl.dragging) return;
    ctrl.dragging = false;
    ctrl.lastUserInteractMs = performance.now();
    setIsDraggingGlobe(false);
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
            ? 'Realistic cosmological visualization transitioning from the Big Bang and Cosmic Web through Cosmic Dawn, the James Webb Ultra Deep Field, the birth of our Solar System, and our Milky Way'
            : tab === 'life'
            ? 'Interactive 3D rotating Earth with real continents showing oceans, ice ages, and atmosphere — drag to spin'
            : 'Interactive 3D Earth showing human population spreading across every continent — drag to spin the globe'
        }
      />

      {canSpinGlobe && !hasSpunGlobe && (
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
    </div>
  );
};
