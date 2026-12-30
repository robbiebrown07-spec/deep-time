import { geoEquirectangular, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import landAtlas from 'world-atlas/land-110m.json';

/**
 * High-resolution 1024x512 paleogeographic Earth texture engine.
 * Combines exact Natural Earth 110m modern continents with scientifically modeled
 * ancient supercontinent snapshots across 4.54 billion years:
 *   1. Archean Cratons (~3.2B ya)
 *   2. Rodinia Supercontinent (~900M ya)
 *   3. Gondwana & Dispersed Equatorial Continents (~450M ya)
 *   4. Pangaea Supercontinent (~250M ya)
 *   5. Cretaceous Earth — narrow Atlantic, Western Interior Seaway, island India (~90M ya)
 *   6. Exact Modern Continents (Natural Earth 110m)
 */

export const MAP_W = 1024;
export const MAP_H = 512;

export interface HumanDot {
  lat: number;
  lon: number;
  arrivalYearsAgo: number;
  densityWeight: number;
}

export interface PlanetMaps {
  archeanField: Float32Array;
  rodiniaField: Float32Array;
  gondwanaField: Float32Array;
  pangaeaField: Float32Array;
  cretaceousField: Float32Array;
  modernField: Float32Array;
  modernLand: Float32Array;
  coastalShelf: Float32Array;
  relief: Float32Array;
  aridity: Float32Array;
  coastNoise: Float32Array;
  clouds: Float32Array;
  cities: Float32Array;
  humanDots: HumanDot[];
}

export function sampleMapBilinear(arr: Float32Array, uFloat: number, vFloat: number): number {
  const x0 = ((Math.floor(uFloat) % MAP_W) + MAP_W) % MAP_W;
  const x1 = (x0 + 1) % MAP_W;
  const y0 = Math.max(0, Math.min(MAP_H - 1, Math.floor(vFloat)));
  const y1 = Math.max(0, Math.min(MAP_H - 1, y0 + 1));
  const fx = uFloat - Math.floor(uFloat);
  const fy = vFloat - Math.floor(vFloat);

  const row0 = y0 * MAP_W;
  const row1 = y1 * MAP_W;
  const v00 = arr[row0 + x0];
  const v10 = arr[row0 + x1];
  const v01 = arr[row1 + x0];
  const v11 = arr[row1 + x1];

  const top = v00 + (v10 - v00) * fx;
  const bot = v01 + (v11 - v01) * fx;
  return top + (bot - top) * fy;
}

function hash3(x: number, y: number, z: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}

function noise3(x: number, y: number, z: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const fx = smoothstep(x - ix);
  const fy = smoothstep(y - iy);
  const fz = smoothstep(z - iz);

  const n000 = hash3(ix, iy, iz);
  const n100 = hash3(ix + 1, iy, iz);
  const n010 = hash3(ix, iy + 1, iz);
  const n110 = hash3(ix + 1, iy + 1, iz);
  const n001 = hash3(ix, iy, iz + 1);
  const n101 = hash3(ix + 1, iy, iz + 1);
  const n011 = hash3(ix, iy + 1, iz + 1);
  const n111 = hash3(ix + 1, iy + 1, iz + 1);

  const nx00 = n000 + (n100 - n000) * fx;
  const nx10 = n010 + (n110 - n010) * fx;
  const nx01 = n001 + (n101 - n001) * fx;
  const nx11 = n011 + (n111 - n011) * fx;

  const nxy0 = nx00 + (nx10 - nx00) * fy;
  const nxy1 = nx01 + (nx11 - nx01) * fy;

  return nxy0 + (nxy1 - nxy0) * fz;
}

function fbm3(x: number, y: number, z: number, octaves = 4): number {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    value += amp * noise3(x * freq, y * freq, z * freq);
    freq *= 2.05;
    amp *= 0.5;
  }
  return value;
}

// Accurate major modern arid desert regions [lat, lon, rLat, rLon, strength]
const DESERT_ZONES: Array<[number, number, number, number, number]> = [
  [23, 13, 13, 28, 1.0],
  [24, 46, 11, 14, 0.95],
  [41, 66, 10, 20, 0.72],
  [42, 103, 7, 15, 0.78],
  [-24, 133, 10, 16, 0.88],
  [33, -111, 8, 10, 0.72],
  [-23, 16, 9, 6, 0.75],
  [-22, -69, 9, 4, 0.78],
];

// Accurate major modern mountain belts [lat, lon, rLat, rLon, height]
const MOUNTAIN_ZONES: Array<[number, number, number, number, number]> = [
  [32, 86, 8, 18, 1.0],
  [-18, -69, 26, 5, 0.9],
  [44, -110, 18, 8, 0.75],
  [46, 10, 4, 9, 0.65],
  [8, 39, 9, 5, 0.65],
];

// Real-world nighttime metropolitan constellations [lat, lon, radiusDeg, intensity]
const CITY_HUBS: Array<[number, number, number, number]> = [
  [51.5, -0.1, 6, 1.0],
  [48.8, 2.3, 7, 0.95],
  [51.0, 10.5, 8, 0.95],
  [43.5, 12.5, 7, 0.9],
  [40.4, -3.7, 6, 0.8],
  [55.7, 37.6, 7, 0.85],
  [41.0, 29.0, 6, 0.85],
  [30.0, 31.2, 4.5, 1.0],
  [26.0, 32.5, 3.5, 0.7],
  [25.2, 55.3, 4.5, 0.85],
  [28.6, 77.2, 9, 1.0],
  [19.0, 72.8, 7, 0.88],
  [13.0, 80.2, 6, 0.8],
  [39.9, 116.4, 8, 1.0],
  [31.2, 121.5, 8, 1.0],
  [23.1, 113.3, 7, 0.95],
  [35.7, 139.7, 6, 1.0],
  [37.5, 127.0, 5, 0.95],
  [-6.2, 106.8, 6, 0.8],
  [13.7, 100.5, 5, 0.75],
  [40.7, -74.0, 8, 1.0],
  [41.8, -87.6, 7, 0.9],
  [33.7, -84.4, 7, 0.82],
  [29.7, -95.4, 6, 0.85],
  [34.0, -118.2, 6.5, 0.95],
  [19.4, -99.1, 5.5, 0.88],
  [-23.5, -46.6, 6.5, 0.9],
  [-34.6, -58.4, 5, 0.78],
  [-33.4, -70.6, 4.5, 0.76],
  [-12.0, -77.0, 4.5, 0.72],
  [4.7, -74.1, 5, 0.76],
  [23.1, -82.4, 4.5, 0.68],
  [6.5, 3.4, 5.5, 0.76],
  [-1.3, 36.8, 4.5, 0.7],
  [-26.2, 28.0, 5, 0.76],
  [-33.9, 18.4, 4, 0.7],
  [-18.9, 47.5, 4, 0.58],
  [-33.8, 151.2, 5, 0.82],
  [-31.9, 115.9, 4, 0.66],
  [-36.8, 174.8, 4.5, 0.82],
  [-41.3, 174.8, 4, 0.76],
  [14.6, 121.0, 5.5, 0.84],
  [25.0, 121.5, 4, 0.88],
  [64.1, -21.9, 3.5, 0.62],
];

// =========================================================================
// PALEOGEOGRAPHIC CONTINENT POLYGONS (lat, lon pairs in degrees)
// Modeled after Christopher Scotese's PALEOMAP & EarthByte reconstructions
// =========================================================================
type LatLonPoly = Array<[number, number]>; // [lon, lat]

function lonToX(lon: number): number {
  return ((lon + 180) / 360) * MAP_W;
}

function latToY(lat: number): number {
  return ((90 - lat) / 180) * MAP_H;
}

function drawSmoothPoly(ctx: CanvasRenderingContext2D, pts: LatLonPoly, offsetLon = 0) {
  if (pts.length < 3) return;
  ctx.beginPath();
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const p0 = pts[i];
    const p1 = pts[(i + 1) % n];
    const x0 = lonToX(p0[0] + offsetLon);
    const y0 = latToY(p0[1]);
    const mx = lonToX((p0[0] + p1[0]) * 0.5 + offsetLon);
    const my = latToY((p0[1] + p1[1]) * 0.5);
    if (i === 0) {
      const prev = pts[n - 1];
      ctx.moveTo(lonToX((prev[0] + p0[0]) * 0.5 + offsetLon), latToY((prev[1] + p0[1]) * 0.5));
    }
    ctx.quadraticCurveTo(x0, y0, mx, my);
  }
  ctx.closePath();
  ctx.fill();
}

/**
 * Rasterize paleogeographic polygons onto a 1024x512 blurred elevation field (0..1, 0.5 = coastline)
 * with horizontal wraparound so continents crossing the antimeridian blend seamlessly.
 */
function rasterizePaleoField(polys: LatLonPoly[], blurPx = 14): Float32Array {
  const raw = document.createElement('canvas');
  raw.width = MAP_W;
  raw.height = MAP_H;
  const rCtx = raw.getContext('2d');

  const blurred = document.createElement('canvas');
  blurred.width = MAP_W;
  blurred.height = MAP_H;
  const bCtx = blurred.getContext('2d');

  const field = new Float32Array(MAP_W * MAP_H);
  if (!rCtx || !bCtx) return field;

  rCtx.fillStyle = '#000000';
  rCtx.fillRect(0, 0, MAP_W, MAP_H);
  rCtx.fillStyle = '#ffffff';

  for (const poly of polys) {
    drawSmoothPoly(rCtx, poly, 0);
    // Draw wrapped copies for clean antimeridian continuity
    drawSmoothPoly(rCtx, poly, -360);
    drawSmoothPoly(rCtx, poly, 360);
  }

  bCtx.fillStyle = '#000000';
  bCtx.fillRect(0, 0, MAP_W, MAP_H);
  bCtx.filter = `blur(${blurPx}px)`;
  bCtx.drawImage(raw, 0, 0);
  bCtx.filter = 'none';

  const data = bCtx.getImageData(0, 0, MAP_W, MAP_H).data;
  for (let i = 0; i < MAP_W * MAP_H; i++) {
    field[i] = data[i * 4] / 255;
  }
  return field;
}

// 1. ARCHEAN (~3.2B ya): Small primordial volcanic cratons (Vaalbara, Ur, Kenorland seeds)
const ARCHEAN_POLYS: LatLonPoly[] = [
  // Vaalbara (Kaapvaal + Pilbara proto-craton)
  [[-14, -18], [4, -12], [14, -22], [6, -34], [-10, -32]],
  // Ur proto-craton
  [[46, 12], [62, 18], [68, 4], [54, -4], [42, 2]],
  // Superior / Slave volcanic arc
  [[-76, 26], [-56, 32], [-48, 18], [-62, 12], [-78, 16]],
  // Small island arcs
  [[112, -26], [126, -20], [130, -32], [116, -36]],
  [[-132, -8], [-118, -4], [-114, -16], [-128, -20]],
  [[18, 42], [32, 46], [36, 36], [22, 32]],
];

// 2. RODINIA (~900M ya): Massive equatorial/southern supercontinent with Laurentia at core
const RODINIA_POLYS: LatLonPoly[] = [
  // Central Laurentia + Siberia (north-central core)
  [[-42, 34], [-12, 44], [24, 38], [32, 12], [16, -6], [-22, -8], [-44, 10]],
  // East Antarctica + Australia + India wing (west / southwest of Laurentia)
  [[-88, 22], [-44, 28], [-38, -8], [-58, -38], [-94, -34], [-104, -4]],
  // Amazonia + Baltica + West Africa (east / southeast wing)
  [[18, 24], [56, 28], [76, 6], [66, -28], [32, -36], [12, -12]],
  // Congo + Kalahari southern lobe
  [[-36, -12], [18, -14], [30, -48], [-14, -58], [-48, -42]],
  // South China / Tarim northern archipelago
  [[-26, 46], [12, 54], [28, 42], [-6, 36]],
];

// 3. GONDWANA (~450M ya — Ordovician / Silurian / Early Devonian):
//    Huge southern supercontinent covering the South Pole + dispersed tropical northern continents!
const GONDWANA_POLYS: LatLonPoly[] = [
  // Giant Gondwana (South America + Africa + Arabia + India + Antarctica + Australia fused in South!)
  [
    [-68, -26], [-24, -18], [18, -12], [58, -6], [104, 10], [136, 6],
    [146, -26], [116, -54], [62, -74], [-4, -84], [-62, -74], [-82, -48],
  ],
  // Laurentia (warm equatorial North America)
  [[-108, 12], [-72, 22], [-56, 4], [-66, -14], [-98, -12], [-114, -2]],
  // Baltica (equatorial / south-temperate Europe)
  [[-34, 8], [-8, 16], [4, -4], [-16, -16], [-38, -8]],
  // Siberia (northern tropical island continent)
  [[34, 34], [74, 42], [86, 20], [58, 12], [30, 20]],
  // North & South China micro-continents
  [[112, 28], [136, 34], [142, 18], [118, 16]],
  [[146, 36], [166, 34], [162, 20], [142, 24]],
];

// 4. PANGAEA (~250M ya — Permian / Early Triassic):
//    Iconic C-shaped pole-to-pole supercontinent enclosing the Tethys Ocean!
const PANGAEA_POLYS: LatLonPoly[] = [
  // Laurasia (North America + Europe + Asia fused in the northern crescent)
  [
    [-72, 14], [-58, 46], [-18, 66], [42, 72], [96, 64], [118, 42],
    [94, 24], [52, 26], [14, 14], [-22, 4], [-56, 2],
  ],
  // Gondwana arm (South America + Africa + India + Antarctica + Australia in southern crescent)
  [
    [-64, 6], [-18, 8], [18, 0], [34, -18], [64, -28], [104, -36],
    [118, -56], [76, -74], [12, -78], [-44, -66], [-66, -34],
  ],
  // Cimmeria / South China Tethyan micro-continents
  [[96, 8], [124, 16], [134, 2], [110, -6]],
];

// 5. CRETACEOUS (~90M ya — Age of Dinosaurs):
//    Pangaea rifted apart: Narrow Atlantic, Western Interior Seaway splitting North America,
//    Island India racing north across the Tethys, flooded European archipelago, warm ice-free Antarctica!
const CRETACEOUS_POLYS: LatLonPoly[] = [
  // Laramidia (Western North America — west of the Western Interior Seaway!)
  [[-142, 62], [-116, 64], [-106, 46], [-102, 24], [-114, 18], [-126, 36], [-146, 52]],
  // Appalachia + Greenland (Eastern North America — east of the Western Interior Seaway!)
  [[-86, 54], [-52, 72], [-34, 62], [-56, 38], [-76, 30], [-90, 38]],
  // South America (freshly separated from Africa by narrow South Atlantic)
  [[-74, 8], [-44, 2], [-34, -16], [-52, -48], [-68, -54], [-78, -22]],
  // Africa (slightly south of modern position, separated from Arabia/Europe by Tethys)
  [[-18, 22], [14, 26], [42, 16], [44, -14], [22, -38], [6, -34], [-6, -2], [-20, 8]],
  // Europe (warm flooded Cretaceous islands!)
  [[-10, 48], [14, 54], [26, 44], [4, 38]],
  [[16, 62], [38, 66], [42, 54], [20, 52]],
  // Eurasia / Asia (vast northern landmass before India collides)
  [[44, 66], [108, 72], [148, 62], [134, 36], [106, 20], [74, 28], [46, 42]],
  // ISLAND INDIA racing northward across the Tethys Ocean (~20°S)!
  [[54, -14], [70, -12], [74, -28], [62, -38], [50, -28]],
  // Madagascar (just separating from India)
  [[42, -26], [49, -24], [48, -36], [41, -34]],
  // Antarctica + Australia still connected in the warm ice-free south!
  [
    [-64, -68], [10, -70], [88, -66], [138, -58], [156, -36],
    [134, -28], [110, -40], [92, -60], [18, -82], [-58, -80],
  ],
];

let cachedMaps: PlanetMaps | null = null;

function rasterizeNaturalEarth(): { land: Float32Array; field: Float32Array; shelf: Float32Array } {
  const land = new Float32Array(MAP_W * MAP_H);
  const field = new Float32Array(MAP_W * MAP_H);
  const shelf = new Float32Array(MAP_W * MAP_H);

  const topology = landAtlas as unknown as Topology<{ land: GeometryCollection }>;
  const geo = feature(topology, topology.objects.land);

  const projection = geoEquirectangular().fitExtent(
    [
      [0, 0],
      [MAP_W, MAP_H],
    ],
    { type: 'Sphere' }
  );

  const landCanvas = document.createElement('canvas');
  landCanvas.width = MAP_W;
  landCanvas.height = MAP_H;
  const lCtx = landCanvas.getContext('2d');

  const fieldCanvas = document.createElement('canvas');
  fieldCanvas.width = MAP_W;
  fieldCanvas.height = MAP_H;
  const fCtx = fieldCanvas.getContext('2d');

  const shelfCanvas = document.createElement('canvas');
  shelfCanvas.width = MAP_W;
  shelfCanvas.height = MAP_H;
  const sCtx = shelfCanvas.getContext('2d');

  if (lCtx && fCtx && sCtx) {
    const pathGen = geoPath(projection, lCtx);
    lCtx.fillStyle = '#000000';
    lCtx.fillRect(0, 0, MAP_W, MAP_H);
    lCtx.fillStyle = '#ffffff';
    lCtx.beginPath();
    pathGen(geo);
    lCtx.fill();

    // Smooth tectonic distance field for morphing Cretaceous -> Modern Earth seamlessly
    fCtx.fillStyle = '#000000';
    fCtx.fillRect(0, 0, MAP_W, MAP_H);
    fCtx.filter = 'blur(12px)';
    fCtx.drawImage(landCanvas, 0, 0);
    fCtx.filter = 'none';

    // Crisp coastal shelf halo for authentic shallow turquoise waters
    sCtx.fillStyle = '#000000';
    sCtx.fillRect(0, 0, MAP_W, MAP_H);
    sCtx.filter = 'blur(9px)';
    sCtx.drawImage(landCanvas, 0, 0);
    sCtx.filter = 'none';

    const lData = lCtx.getImageData(0, 0, MAP_W, MAP_H).data;
    const fData = fCtx.getImageData(0, 0, MAP_W, MAP_H).data;
    const sData = sCtx.getImageData(0, 0, MAP_W, MAP_H).data;
    for (let i = 0; i < MAP_W * MAP_H; i++) {
      land[i] = lData[i * 4] / 255;
      field[i] = fData[i * 4] / 255;
      shelf[i] = sData[i * 4] / 255;
    }
  }

  return { land, field, shelf };
}

export function getPlanetMaps(): PlanetMaps {
  if (cachedMaps) return cachedMaps;

  const { land: modernLand, field: modernField, shelf: coastalShelf } = rasterizeNaturalEarth();
  const archeanField = rasterizePaleoField(ARCHEAN_POLYS, 14);
  const rodiniaField = rasterizePaleoField(RODINIA_POLYS, 16);
  const gondwanaField = rasterizePaleoField(GONDWANA_POLYS, 16);
  const pangaeaField = rasterizePaleoField(PANGAEA_POLYS, 16);
  const cretaceousField = rasterizePaleoField(CRETACEOUS_POLYS, 13);

  const relief = new Float32Array(MAP_W * MAP_H);
  const aridity = new Float32Array(MAP_W * MAP_H);
  const coastNoise = new Float32Array(MAP_W * MAP_H);
  const clouds = new Float32Array(MAP_W * MAP_H);
  const cities = new Float32Array(MAP_W * MAP_H);

  for (let y = 0; y < MAP_H; y++) {
    const latDeg = 90 - ((y + 0.5) / MAP_H) * 180;
    const latRad = (latDeg * Math.PI) / 180;
    const cosLat = Math.cos(latRad);
    const sinLat = Math.sin(latRad);

    for (let x = 0; x < MAP_W; x++) {
      const lonDeg = ((x + 0.5) / MAP_W) * 360 - 180;
      const lonRad = (lonDeg * Math.PI) / 180;

      const sx = cosLat * Math.cos(lonRad);
      const sy = sinLat;
      const sz = cosLat * Math.sin(lonRad);

      const idx = y * MAP_W + x;

      // Fractal shoreline roughness so ancient supercontinents have crisp organic bays & peninsulas
      coastNoise[idx] = fbm3(sx * 5.2 + 3.7, sy * 5.2 - 2.1, sz * 5.2 + 8.4, 4);

      // Topography / relief
      let mtn = 0;
      for (let i = 0; i < MOUNTAIN_ZONES.length; i++) {
        const [mLat, mLon, rLat, rLon, h] = MOUNTAIN_ZONES[i];
        let dLon = Math.abs(lonDeg - mLon);
        if (dLon > 180) dLon = 360 - dLon;
        const d2 = Math.pow((latDeg - mLat) / rLat, 2) + Math.pow(dLon / rLon, 2);
        if (d2 < 3) mtn = Math.max(mtn, h * Math.exp(-d2 * 1.4));
      }
      const grain = fbm3(sx * 7.5 + 1.2, sy * 7.5 - 3.4, sz * 7.5 + 6.1, 3);
      relief[idx] = Math.min(1, mtn * 0.72 + grain * 0.42);

      // Modern desert/aridity map
      let arid = 0;
      for (let i = 0; i < DESERT_ZONES.length; i++) {
        const [dLat, dLonC, rLat, rLon, strength] = DESERT_ZONES[i];
        let dLon = Math.abs(lonDeg - dLonC);
        if (dLon > 180) dLon = 360 - dLon;
        const d2 = Math.pow((latDeg - dLat) / rLat, 2) + Math.pow(dLon / rLon, 2);
        if (d2 < 2.8) arid = Math.max(arid, strength * Math.exp(-d2 * 1.25));
      }
      aridity[idx] = Math.max(0, Math.min(1, arid + (grain - 0.5) * 0.25));

      // Swirling global cloud systems
      const curl = fbm3(sx * 2.2 + 9.0, sy * 2.8, sz * 2.2 - 4.0, 3) * 0.85;
      const cNoise = fbm3(sx * 4.2 + curl + 18.0, sy * 5.8 - curl, sz * 4.2 + 7.0, 4);
      const itczBand = 0.82 + 0.18 * Math.cos(latRad * 3.8);
      clouds[idx] = Math.max(0, Math.min(1, (cNoise * itczBand - 0.48) * 3.1));

      // Nighttime city lights snapped strictly onto real Natural Earth land
      let cityGlow = 0;
      if (modernLand[idx] > 0.55) {
        for (let i = 0; i < CITY_HUBS.length; i++) {
          const [cLat, cLon, rad, intensity] = CITY_HUBS[i];
          let dLon = Math.abs(lonDeg - cLon);
          if (dLon > 180) dLon = 360 - dLon;
          if (Math.abs(latDeg - cLat) > rad * 1.6 || dLon > rad * 1.6) continue;
          const dist = Math.hypot(latDeg - cLat, dLon);
          if (dist < rad * 1.5) {
            const fineSparkle = hash3(Math.floor(x * 0.9), Math.floor(y * 0.9), 3.1);
            const cluster = fbm3(sx * 26.0, sy * 26.0, sz * 26.0, 2);
            const g =
              intensity *
              Math.exp(-(dist * dist) / (2 * rad * rad * 0.28)) *
              (0.2 + 0.8 * Math.pow(fineSparkle * cluster * 1.6, 1.7));
            if (g > cityGlow) cityGlow = g;
          }
        }
      }
      cities[idx] = Math.min(1, cityGlow);
    }
  }

  // Real land-locked human population spread dots across EVERY inhabited landmass & island chain
  const humanDots: HumanDot[] = [];
  const sampleDotLand = (latD: number, lonD: number, threshold = 0.55): boolean => {
    const ux = ((Math.floor(((lonD + 180) / 360) * MAP_W) % MAP_W) + MAP_W) % MAP_W;
    const vy = Math.max(0, Math.min(MAP_H - 1, Math.floor(((90 - latD) / 180) * MAP_H)));
    return modernLand[vy * MAP_W + ux] > threshold;
  };

  const regions: Array<[number, number, number, number, number, number, number, number, number]> = [
    [-35, 36, -18, 52, 300_000, 90_000, 155, 0.92, 0.58],
    [13, 39, 28, 62, 100_000, 52_000, 70, 1.0, 0.55],
    [6, 38, 60, 123, 68_000, 30_000, 185, 1.05, 0.55],
    [-11, 20, 94, 142, 58_000, 18_000, 75, 0.92, 0.35],
    [-44, -10, 112, 155, 56_000, 32_000, 72, 0.88, 0.45],
    [35, 64, -11, 48, 48_000, 16_000, 155, 1.0, 0.48],
    [30, 46, 125, 146, 38_000, 8_000, 46, 1.0, 0.35],
    [36, 68, 48, 168, 42_000, 15_000, 105, 0.82, 0.52],
    [14, 65, -162, -55, 21_000, 10_000, 165, 0.96, 0.52],
    [-55, 13, -82, -34, 16_000, 8_000, 120, 0.92, 0.52],
    [10, 24, -85, -59, 6_500, 1_800, 26, 0.88, 0.25],
    [-26, -12, 43, 51, 2_200, 1_200, 22, 0.88, 0.35],
    [-47, -34, 166, 179, 800, 620, 24, 0.95, 0.25],
    [63, 67, -25, -13, 1_160, 1_050, 8, 0.85, 0.25],
    [60, 71, 4, 32, 11_000, 4_000, 22, 0.82, 0.45],
    [22, 42, 30, 125, 11_500, 1_200, 95, 1.2, 0.55],
    [35, 57, -9, 38, 8_000, 500, 75, 1.15, 0.48],
    [18, 49, -125, -68, 6_000, 180, 70, 1.15, 0.52],
    [-35, 14, -16, 42, 8_000, 180, 65, 1.1, 0.55],
  ];

  let seed = 4219;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (const [latMin, latMax, lonMin, lonMax, earlyYa, lateYa, targetCount, weight, landThresh] of regions) {
    let added = 0;
    let attempts = 0;
    while (added < targetCount && attempts < targetCount * 22) {
      attempts++;
      const lat = latMin + nextRand() * (latMax - latMin);
      const lon = lonMin + nextRand() * (lonMax - lonMin);
      if (lat > 71 || lat < -56) continue;
      if (!sampleDotLand(lat, lon, landThresh)) continue;

      const u = ((Math.floor(((lon + 180) / 360) * MAP_W) % MAP_W) + MAP_W) % MAP_W;
      const v = Math.max(0, Math.min(MAP_H - 1, Math.floor(((90 - lat) / 180) * MAP_H)));
      const aridPenalty = aridity[v * MAP_W + u];
      if (aridPenalty > 0.72 && nextRand() < 0.7) continue;

      const arrivalYearsAgo = earlyYa - nextRand() * (earlyYa - lateYa);
      humanDots.push({
        lat,
        lon,
        arrivalYearsAgo,
        densityWeight: weight * (0.72 + nextRand() * 0.55),
      });
      added++;
    }
  }

  const guaranteedIslands: Array<[number, number, number, number]> = [
    [-35.3, 173.9, 760, 1.05],
    [-36.8, 174.8, 750, 1.15],
    [-37.8, 176.2, 740, 1.0],
    [-38.7, 178.0, 730, 0.95],
    [-39.5, 174.2, 720, 0.95],
    [-41.3, 174.8, 710, 1.1],
    [-41.8, 172.6, 700, 0.95],
    [-43.5, 172.6, 690, 1.1],
    [-44.7, 169.1, 680, 0.95],
    [-45.9, 170.5, 670, 1.0],
    [-46.4, 168.4, 660, 0.9],
    [21.3, -157.8, 1_050, 1.05],
    [19.6, -155.5, 1_000, 1.0],
    [-17.7, -149.4, 1_100, 0.95],
    [-13.8, -172.0, 2_800, 0.95],
    [-18.0, 178.0, 3_000, 1.0],
    [-21.2, 165.5, 3_100, 0.92],
    [-9.4, 160.0, 30_000, 0.95],
    [-6.0, 145.5, 48_000, 1.05],
    [-42.8, 147.3, 40_000, 1.0],
    [7.8, 80.7, 45_000, 1.05],
    [23.8, 121.0, 30_000, 1.05],
    [35.7, 139.7, 36_000, 1.15],
    [43.1, 141.3, 25_000, 0.95],
    [51.5, -0.1, 38_000, 1.15],
    [53.3, -6.3, 12_000, 1.0],
    [64.1, -21.9, 1_150, 0.98],
    [64.2, -51.7, 4_500, 0.85],
    [18.2, -66.5, 5_500, 0.95],
    [22.0, -79.5, 6_000, 1.0],
    [-19.0, 47.5, 2_000, 1.0],
    [-20.3, 57.5, 420, 0.85],
    [-53.2, -70.9, 12_500, 0.88],
  ];

  for (const [lat, lon, arrivalYearsAgo, densityWeight] of guaranteedIslands) {
    humanDots.push({ lat, lon, arrivalYearsAgo, densityWeight });
  }

  cachedMaps = {
    archeanField,
    rodiniaField,
    gondwanaField,
    pangaeaField,
    cretaceousField,
    modernField,
    modernLand,
    coastalShelf,
    relief,
    aridity,
    coastNoise,
    clouds,
    cities,
    humanDots,
  };
  return cachedMaps;
}

/** Human-friendly paleogeography label for the active timestamp on Life on Earth */
export function getPaleoContinentLabel(yearsAgo: number): string {
  if (yearsAgo > 3_950_000_000) return 'Molten Magma Crust';
  if (yearsAgo > 2_000_000_000) return 'Early Volcanic Cratons';
  if (yearsAgo > 730_000_000) return 'Rodinia Supercontinent';
  if (yearsAgo >= 620_000_000) return 'Snowball Earth';
  if (yearsAgo > 330_000_000) return 'Gondwana & Equatorial Seas';
  if (yearsAgo > 180_000_000) return 'Pangaea Supercontinent';
  if (yearsAgo > 55_000_000) return 'Cretaceous Continents';
  return 'Modern Continents';
}

/** Project a (lat, lon) coordinate onto the front hemisphere of the 2-axis tilted 3D sphere */
export function projectLatLonToSphere(
  latDeg: number,
  lonDeg: number,
  spinRad: number,
  tiltRad: number,
  cx: number,
  cy: number,
  radius: number
): { x: number; y: number; z: number; visible: boolean } {
  const lat = (latDeg * Math.PI) / 180;
  const lon = (lonDeg * Math.PI) / 180 + spinRad;

  const x0 = Math.cos(lat) * Math.sin(lon);
  const y0 = -Math.sin(lat);
  const z0 = Math.cos(lat) * Math.cos(lon);

  const cosT = Math.cos(tiltRad);
  const sinT = Math.sin(tiltRad);
  const y3 = y0 * cosT - z0 * sinT;
  const z3 = y0 * sinT + z0 * cosT;

  return {
    x: cx + x0 * radius,
    y: cy + y3 * radius,
    z: z3,
    visible: z3 > 0.03,
  };
}
