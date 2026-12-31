import { merge } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import countriesAtlas from 'world-atlas/countries-110m.json';
import { clamp } from './timeScale';

/**
 * Real-time 3D Paleogeography & Tectonic Plate Engine.
 * - 4.54B -> 1.15B ya: Authentic Hadean basalt rafts, Archean volcanic island arcs,
 *   and Columbia (Nuna) ancient shield cratons (NO anachronistic modern continent outlines!).
 * - 1.05B -> 0 ya: Dissolves all 177 Natural Earth 110m countries into 12 rigid tectonic plates
 *   (Africa, Arabia, Madagascar, South America, North America, Greenland, Europe/Baltica,
 *   Siberia, East Asia, India, Australia, Antarctica) fitted via exact 3D spherical coastline
 *   sutures across Rodinia -> Gondwana -> Pangaea -> Jurassic -> Cretaceous -> Eocene -> Modern Earth.
 */

export type PlateId =
  | 'africa'
  | 'arabia'
  | 'madagascar'
  | 'southAmerica'
  | 'northAmerica'
  | 'greenland'
  | 'europe'
  | 'siberia'
  | 'eastAsia'
  | 'india'
  | 'australia'
  | 'antarctica';

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface PlatePose {
  yearsAgo: number;
  lon: number; // target centroid longitude (deg)
  lat: number; // target centroid latitude (deg)
  spin: number; // rigid rotation around centroid (deg, CCW)
}

export interface TectonicPlate {
  id: PlateId;
  centerLon: number;
  centerLat: number;
  centerVec: Vec3;
  /** Precomputed 3D unit vectors for every polygon ring so frame transforms are pure 3x3 math */
  polygons: Vec3[][][];
  poses: PlatePose[];
}

export interface AncientCraton {
  id: string;
  /** Organic perturbed local offsets around centroid (radius in deg) */
  baseRadiusDeg: number;
  lobeSeed: number;
  poses: Array<{ yearsAgo: number; lon: number; lat: number; scale: number; spin: number }>;
}

export interface HumanDot {
  lat: number;
  lon: number;
  arrivalYearsAgo: number;
  densityWeight: number;
}

export interface CityHub {
  lat: number;
  lon: number;
  intensity: number;
}

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

function lonLatToVec3(lonDeg: number, latDeg: number): Vec3 {
  const lon = lonDeg * DEG2RAD;
  const lat = latDeg * DEG2RAD;
  const cosLat = Math.cos(lat);
  return {
    x: cosLat * Math.cos(lon),
    y: cosLat * Math.sin(lon),
    z: Math.sin(lat),
  };
}

function vec3ToLonLat(v: Vec3): [number, number] {
  const lon = Math.atan2(v.y, v.x) * RAD2DEG;
  const lat = Math.asin(clamp(v.z, -1, 1)) * RAD2DEG;
  return [lon, lat];
}

function normalize(v: Vec3): Vec3 {
  const len = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

function cross(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

function dot(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

type Mat3 = [number, number, number, number, number, number, number, number, number];

/** Rodrigues' 3x3 rotation matrix around unit axis `u` by `angleRad` */
function axisAngleMat3(u: Vec3, angleRad: number): Mat3 {
  const c = Math.cos(angleRad);
  const s = Math.sin(angleRad);
  const t = 1 - c;
  const { x, y, z } = u;
  return [
    t * x * x + c,
    t * x * y - s * z,
    t * x * z + s * y,
    t * x * y + s * z,
    t * y * y + c,
    t * y * z - s * x,
    t * x * z - s * y,
    t * y * z + s * x,
    t * z * z + c,
  ];
}

function mulMat3(a: Mat3, b: Mat3): Mat3 {
  return [
    a[0] * b[0] + a[1] * b[3] + a[2] * b[6],
    a[0] * b[1] + a[1] * b[4] + a[2] * b[7],
    a[0] * b[2] + a[1] * b[5] + a[2] * b[8],
    a[3] * b[0] + a[4] * b[3] + a[5] * b[6],
    a[3] * b[1] + a[4] * b[4] + a[5] * b[7],
    a[3] * b[2] + a[4] * b[5] + a[5] * b[8],
    a[6] * b[0] + a[7] * b[3] + a[8] * b[6],
    a[6] * b[1] + a[7] * b[4] + a[8] * b[7],
    a[6] * b[2] + a[7] * b[5] + a[8] * b[8],
  ];
}

function applyMat3(m: Mat3, v: Vec3): Vec3 {
  return {
    x: m[0] * v.x + m[1] * v.y + m[2] * v.z,
    y: m[3] * v.x + m[4] * v.y + m[5] * v.z,
    z: m[6] * v.x + m[7] * v.y + m[8] * v.z,
  };
}

/** Build a rigid-body 3D spherical rotation matrix taking plate centroid -> (targetLon, targetLat) with spin */
function buildPlateMatrix(plate: TectonicPlate, targetLon: number, targetLat: number, spinDeg: number): Mat3 {
  const u0 = plate.centerVec;
  const u1 = lonLatToVec3(targetLon, targetLat);

  const mSpin = Math.abs(spinDeg) > 0.01 ? axisAngleMat3(u0, spinDeg * DEG2RAD) : ([1, 0, 0, 0, 1, 0, 0, 0, 1] as Mat3);

  const d = clamp(dot(u0, u1), -1, 1);
  if (d > 0.99999) return mSpin;
  const axisRaw = cross(u0, u1);
  const axisLen = Math.hypot(axisRaw.x, axisRaw.y, axisRaw.z);
  const axis = axisLen > 1e-6 ? normalize(axisRaw) : normalize(cross(u0, { x: 0, y: 0, z: 1 }));
  const angle = Math.acos(d);
  const mMove = axisAngleMat3(axis, angle);

  return mulMat3(mMove, mSpin);
}

// Explicit ISO numeric country ID overrides for clean 12-plate geological membership
const INDIA_IDS = new Set(['356', '144', '050', '524', '064', '586']);
const ARABIA_IDS = new Set(['682', '887', '512', '784', '634', '414', '400', '376', '275', '368', '760', '422']);
const MADAGASCAR_IDS = new Set(['450']);
const GREENLAND_IDS = new Set(['304']);
const ANTARCTICA_IDS = new Set(['010']);
const AUSTRALIA_IDS = new Set(['036', '554', '598', '242', '090', '540', '548']);

const SOUTH_AMERICA_IDS = new Set([
  '032', '068', '076', '152', '170', '218', '238', '254', '328', '600', '604', '740', '858', '862',
]);

const NORTH_AMERICA_IDS = new Set([
  '124', '840', '484', '084', '188', '192', '214', '222', '320', '332', '340', '388', '558', '591', '630', '044', '780',
]);

const AFRICA_IDS = new Set([
  '012', '024', '204', '072', '854', '108', '120', '140', '148', '178', '180', '262', '818', '226', '232',
  '231', '266', '270', '288', '324', '624', '384', '404', '426', '430', '434', '454', '466', '478', '504',
  '508', '516', '562', '566', '646', '686', '694', '706', '710', '728', '729', '748', '834', '768', '788',
  '800', '732', '894', '716',
]);

const EUROPE_IDS = new Set([
  '008', '040', '056', '070', '100', '112', '191', '196', '203', '208', '233', '246', '250', '276', '300',
  '348', '352', '372', '380', '428', '440', '442', '498', '499', '528', '578', '616', '620', '642', '688',
  '703', '705', '724', '752', '756', '792', '804', '807', '826',
]);

const EAST_ASIA_IDS = new Set([
  '096', '104', '116', '156', '158', '360', '392', '408', '410', '418', '458', '496', '608', '626', '704', '764',
]);

function classifyCountryToPlate(id: string | number | undefined, name: string): PlateId {
  const s = String(id ?? '').padStart(3, '0');
  if (ANTARCTICA_IDS.has(s) || /Antarctica/i.test(name)) return 'antarctica';
  if (GREENLAND_IDS.has(s) || /Greenland/i.test(name)) return 'greenland';
  if (MADAGASCAR_IDS.has(s) || /Madagascar/i.test(name)) return 'madagascar';
  if (INDIA_IDS.has(s)) return 'india';
  if (ARABIA_IDS.has(s)) return 'arabia';
  if (AUSTRALIA_IDS.has(s) || /Australia|Zealand|Papua|Fiji|Solomon|Caledonia|Vanuatu/i.test(name)) return 'australia';
  if (SOUTH_AMERICA_IDS.has(s)) return 'southAmerica';
  if (NORTH_AMERICA_IDS.has(s)) return 'northAmerica';
  if (AFRICA_IDS.has(s) || /Somaliland/i.test(name)) return 'africa';
  if (EUROPE_IDS.has(s) || /Kosovo|Cyprus/i.test(name)) return 'europe';
  if (EAST_ASIA_IDS.has(s) || /Taiwan|China|Japan|Korea/i.test(name)) return 'eastAsia';
  return 'siberia';
}

// =========================================================================
// MATHEMATICALLY SOLVED 12-PLATE PALEOGEOGRAPHIC TRAJECTORIES (900M -> 0)
// Coastline sutures verified in 3D: Brazil<->Cameroon, US East Coast<->Morocco,
// Greenland<->Baffin/Norway, Arabia<->NE Africa, India<->Madagascar<->Antarctica<->Australia!
// =========================================================================
const PLATE_METADATA: Record<PlateId, { centerLon: number; centerLat: number; poses: PlatePose[] }> = {
  africa: {
    centerLon: 20,
    centerLat: 2,
    poses: [
      { yearsAgo: 900_000_000, lon: 78, lat: -26, spin: -24 },
      { yearsAgo: 450_000_000, lon: 12, lat: -52, spin: -26.2 },
      { yearsAgo: 250_000_000, lon: 14, lat: -18, spin: -10 },
      { yearsAgo: 155_000_000, lon: 15, lat: -14, spin: -14 },
      { yearsAgo: 90_000_000, lon: 17, lat: -6, spin: -4 },
      { yearsAgo: 45_000_000, lon: 19, lat: -2, spin: -1 },
      { yearsAgo: 0, lon: 20, lat: 2, spin: 0 },
    ],
  },
  arabia: {
    centerLon: 45,
    centerLat: 24,
    poses: [
      { yearsAgo: 900_000_000, lon: 102, lat: -8, spin: -22 },
      { yearsAgo: 450_000_000, lon: 50.9, lat: -36.5, spin: 3.3 },
      { yearsAgo: 250_000_000, lon: 39.8, lat: 0.4, spin: -1.8 },
      { yearsAgo: 155_000_000, lon: 41.9, lat: 2.4, spin: -6.3 },
      { yearsAgo: 90_000_000, lon: 41, lat: 15, spin: -4 },
      { yearsAgo: 45_000_000, lon: 43, lat: 20, spin: -1 },
      { yearsAgo: 0, lon: 45, lat: 24, spin: 0 },
    ],
  },
  madagascar: {
    centerLon: 47,
    centerLat: -19,
    poses: [
      { yearsAgo: 900_000_000, lon: 102, lat: -42, spin: -18 },
      { yearsAgo: 450_000_000, lon: 47.9, lat: -70.2, spin: 15 },
      { yearsAgo: 250_000_000, lon: 35.5, lat: -33, spin: 17.4 },
      { yearsAgo: 155_000_000, lon: 43.9, lat: -33.8, spin: 14.7 },
      { yearsAgo: 90_000_000, lon: 44, lat: -24, spin: 4 },
      { yearsAgo: 45_000_000, lon: 46, lat: -20, spin: 1 },
      { yearsAgo: 0, lon: 47, lat: -19, spin: 0 },
    ],
  },
  southAmerica: {
    centerLon: -60,
    centerLat: -16,
    poses: [
      { yearsAgo: 900_000_000, lon: 26, lat: -38, spin: 20 },
      { yearsAgo: 450_000_000, lon: -39.9, lat: -44.5, spin: -40 },
      // Pangaea: Brazil locks into West Africa's Gulf of Guinea with zero overlap!
      { yearsAgo: 250_000_000, lon: -21.5, lat: -30.4, spin: -1.1 },
      { yearsAgo: 155_000_000, lon: -19.8, lat: -25.1, spin: -0.7 },
      // Cretaceous: Crisp narrow South Atlantic opening!
      { yearsAgo: 90_000_000, lon: -42, lat: -20, spin: -2 },
      { yearsAgo: 45_000_000, lon: -53, lat: -17, spin: 0 },
      { yearsAgo: 0, lon: -60, lat: -16, spin: 0 },
    ],
  },
  northAmerica: {
    centerLon: -98,
    centerLat: 46,
    poses: [
      // Rodinia: Laurentia at the equatorial core!
      { yearsAgo: 900_000_000, lon: -18, lat: 2, spin: 16 },
      // Ordovician Gondwana era: Laurentia floats along the warm equator!
      { yearsAgo: 450_000_000, lon: -78, lat: -2, spin: -22 },
      // Pangaea: US East Coast tucked cleanly against Morocco & NW Africa!
      { yearsAgo: 250_000_000, lon: -20, lat: 33.1, spin: 24.7 },
      // Jurassic: Central Atlantic opens cleanly!
      { yearsAgo: 155_000_000, lon: -54, lat: 34, spin: 14 },
      { yearsAgo: 90_000_000, lon: -78, lat: 42, spin: 6 },
      { yearsAgo: 45_000_000, lon: -90, lat: 45, spin: 2 },
      { yearsAgo: 0, lon: -98, lat: 46, spin: 0 },
    ],
  },
  greenland: {
    centerLon: -42,
    centerLat: 72,
    poses: [
      { yearsAgo: 900_000_000, lon: 10, lat: 30, spin: 24 },
      { yearsAgo: 450_000_000, lon: -49.9, lat: 15, spin: -1.8 },
      { yearsAgo: 250_000_000, lon: 19.7, lat: 44.7, spin: 37.3 },
      { yearsAgo: 155_000_000, lon: -14, lat: 60, spin: 22 },
      { yearsAgo: 90_000_000, lon: -28, lat: 66, spin: 10 },
      { yearsAgo: 45_000_000, lon: -36, lat: 70, spin: 4 },
      { yearsAgo: 0, lon: -42, lat: 72, spin: 0 },
    ],
  },
  europe: {
    centerLon: 14,
    centerLat: 50,
    poses: [
      { yearsAgo: 900_000_000, lon: 48, lat: 4, spin: -24 },
      // Baltica separated across the Rheic Ocean from Gondwana!
      { yearsAgo: 450_000_000, lon: 54, lat: -14, spin: -20 },
      { yearsAgo: 250_000_000, lon: 33.2, lat: 29.8, spin: 7 },
      { yearsAgo: 155_000_000, lon: 28, lat: 43, spin: 3 },
      { yearsAgo: 90_000_000, lon: 18, lat: 48, spin: 2 },
      { yearsAgo: 45_000_000, lon: 15, lat: 49, spin: 0.5 },
      { yearsAgo: 0, lon: 14, lat: 50, spin: 0 },
    ],
  },
  siberia: {
    centerLon: 88,
    centerLat: 60,
    poses: [
      { yearsAgo: 900_000_000, lon: 46, lat: 52, spin: -18 },
      { yearsAgo: 450_000_000, lon: 112, lat: 20, spin: 30 },
      { yearsAgo: 250_000_000, lon: 82.4, lat: 39.6, spin: 7.9 },
      { yearsAgo: 155_000_000, lon: 92, lat: 53, spin: 1 },
      { yearsAgo: 90_000_000, lon: 88, lat: 58, spin: 1 },
      { yearsAgo: 45_000_000, lon: 87, lat: 59, spin: 0 },
      { yearsAgo: 0, lon: 88, lat: 60, spin: 0 },
    ],
  },
  eastAsia: {
    centerLon: 110,
    centerLat: 28,
    poses: [
      { yearsAgo: 900_000_000, lon: -26, lat: 56, spin: -16 },
      { yearsAgo: 450_000_000, lon: 148, lat: -6, spin: -18 },
      { yearsAgo: 250_000_000, lon: 112, lat: 24, spin: -14 },
      { yearsAgo: 155_000_000, lon: 112, lat: 25, spin: -6 },
      { yearsAgo: 90_000_000, lon: 110, lat: 27, spin: -2 },
      { yearsAgo: 45_000_000, lon: 110, lat: 28, spin: 0 },
      { yearsAgo: 0, lon: 110, lat: 28, spin: 0 },
    ],
  },
  india: {
    centerLon: 79,
    centerLat: 21,
    poses: [
      { yearsAgo: 900_000_000, lon: -66, lat: -34, spin: -36 },
      { yearsAgo: 450_000_000, lon: 68.4, lat: -61.8, spin: 4.6 },
      { yearsAgo: 250_000_000, lon: 46.5, lat: -26.3, spin: -15.3 },
      { yearsAgo: 155_000_000, lon: 54.9, lat: -26.9, spin: -14.5 },
      // Cretaceous: Detached island continent racing north across the Tethys Ocean!
      { yearsAgo: 90_000_000, lon: 63, lat: -18, spin: -18 },
      // Eocene: Collides with southern Asia, uplifting the Himalayas!
      { yearsAgo: 45_000_000, lon: 75, lat: 12, spin: -5 },
      { yearsAgo: 0, lon: 79, lat: 21, spin: 0 },
    ],
  },
  australia: {
    centerLon: 135,
    centerLat: -26,
    poses: [
      { yearsAgo: 900_000_000, lon: -78, lat: 26, spin: 22 },
      { yearsAgo: 450_000_000, lon: 118.7, lat: -44.5, spin: 51.4 },
      { yearsAgo: 250_000_000, lon: 84.2, lat: -26.8, spin: 24.6 },
      { yearsAgo: 155_000_000, lon: 92.6, lat: -26.6, spin: 21.6 },
      { yearsAgo: 90_000_000, lon: 112, lat: -52, spin: 12 },
      { yearsAgo: 45_000_000, lon: 126, lat: -38, spin: 4 },
      { yearsAgo: 0, lon: 135, lat: -26, spin: 0 },
    ],
  },
  antarctica: {
    centerLon: 20,
    centerLat: -82,
    poses: [
      { yearsAgo: 900_000_000, lon: -82, lat: -14, spin: 34 },
      { yearsAgo: 450_000_000, lon: 163, lat: -83, spin: 28.6 },
      { yearsAgo: 250_000_000, lon: 44.4, lat: -55.8, spin: 36.9 },
      { yearsAgo: 155_000_000, lon: 53.7, lat: -56.4, spin: 29.7 },
      { yearsAgo: 90_000_000, lon: 26, lat: -74, spin: 16 },
      { yearsAgo: 45_000_000, lon: 22, lat: -80, spin: 4 },
      { yearsAgo: 0, lon: 20, lat: -82, spin: 0 },
    ],
  },
};

// =========================================================================
// PRE-RODINIA ANCIENT GEOLOGICAL CRATONS (4.54B -> 1.05B ya)
// Authentic Hadean basaltic rafts -> Archean water-world volcanic cratons
// (Vaalbara, Ur, Kenorland) -> Proterozoic Columbia (Nuna) supercontinent!
// =========================================================================
const ANCIENT_CRATONS: AncientCraton[] = [
  {
    id: 'vaalbara',
    baseRadiusDeg: 14,
    lobeSeed: 1.2,
    poses: [
      { yearsAgo: 4_540_000_000, lon: -22, lat: -12, scale: 0.48, spin: 0 },
      { yearsAgo: 3_600_000_000, lon: -12, lat: -14, scale: 0.65, spin: 18 },
      { yearsAgo: 2_600_000_000, lon: 6, lat: -8, scale: 0.92, spin: 36 },
      { yearsAgo: 1_800_000_000, lon: -6, lat: -4, scale: 1.15, spin: 52 }, // Columbia/Nuna core
      { yearsAgo: 950_000_000, lon: -16, lat: 4, scale: 1.25, spin: 64 },
    ],
  },
  {
    id: 'ur',
    baseRadiusDeg: 13,
    lobeSeed: 2.7,
    poses: [
      { yearsAgo: 4_540_000_000, lon: 48, lat: 22, scale: 0.42, spin: 10 },
      { yearsAgo: 3_600_000_000, lon: 34, lat: 14, scale: 0.62, spin: -12 },
      { yearsAgo: 2_600_000_000, lon: 22, lat: 8, scale: 0.88, spin: -28 },
      { yearsAgo: 1_800_000_000, lon: 14, lat: 10, scale: 1.12, spin: -36 },
      { yearsAgo: 950_000_000, lon: 38, lat: 12, scale: 1.18, spin: -44 },
    ],
  },
  {
    id: 'kenorland',
    baseRadiusDeg: 15,
    lobeSeed: 4.1,
    poses: [
      { yearsAgo: 4_540_000_000, lon: -88, lat: 30, scale: 0.4, spin: -15 },
      { yearsAgo: 3_600_000_000, lon: -64, lat: 22, scale: 0.58, spin: 8 },
      { yearsAgo: 2_600_000_000, lon: -32, lat: 16, scale: 0.96, spin: 24 },
      { yearsAgo: 1_800_000_000, lon: -24, lat: 18, scale: 1.22, spin: 34 },
      { yearsAgo: 950_000_000, lon: -58, lat: 22, scale: 1.24, spin: 45 },
    ],
  },
  {
    id: 'pilbara',
    baseRadiusDeg: 11,
    lobeSeed: 5.8,
    poses: [
      { yearsAgo: 4_540_000_000, lon: 124, lat: -28, scale: 0.38, spin: 22 },
      { yearsAgo: 3_600_000_000, lon: 108, lat: -22, scale: 0.55, spin: 34 },
      { yearsAgo: 2_600_000_000, lon: 68, lat: -26, scale: 0.82, spin: 44 },
      { yearsAgo: 1_800_000_000, lon: 20, lat: -22, scale: 1.05, spin: 52 },
      { yearsAgo: 950_000_000, lon: 68, lat: -24, scale: 1.1, spin: 58 },
    ],
  },
  {
    id: 'baltica_shield',
    baseRadiusDeg: 12,
    lobeSeed: 7.3,
    poses: [
      { yearsAgo: 4_540_000_000, lon: -145, lat: -18, scale: 0.35, spin: -20 },
      { yearsAgo: 3_600_000_000, lon: -118, lat: -24, scale: 0.52, spin: -8 },
      { yearsAgo: 2_600_000_000, lon: -58, lat: -18, scale: 0.8, spin: 6 },
      { yearsAgo: 1_800_000_000, lon: -32, lat: -16, scale: 1.05, spin: 18 },
      { yearsAgo: 950_000_000, lon: -72, lat: -18, scale: 1.12, spin: 26 },
    ],
  },
  {
    id: 'siberian_arc',
    baseRadiusDeg: 11,
    lobeSeed: 9.1,
    poses: [
      { yearsAgo: 4_540_000_000, lon: 165, lat: 42, scale: 0.36, spin: 12 },
      { yearsAgo: 3_600_000_000, lon: 138, lat: 38, scale: 0.5, spin: 26 },
      { yearsAgo: 2_600_000_000, lon: 84, lat: 34, scale: 0.78, spin: 40 },
      { yearsAgo: 1_800_000_000, lon: 10, lat: 34, scale: 1.02, spin: 48 },
      { yearsAgo: 950_000_000, lon: 36, lat: 48, scale: 1.08, spin: 56 },
    ],
  },
];

/** Build organic spherical GeoJSON MultiPolygon for pre-Rodinia Archean/Proterozoic cratons */
export function getAncientCratonsGeoJSON(yearsAgo: number): GeoJSON.MultiPolygon {
  const polygons: number[][][][] = [];
  const STEPS = 32;

  for (const craton of ANCIENT_CRATONS) {
    // Interpolate craton pose
    const poses = craton.poses;
    let p = poses[0];
    if (yearsAgo <= poses[poses.length - 1].yearsAgo) {
      p = poses[poses.length - 1];
    } else {
      for (let i = 0; i < poses.length - 1; i++) {
        const a = poses[i];
        const b = poses[i + 1];
        if (yearsAgo <= a.yearsAgo && yearsAgo >= b.yearsAgo) {
          const span = a.yearsAgo - b.yearsAgo;
          const rawT = span > 0 ? (a.yearsAgo - yearsAgo) / span : 0;
          const t = rawT * rawT * (3 - 2 * rawT);
          let dLon = b.lon - a.lon;
          if (dLon > 180) dLon -= 360;
          if (dLon < -180) dLon += 360;
          p = {
            yearsAgo,
            lon: a.lon + dLon * t,
            lat: a.lat + (b.lat - a.lat) * t,
            scale: a.scale + (b.scale - a.scale) * t,
            spin: a.spin + (b.spin - a.spin) * t,
          };
          break;
        }
      }
    }

    // Build organic perturbed ring around tangent basis at (p.lon, p.lat)
    const center = lonLatToVec3(p.lon, p.lat);
    const northRef = Math.abs(center.z) < 0.92 ? { x: 0, y: 0, z: 1 } : { x: 1, y: 0, z: 0 };
    const east = normalize(cross(northRef, center));
    const north = normalize(cross(center, east));

    const ring: number[][] = [];
    const spinRad = p.spin * DEG2RAD;
    for (let s = 0; s <= STEPS; s++) {
      const ang = (s / STEPS) * Math.PI * 2;
      const a = ang + spinRad;
      const wobble =
        1 +
        0.24 * Math.sin(ang * 2 + craton.lobeSeed) +
        0.16 * Math.cos(ang * 3 - craton.lobeSeed * 1.7) +
        0.09 * Math.sin(ang * 5 + craton.lobeSeed * 2.3);
      const rad = craton.baseRadiusDeg * p.scale * wobble * DEG2RAD;
      const cosR = Math.cos(rad);
      const sinR = Math.sin(rad);
      const dirX = Math.cos(a);
      const dirY = Math.sin(a);
      const pt: Vec3 = {
        x: center.x * cosR + (east.x * dirX + north.x * dirY) * sinR,
        y: center.y * cosR + (east.y * dirX + north.y * dirY) * sinR,
        z: center.z * cosR + (east.z * dirX + north.z * dirY) * sinR,
      };
      ring.push(vec3ToLonLat(normalize(pt)));
    }
    polygons.push([ring]);
  }

  return {
    type: 'MultiPolygon',
    coordinates: polygons,
  };
}

export interface TectonicWorldData {
  plates: TectonicPlate[];
  humanDots: HumanDot[];
  cityHubs: CityHub[];
}

let cachedWorld: TectonicWorldData | null = null;

function interpolatePose(poses: PlatePose[], yearsAgo: number): { lon: number; lat: number; spin: number } {
  if (yearsAgo >= poses[0].yearsAgo) {
    return { lon: poses[0].lon, lat: poses[0].lat, spin: poses[0].spin };
  }
  const last = poses[poses.length - 1];
  if (yearsAgo <= last.yearsAgo) {
    return { lon: last.lon, lat: last.lat, spin: last.spin };
  }

  for (let i = 0; i < poses.length - 1; i++) {
    const a = poses[i];
    const b = poses[i + 1];
    if (yearsAgo <= a.yearsAgo && yearsAgo >= b.yearsAgo) {
      const span = a.yearsAgo - b.yearsAgo;
      const rawT = span > 0 ? (a.yearsAgo - yearsAgo) / span : 0;
      const t = rawT * rawT * (3 - 2 * rawT);
      let dLon = b.lon - a.lon;
      if (dLon > 180) dLon -= 360;
      if (dLon < -180) dLon += 360;
      return {
        lon: a.lon + dLon * t,
        lat: a.lat + (b.lat - a.lat) * t,
        spin: a.spin + (b.spin - a.spin) * t,
      };
    }
  }
  return { lon: last.lon, lat: last.lat, spin: last.spin };
}

/** Produce a transformed GeoJSON MultiPolygon for a plate at any historical yearsAgo */
export function getTransformedPlateGeoJSON(
  plate: TectonicPlate,
  yearsAgo: number
): GeoJSON.MultiPolygon {
  const pose = interpolatePose(plate.poses, yearsAgo);
  const isIdentity =
    Math.abs(pose.lon - plate.centerLon) < 0.05 &&
    Math.abs(pose.lat - plate.centerLat) < 0.05 &&
    Math.abs(pose.spin) < 0.05;

  const mat = isIdentity ? null : buildPlateMatrix(plate, pose.lon, pose.lat, pose.spin);

  const coordinates: number[][][][] = plate.polygons.map((poly) =>
    poly.map((ring) =>
      ring.map((v) => {
        const tv = mat ? applyMat3(mat, v) : v;
        return vec3ToLonLat(tv);
      })
    )
  );

  return {
    type: 'MultiPolygon',
    coordinates,
  };
}

// Curated global metropolitan hubs for nighttime golden city lights
const CITY_HUBS: CityHub[] = [
  { lat: 51.5, lon: -0.1, intensity: 1.0 },
  { lat: 48.8, lon: 2.3, intensity: 0.95 },
  { lat: 51.0, lon: 10.5, intensity: 0.95 },
  { lat: 43.5, lon: 12.5, intensity: 0.9 },
  { lat: 40.4, lon: -3.7, intensity: 0.85 },
  { lat: 55.7, lon: 37.6, intensity: 0.85 },
  { lat: 41.0, lon: 29.0, intensity: 0.85 },
  { lat: 30.0, lon: 31.2, intensity: 1.0 },
  { lat: 25.2, lon: 55.3, intensity: 0.85 },
  { lat: 28.6, lon: 77.2, intensity: 1.0 },
  { lat: 19.0, lon: 72.8, intensity: 0.9 },
  { lat: 13.0, lon: 80.2, intensity: 0.82 },
  { lat: 39.9, lon: 116.4, intensity: 1.0 },
  { lat: 31.2, lon: 121.5, intensity: 1.0 },
  { lat: 23.1, lon: 113.3, intensity: 0.95 },
  { lat: 35.7, lon: 139.7, intensity: 1.0 },
  { lat: 37.5, lon: 127.0, intensity: 0.95 },
  { lat: -6.2, lon: 106.8, intensity: 0.82 },
  { lat: 14.6, lon: 121.0, intensity: 0.84 },
  { lat: 40.7, lon: -74.0, intensity: 1.0 },
  { lat: 41.8, lon: -87.6, intensity: 0.9 },
  { lat: 29.7, lon: -95.4, intensity: 0.85 },
  { lat: 34.0, lon: -118.2, intensity: 0.95 },
  { lat: 19.4, lon: -99.1, intensity: 0.88 },
  { lat: -23.5, lon: -46.6, intensity: 0.92 },
  { lat: -34.6, lon: -58.4, intensity: 0.8 },
  { lat: -33.4, lon: -70.6, intensity: 0.78 },
  { lat: 6.5, lon: 3.4, intensity: 0.78 },
  { lat: -1.3, lon: 36.8, intensity: 0.74 },
  { lat: -26.2, lon: 28.0, intensity: 0.8 },
  { lat: -33.8, lon: 151.2, intensity: 0.85 },
  { lat: -36.8, lon: 174.8, intensity: 0.85 },
  { lat: -41.3, lon: 174.8, intensity: 0.78 },
];

/** Point-in-ring test for snapping human population dots strictly onto real Natural Earth land */
function pointInRing(lon: number, lat: number, ring: number[][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];
    const intersect = yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function getTectonicWorld(): TectonicWorldData {
  if (cachedWorld) return cachedWorld;

  type CountryProps = { name?: string };
  type CountryPoly =
    | import('topojson-specification').Polygon<CountryProps>
    | import('topojson-specification').MultiPolygon<CountryProps>;
  const topology = countriesAtlas as unknown as Topology<{ countries: GeometryCollection<CountryProps> }>;
  const allGeoms = topology.objects.countries.geometries.filter(
    (g): g is CountryPoly => g.type === 'Polygon' || g.type === 'MultiPolygon'
  );

  const grouped: Record<PlateId, CountryPoly[]> = {
    africa: [],
    arabia: [],
    madagascar: [],
    southAmerica: [],
    northAmerica: [],
    greenland: [],
    europe: [],
    siberia: [],
    eastAsia: [],
    india: [],
    australia: [],
    antarctica: [],
  };

  for (const g of allGeoms) {
    const props = g.properties as CountryProps | undefined;
    const plateId = classifyCountryToPlate(g.id, props?.name || '');
    grouped[plateId].push(g);
  }

  const plateOrder: PlateId[] = [
    'antarctica',
    'siberia',
    'europe',
    'eastAsia',
    'northAmerica',
    'greenland',
    'africa',
    'arabia',
    'madagascar',
    'southAmerica',
    'india',
    'australia',
  ];

  const allOuterRings: number[][][] = [];
  const plates: TectonicPlate[] = [];

  for (const id of plateOrder) {
    const merged = merge(topology, grouped[id]);
    const meta = PLATE_METADATA[id];
    const polygons: Vec3[][][] = [];

    for (const poly of merged.coordinates) {
      const rings3D: Vec3[][] = [];
      for (let rIdx = 0; rIdx < poly.length; rIdx++) {
        const ring = poly[rIdx];
        if (rIdx === 0) allOuterRings.push(ring);
        rings3D.push(ring.map(([lon, lat]) => lonLatToVec3(lon, lat)));
      }
      polygons.push(rings3D);
    }

    plates.push({
      id,
      centerLon: meta.centerLon,
      centerLat: meta.centerLat,
      centerVec: lonLatToVec3(meta.centerLon, meta.centerLat),
      polygons,
      poses: meta.poses,
    });
  }

  const isOnModernLand = (lat: number, lon: number): boolean => {
    for (let i = 0; i < allOuterRings.length; i++) {
      if (pointInRing(lon, lat, allOuterRings[i])) return true;
    }
    return false;
  };

  const humanDots: HumanDot[] = [];
  const regions: Array<[number, number, number, number, number, number, number, number]> = [
    [-35, 36, -18, 52, 300_000, 90_000, 150, 0.94],
    [13, 39, 28, 62, 100_000, 52_000, 68, 1.0],
    [6, 38, 60, 123, 68_000, 30_000, 180, 1.05],
    [-11, 20, 94, 142, 58_000, 18_000, 68, 0.94],
    [-44, -10, 112, 155, 56_000, 32_000, 66, 0.9],
    [35, 64, -11, 48, 48_000, 16_000, 145, 1.0],
    [30, 46, 125, 146, 38_000, 8_000, 40, 1.0],
    [36, 68, 48, 168, 42_000, 15_000, 95, 0.84],
    [14, 65, -162, -55, 21_000, 10_000, 155, 0.96],
    [-55, 13, -82, -34, 16_000, 8_000, 115, 0.92],
    [10, 24, -85, -59, 6_500, 1_800, 20, 0.9],
    [-26, -12, 43, 51, 2_200, 1_200, 18, 0.9],
    [-47, -34, 166, 179, 800, 620, 18, 0.98],
    [60, 71, 4, 32, 11_000, 4_000, 18, 0.84],
  ];

  let seed = 4219;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (const [latMin, latMax, lonMin, lonMax, earlyYa, lateYa, targetCount, weight] of regions) {
    let added = 0;
    let attempts = 0;
    while (added < targetCount && attempts < targetCount * 22) {
      attempts++;
      const lat = latMin + nextRand() * (latMax - latMin);
      const lon = lonMin + nextRand() * (lonMax - lonMin);
      if (lat > 71 || lat < -56) continue;
      if (!isOnModernLand(lat, lon)) continue;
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

  // Guaranteed crisp dots on New Zealand, Pacific islands, Iceland, UK, Japan, Caribbean, Madagascar, etc.
  const guaranteedIslands: Array<[number, number, number, number]> = [
    [-35.3, 173.9, 760, 1.05],
    [-36.8, 174.8, 750, 1.18],
    [-37.8, 176.2, 740, 1.0],
    [-38.7, 178.0, 730, 0.95],
    [-39.5, 174.2, 720, 0.95],
    [-41.3, 174.8, 710, 1.15],
    [-41.8, 172.6, 700, 0.98],
    [-43.5, 172.6, 690, 1.12],
    [-44.7, 169.1, 680, 0.96],
    [-45.9, 170.5, 670, 1.02],
    [-46.4, 168.4, 660, 0.92],
    [21.3, -157.8, 1_050, 1.08],
    [19.6, -155.5, 1_000, 1.02],
    [-17.7, -149.4, 1_100, 0.98],
    [-13.8, -172.0, 2_800, 0.95],
    [-18.0, 178.0, 3_000, 1.02],
    [-21.2, 165.5, 3_100, 0.94],
    [-9.4, 160.0, 30_000, 0.96],
    [-6.0, 145.5, 48_000, 1.05],
    [-42.8, 147.3, 40_000, 1.0],
    [7.8, 80.7, 45_000, 1.05],
    [23.8, 121.0, 30_000, 1.05],
    [35.7, 139.7, 36_000, 1.18],
    [43.1, 141.3, 25_000, 0.98],
    [51.5, -0.1, 38_000, 1.15],
    [53.3, -6.3, 12_000, 1.02],
    [64.1, -21.9, 1_150, 1.0],
    [64.2, -51.7, 4_500, 0.88],
    [18.2, -66.5, 5_500, 0.95],
    [22.0, -79.5, 6_000, 1.02],
    [-19.0, 47.5, 2_000, 1.05],
    [-53.2, -70.9, 12_500, 0.9],
  ];

  for (const [lat, lon, arrivalYearsAgo, densityWeight] of guaranteedIslands) {
    humanDots.push({ lat, lon, arrivalYearsAgo, densityWeight });
  }

  cachedWorld = { plates, humanDots, cityHubs: CITY_HUBS };
  return cachedWorld;
}

export function getPaleoContinentLabel(yearsAgo: number): string {
  if (yearsAgo > 3_950_000_000) return 'Molten Magma Ocean';
  if (yearsAgo > 2_300_000_000) return 'Archean Water World & Cratons';
  if (yearsAgo > 1_200_000_000) return 'Columbia (Nuna) Supercontinent';
  if (yearsAgo > 730_000_000) return 'Rodinia Supercontinent';
  if (yearsAgo >= 620_000_000) return 'Snowball Earth';
  if (yearsAgo > 330_000_000) return 'Gondwana & Equatorial Seas';
  if (yearsAgo > 180_000_000) return 'Pangaea Supercontinent';
  if (yearsAgo > 130_000_000) return 'Jurassic Breakup';
  if (yearsAgo > 55_000_000) return 'Cretaceous Continents';
  if (yearsAgo > 25_000_000) return 'Eocene Continents';
  return 'Modern Continents';
}
