import { geoEquirectangular, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import landAtlas from 'world-atlas/land-110m.json';

/**
 * High-resolution 1024x512 Earth texture engine powered by real Natural Earth 110m
 * coastlines + geographically accurate biomes (Sahara, Amazon, Himalayas, polar ice),
 * shallow turquoise coastal shelves, realistic tectonic Pangaea drift, clouds, and
 * pinpoint nighttime city lights.
 */

export const MAP_W = 1024;
export const MAP_H = 512;

export interface HumanDot {
  lat: number;
  lon: number;
  arrivalYearsAgo: number;
  densityWeight: number; // higher in dense historic cradles & modern population centers
}

export interface PlanetMaps {
  ancientLand: Float32Array;
  modernLand: Float32Array;
  coastalShelf: Float32Array;
  relief: Float32Array;
  aridity: Float32Array;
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

// Accurate major arid desert regions [lat, lon, rLat, rLon, strength]
const DESERT_ZONES: Array<[number, number, number, number, number]> = [
  [23, 13, 13, 28, 1.0],    // Sahara
  [24, 46, 11, 14, 0.95],   // Arabian Peninsula
  [41, 66, 10, 20, 0.72],   // Central Asia / Kyzylkum
  [42, 103, 7, 15, 0.78],   // Gobi
  [-24, 133, 10, 16, 0.88], // Australian Outback
  [33, -111, 8, 10, 0.72],  // Mojave / Sonoran
  [-23, 16, 9, 6, 0.75],    // Namib / Kalahari
  [-22, -69, 9, 4, 0.78],   // Atacama
];

// Accurate major mountain belts [lat, lon, rLat, rLon, height]
const MOUNTAIN_ZONES: Array<[number, number, number, number, number]> = [
  [32, 86, 8, 18, 1.0],     // Himalayas & Tibetan Plateau
  [-18, -69, 26, 5, 0.9],   // Andes
  [44, -110, 18, 8, 0.75],  // Rockies
  [46, 10, 4, 9, 0.65],     // Alps
  [8, 39, 9, 5, 0.65],      // Ethiopian Highlands
];

// Real-world nighttime metropolitan constellations [lat, lon, radiusDeg, intensity]
const CITY_HUBS: Array<[number, number, number, number]> = [
  [51.5, -0.1, 6, 1.0],     // London / UK
  [48.8, 2.3, 7, 0.95],     // Paris / Benelux
  [51.0, 10.5, 8, 0.95],    // Germany / Central Europe
  [43.5, 12.5, 7, 0.9],     // Italy
  [40.4, -3.7, 6, 0.8],     // Spain
  [55.7, 37.6, 7, 0.85],    // Moscow
  [41.0, 29.0, 6, 0.85],    // Istanbul / Aegean
  [30.0, 31.2, 4.5, 1.0],   // Cairo / Nile Delta
  [26.0, 32.5, 3.5, 0.7],   // Nile Valley
  [25.2, 55.3, 4.5, 0.85],  // Persian Gulf
  [28.6, 77.2, 9, 1.0],     // Northern India / Ganges
  [19.0, 72.8, 7, 0.88],    // Western India
  [13.0, 80.2, 6, 0.8],     // Southern India
  [39.9, 116.4, 8, 1.0],    // Beijing / North China
  [31.2, 121.5, 8, 1.0],    // Shanghai / Yangtze
  [23.1, 113.3, 7, 0.95],   // Pearl River Delta
  [35.7, 139.7, 6, 1.0],    // Tokyo / Japan
  [37.5, 127.0, 5, 0.95],   // Seoul / Korea
  [-6.2, 106.8, 6, 0.8],    // Java / Indonesia
  [13.7, 100.5, 5, 0.75],   // Bangkok / SE Asia
  [40.7, -74.0, 8, 1.0],    // US Northeast Corridor
  [41.8, -87.6, 7, 0.9],    // US Midwest
  [33.7, -84.4, 7, 0.82],   // US Southeast
  [29.7, -95.4, 6, 0.85],   // Texas
  [34.0, -118.2, 6.5, 0.95],// California
  [19.4, -99.1, 5.5, 0.88], // Mexico City
  [-23.5, -46.6, 6.5, 0.9], // Sao Paulo / Rio
  [-34.6, -58.4, 5, 0.78],  // Buenos Aires
  [-33.4, -70.6, 4.5, 0.76],// Santiago, Chile
  [-12.0, -77.0, 4.5, 0.72],// Lima, Peru
  [4.7, -74.1, 5, 0.76],    // Bogota, Colombia
  [23.1, -82.4, 4.5, 0.68], // Havana / Caribbean
  [6.5, 3.4, 5.5, 0.76],    // Lagos / West Africa
  [-1.3, 36.8, 4.5, 0.7],   // Nairobi / East Africa
  [-26.2, 28.0, 5, 0.76],   // Johannesburg
  [-33.9, 18.4, 4, 0.7],    // Cape Town
  [-18.9, 47.5, 4, 0.58],   // Madagascar
  [-33.8, 151.2, 5, 0.82],  // Sydney / Melbourne
  [-31.9, 115.9, 4, 0.66],  // Perth
  [-36.8, 174.8, 4.5, 0.82],// Auckland, New Zealand
  [-41.3, 174.8, 4, 0.76],  // Wellington / South Island, New Zealand
  [14.6, 121.0, 5.5, 0.84], // Manila / Philippines
  [25.0, 121.5, 4, 0.88],   // Taiwan
  [64.1, -21.9, 3.5, 0.62], // Reykjavik, Iceland
];

let cachedMaps: PlanetMaps | null = null;

function rasterizeNaturalEarth(): { land: Float32Array; shelf: Float32Array } {
  const land = new Float32Array(MAP_W * MAP_H);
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

  // 1. Crisp exact real-world land mask
  const landCanvas = document.createElement('canvas');
  landCanvas.width = MAP_W;
  landCanvas.height = MAP_H;
  const lCtx = landCanvas.getContext('2d');

  // 2. Soft coastal shelf halo (rendered with gentle canvas blur for authentic bathymetry!)
  const shelfCanvas = document.createElement('canvas');
  shelfCanvas.width = MAP_W;
  shelfCanvas.height = MAP_H;
  const sCtx = shelfCanvas.getContext('2d');

  if (lCtx && sCtx) {
    const pathGen = geoPath(projection, lCtx);
    lCtx.fillStyle = '#000000';
    lCtx.fillRect(0, 0, MAP_W, MAP_H);
    lCtx.fillStyle = '#ffffff';
    lCtx.beginPath();
    pathGen(geo);
    lCtx.fill();

    sCtx.fillStyle = '#000000';
    sCtx.fillRect(0, 0, MAP_W, MAP_H);
    sCtx.filter = 'blur(9px)';
    sCtx.drawImage(landCanvas, 0, 0);
    sCtx.filter = 'none';

    const lData = lCtx.getImageData(0, 0, MAP_W, MAP_H).data;
    const sData = sCtx.getImageData(0, 0, MAP_W, MAP_H).data;
    for (let i = 0; i < MAP_W * MAP_H; i++) {
      land[i] = lData[i * 4] / 255;
      shelf[i] = sData[i * 4] / 255;
    }
  }

  return { land, shelf };
}

export function getPlanetMaps(): PlanetMaps {
  if (cachedMaps) return cachedMaps;

  const { land: modernLand, shelf: coastalShelf } = rasterizeNaturalEarth();
  const ancientLand = new Float32Array(MAP_W * MAP_H);
  const relief = new Float32Array(MAP_W * MAP_H);
  const aridity = new Float32Array(MAP_W * MAP_H);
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

      // 1. Realistic C-shaped Pangaea supercontinent (straddling equator with Tethys Sea bay on east)
      const dPangaea = Math.hypot((latDeg + 4) / 60, (lonDeg - 5) / 68);
      const tethysBay = Math.exp(-Math.pow((latDeg - 6) / 17, 2) - Math.pow((lonDeg - 42) / 34, 2));
      const pangaeaBase = Math.max(0, 1 - dPangaea * 0.88) - tethysBay * 0.52;
      const nPangaea = fbm3(sx * 3.1 + 4.1, sy * 3.1 - 1.3, sz * 3.1 + 2.7, 4);
      const pVal = pangaeaBase * 0.65 + nPangaea * 0.45;
      ancientLand[idx] = Math.max(0, Math.min(1, (pVal - 0.48) * 9 + 0.5));

      // 2. Realistic topography / relief (mountains + natural land grain)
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

      // 3. Geographically accurate desert/aridity map
      let arid = 0;
      for (let i = 0; i < DESERT_ZONES.length; i++) {
        const [dLat, dLonC, rLat, rLon, strength] = DESERT_ZONES[i];
        let dLon = Math.abs(lonDeg - dLonC);
        if (dLon > 180) dLon = 360 - dLon;
        const d2 = Math.pow((latDeg - dLat) / rLat, 2) + Math.pow(dLon / rLon, 2);
        if (d2 < 2.8) arid = Math.max(arid, strength * Math.exp(-d2 * 1.25));
      }
      aridity[idx] = Math.max(0, Math.min(1, arid + (grain - 0.5) * 0.25));

      // 4. Crisp swirling global cloud systems with trade-wind distortion
      const curl = fbm3(sx * 2.2 + 9.0, sy * 2.8, sz * 2.2 - 4.0, 3) * 0.85;
      const cNoise = fbm3(sx * 4.2 + curl + 18.0, sy * 5.8 - curl, sz * 4.2 + 7.0, 4);
      const itczBand = 0.82 + 0.18 * Math.cos(latRad * 3.8);
      clouds[idx] = Math.max(0, Math.min(1, (cNoise * itczBand - 0.48) * 3.1));

      // 5. Crisp nighttime city lights snapped strictly onto real Natural Earth land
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

  // 6. Generate ~1,250 real land-locked human population spread dots across EVERY inhabited landmass & island chain
  const humanDots: HumanDot[] = [];
  const sampleDotLand = (latD: number, lonD: number, threshold = 0.55): boolean => {
    const ux = ((Math.floor(((lonD + 180) / 360) * MAP_W) % MAP_W) + MAP_W) % MAP_W;
    const vy = Math.max(0, Math.min(MAP_H - 1, Math.floor(((90 - latD) / 180) * MAP_H)));
    return modernLand[vy * MAP_W + ux] > threshold;
  };

  // Regional wave definitions: [latMin, latMax, lonMin, lonMax, earliestYa, latestYa, targetCount, weight, landThreshold]
  const regions: Array<[number, number, number, number, number, number, number, number, number]> = [
    [-35, 36, -18, 52, 300_000, 90_000, 155, 0.92, 0.58],   // All of Africa (Cradle of Humanity)
    [13, 39, 28, 62, 100_000, 52_000, 70, 1.0, 0.55],       // Levant, Arabia & Fertile Crescent
    [6, 38, 60, 123, 68_000, 30_000, 185, 1.05, 0.55],      // India, China & Mainland SE Asia
    [-11, 20, 94, 142, 58_000, 18_000, 75, 0.92, 0.35],     // Indonesia, Borneo, Philippines & Papua New Guinea
    [-44, -10, 112, 155, 56_000, 32_000, 72, 0.88, 0.45],   // Australia & Tasmania
    [35, 64, -11, 48, 48_000, 16_000, 155, 1.0, 0.48],      // Europe, UK, Ireland & Southern Scandinavia
    [30, 46, 125, 146, 38_000, 8_000, 46, 1.0, 0.35],       // Japan & Korean Peninsula
    [36, 68, 48, 168, 42_000, 15_000, 105, 0.82, 0.52],     // Central & Northern Eurasia / Siberia
    [14, 65, -162, -55, 21_000, 10_000, 165, 0.96, 0.52],   // North America, Alaska, Canada & Central America
    [-55, 13, -82, -34, 16_000, 8_000, 120, 0.92, 0.52],    // South America (down to Tierra del Fuego)
    [10, 24, -85, -59, 6_500, 1_800, 26, 0.88, 0.25],       // Caribbean Islands (Cuba, Hispaniola, Puerto Rico, Jamaica)
    [-26, -12, 43, 51, 2_200, 1_200, 22, 0.88, 0.35],       // Madagascar
    [-47, -34, 166, 179, 800, 620, 24, 0.95, 0.25],         // New Zealand (Aotearoa — North & South Island)
    [63, 67, -25, -13, 1_160, 1_050, 8, 0.85, 0.25],        // Iceland
    [60, 71, 4, 32, 11_000, 4_000, 22, 0.82, 0.45],         // Northern Scandinavia / Finland / Norway
    // Second wave: denser historic & modern population hubs
    [22, 42, 30, 125, 11_500, 1_200, 95, 1.2, 0.55],        // Eurasian agricultural & classical belt
    [35, 57, -9, 38, 8_000, 500, 75, 1.15, 0.48],           // European cities
    [18, 49, -125, -68, 6_000, 180, 70, 1.15, 0.52],        // North America growth
    [-35, 14, -16, 42, 8_000, 180, 65, 1.1, 0.55],          // African population centers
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

  // Guaranteed pinpoint human dots for iconic island nations & remote inhabited places
  // (ensuring NZ, Polynesia, Hawaii, Sri Lanka, Taiwan, Iceland, Greenland coast, etc. ALWAYS appear crisply!)
  const guaranteedIslands: Array<[number, number, number, number]> = [
    // New Zealand (North & South Islands — Auckland, Waikato, Wellington, Christchurch, Otago, Fiordland)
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
    // Pacific & Polynesia
    [21.3, -157.8, 1_050, 1.05],  // Oahu, Hawaii
    [19.6, -155.5, 1_000, 1.0],   // Big Island, Hawaii
    [-17.7, -149.4, 1_100, 0.95], // Tahiti
    [-13.8, -172.0, 2_800, 0.95], // Samoa
    [-18.0, 178.0, 3_000, 1.0],   // Fiji
    [-21.2, 165.5, 3_100, 0.92],  // New Caledonia
    [-9.4, 160.0, 30_000, 0.95],  // Solomon Islands
    [-6.0, 145.5, 48_000, 1.05],  // Papua New Guinea highlands
    // Tasmania, Sri Lanka, Taiwan, Japan, UK, Ireland, Iceland, Greenland coast, Azores
    [-42.8, 147.3, 40_000, 1.0],  // Tasmania
    [7.8, 80.7, 45_000, 1.05],    // Sri Lanka
    [23.8, 121.0, 30_000, 1.05],  // Taiwan
    [35.7, 139.7, 36_000, 1.15],  // Honshu / Tokyo
    [43.1, 141.3, 25_000, 0.95],  // Hokkaido
    [51.5, -0.1, 38_000, 1.15],   // Britain
    [53.3, -6.3, 12_000, 1.0],    // Ireland
    [64.1, -21.9, 1_150, 0.98],   // Iceland
    [64.2, -51.7, 4_500, 0.85],   // Nuuk / Southwest Greenland
    [18.2, -66.5, 5_500, 0.95],   // Puerto Rico
    [22.0, -79.5, 6_000, 1.0],    // Cuba
    [-19.0, 47.5, 2_000, 1.0],    // Madagascar central
    [-20.3, 57.5, 420, 0.85],     // Mauritius
    [-53.2, -70.9, 12_500, 0.88], // Southern Patagonia / Tierra del Fuego
  ];

  for (const [lat, lon, arrivalYearsAgo, densityWeight] of guaranteedIslands) {
    humanDots.push({ lat, lon, arrivalYearsAgo, densityWeight });
  }

  cachedMaps = { ancientLand, modernLand, coastalShelf, relief, aridity, clouds, cities, humanDots };
  return cachedMaps;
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

  // Apply interactive X-axis latitude tilt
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
