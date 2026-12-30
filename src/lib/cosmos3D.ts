import { clamp } from './timeScale';

/**
 * Real-time 3D Particle Cosmology Engine (ZERO still images, ZERO slideshow cuts).
 * 2,600 persistent luminous 3D particles physically transform in one unbroken camera shot:
 *   0.00 - 0.14 : Big Bang singularity -> incandescent expanding plasma sphere
 *   0.14 - 0.28 : Gravity pulls particles onto an organic 3D Cosmic Web of filaments & nodes
 *   0.28 - 0.44 : First blue Population III giant stars ignite right inside those web nodes
 *   0.44 - 0.65 : Particles swirl into 20 distinct 3D tilted rotating galaxies across deep space
 *   0.65 - 0.80 : Camera dives into a swirling 3D golden protoplanetary Solar System disk + Sun
 *   0.80 - 1.00 : Camera pulls back to our 3D barred-spiral Milky Way & receding deep cosmos
 */

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface CosmicParticle {
  // Smooth 3D target positions for each unbroken phase
  bigBangDir: Vec3;
  bigBangSpeed: number;
  webPos: Vec3;
  galaxyIdx: number;
  galaxyLocalR: number;
  galaxyLocalTheta: number;
  galaxyLocalY: number;
  solarR: number;
  solarTheta: number;
  solarY: number;
  solarSpeed: number;
  mwR: number;
  mwTheta: number;
  mwY: number;
  mwInBulge: boolean;
  size: number;
  colorSeed: number;
  twinkleOffset: number;
}

interface WebNode {
  pos: Vec3;
  neighbors: number[];
  dawnIntensity: number;
  sparkScale: number;
}

interface Galaxy3D {
  center: Vec3;
  tiltX: number;
  tiltZ: number;
  spinSpeed: number;
  radius: number;
  arms: number;
  warmTint: boolean;
}

export interface Cosmos3DSim {
  particles: CosmicParticle[];
  webNodes: WebNode[];
  galaxies: Galaxy3D[];
}

function prng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function gaussian(rand: () => number): number {
  const u = Math.max(1e-6, rand());
  const v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp(t, 0, 1);
}

function createCosmos3DSim(): Cosmos3DSim {
  const rand = prng(2026138);

  // 1. 22 organic 3D Cosmic Web gravitational nodes connected into filaments
  const webNodes: WebNode[] = [];
  for (let i = 0; i < 22; i++) {
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(2 * rand() - 1);
    const r = 0.25 + Math.pow(rand(), 0.72) * 1.15;
    webNodes.push({
      pos: {
        x: r * Math.sin(phi) * Math.cos(theta) * 1.25,
        y: r * Math.cos(phi) * 0.92,
        z: r * Math.sin(phi) * Math.sin(theta) * 1.1,
      },
      neighbors: [],
      dawnIntensity: 0.55 + rand() * 0.45,
      sparkScale: 0.7 + rand() * 0.9,
    });
  }

  // Connect each node to its 3 closest neighbors to form a real 3D filamentary Cosmic Web
  for (let i = 0; i < webNodes.length; i++) {
    const dists = webNodes
      .map((other, j) => ({
        j,
        d:
          i === j
            ? 999
            : Math.hypot(
                webNodes[i].pos.x - other.pos.x,
                webNodes[i].pos.y - other.pos.y,
                webNodes[i].pos.z - other.pos.z
              ),
      }))
      .sort((a, b) => a.d - b.d);
    webNodes[i].neighbors = dists.slice(0, 3).map((d) => d.j);
  }

  // 2. 20 distinct 3D galaxies anchored at the web nodes (so galaxies physically grow where the web collapsed!)
  const galaxies: Galaxy3D[] = webNodes.slice(0, 20).map((node, i) => ({
    center: {
      x: node.pos.x * 1.15,
      y: node.pos.y * 1.12,
      z: node.pos.z * 1.15,
    },
    tiltX: (rand() - 0.5) * 1.9,
    tiltZ: (rand() - 0.5) * 1.8,
    spinSpeed: (0.28 + rand() * 0.45) * (i % 2 === 0 ? 1 : -1),
    radius: i === 0 ? 0.42 : 0.14 + Math.pow(rand(), 1.2) * 0.24,
    arms: i % 3 === 0 ? 3 : 2,
    warmTint: i % 3 === 1,
  }));

  // 3. 2,600 persistent 3D luminous particles that carry matter continuously from Big Bang -> Milky Way
  const particles: CosmicParticle[] = [];
  const COUNT = 2600;

  for (let i = 0; i < COUNT; i++) {
    // Big Bang isotropic 3D expansion vector
    const bTheta = rand() * Math.PI * 2;
    const bPhi = Math.acos(2 * rand() - 1);
    const bigBangDir: Vec3 = {
      x: Math.sin(bPhi) * Math.cos(bTheta),
      y: Math.cos(bPhi),
      z: Math.sin(bPhi) * Math.sin(bTheta),
    };
    const bigBangSpeed = 0.25 + Math.pow(rand(), 0.55) * 1.35;

    // Cosmic Web organic curved filament position (curved gas tendrils, zero straight geometric lines!)
    const nodeIdx = i % webNodes.length;
    const nodeA = webNodes[nodeIdx];
    const onBridge = rand() < 0.7 && nodeA.neighbors.length > 0;
    let webPos: Vec3;
    if (onBridge) {
      const nodeB = webNodes[nodeA.neighbors[i % nodeA.neighbors.length]];
      const t = rand();
      const arch = Math.sin(t * Math.PI);
      // Deterministic gentle curve per filament pair so strands bow organically like fluid gas
      const pairSeed = (nodeIdx * 31 + (i % nodeA.neighbors.length) * 17) % 13;
      const bowX = Math.sin(pairSeed * 1.7) * 0.16 * arch;
      const bowY = Math.cos(pairSeed * 2.3) * 0.14 * arch;
      const bowZ = Math.sin(pairSeed * 0.9) * 0.16 * arch;
      const spread = 0.055 + arch * 0.075;
      webPos = {
        x: lerp(nodeA.pos.x, nodeB.pos.x, t) + bowX + gaussian(rand) * spread,
        y: lerp(nodeA.pos.y, nodeB.pos.y, t) + bowY + gaussian(rand) * spread,
        z: lerp(nodeA.pos.z, nodeB.pos.z, t) + bowZ + gaussian(rand) * spread,
      };
    } else {
      const spread = 0.095;
      webPos = {
        x: nodeA.pos.x + gaussian(rand) * spread,
        y: nodeA.pos.y + gaussian(rand) * spread,
        z: nodeA.pos.z + gaussian(rand) * spread,
      };
    }

    // Galaxy assignment (particles belong to their local web node's galaxy!)
    const galaxyIdx = nodeIdx % galaxies.length;
    const gal = galaxies[galaxyIdx];
    const inGalCore = rand() < 0.22;
    const galT = inGalCore ? Math.abs(gaussian(rand)) * 0.18 : 0.1 + Math.pow(rand(), 0.78) * 0.9;
    const arm = i % gal.arms;
    const galaxyLocalR = galT * gal.radius;
    const galaxyLocalTheta = inGalCore
      ? rand() * Math.PI * 2
      : (arm / gal.arms) * Math.PI * 2 + Math.pow(galT, 0.85) * 3.8 + gaussian(rand) * (0.14 + galT * 0.24);
    const galaxyLocalY = gaussian(rand) * (inGalCore ? 0.025 : 0.012) * gal.radius;

    // Solar System Protoplanetary Disk coordinates (with carved dark orbital planet gaps!)
    let solarR = 0.12 + Math.pow(rand(), 0.82) * 0.92;
    // Gently push dust out of planet-carved orbital gaps at 0.34, 0.56, and 0.78
    for (const gap of [0.34, 0.56, 0.78]) {
      const dg = solarR - gap;
      if (Math.abs(dg) < 0.042) {
        solarR = gap + (dg >= 0 ? 0.045 : -0.045);
      }
    }
    const solarTheta = rand() * Math.PI * 2;
    const solarY = gaussian(rand) * (0.012 + solarR * 0.028);
    // Real Keplerian orbital speed: inner disk orbits faster than outer disk!
    const solarSpeed = 0.9 / Math.pow(solarR + 0.15, 1.35);

    // Grand Barred-Spiral Milky Way coordinates (72% in Milky Way, 28% as receding deep-field background galaxies)
    const inBackground = i % 10 >= 7;
    const mwInBulge = !inBackground && rand() < 0.24;
    let mwR: number;
    let mwTheta: number;
    let mwY: number;
    if (inBackground) {
      // Receding distant galaxies surrounding our Milky Way
      mwR = 1.25 + rand() * 0.95;
      mwTheta = rand() * Math.PI * 2;
      mwY = (rand() - 0.5) * 1.4;
    } else if (mwInBulge) {
      mwR = Math.abs(gaussian(rand)) * 0.18;
      mwTheta = rand() * Math.PI * 2;
      mwY = gaussian(rand) * 0.04;
    } else {
      const mwT = 0.08 + Math.pow(rand(), 0.78) * 0.92;
      const mwArm = i % 4;
      mwR = mwT * 0.92;
      mwTheta = (mwArm / 4) * Math.PI * 2 + Math.pow(mwT, 0.85) * 4.2 + gaussian(rand) * (0.14 + mwT * 0.22);
      mwY = gaussian(rand) * 0.018;
    }

    particles.push({
      bigBangDir,
      bigBangSpeed,
      webPos,
      galaxyIdx,
      galaxyLocalR,
      galaxyLocalTheta,
      galaxyLocalY,
      solarR,
      solarTheta,
      solarY,
      solarSpeed,
      mwR,
      mwTheta,
      mwY,
      mwInBulge,
      size: 0.55 + Math.pow(rand(), 2.6) * 1.65,
      colorSeed: rand(),
      twinkleOffset: rand() * Math.PI * 2,
    });
  }

  return { particles, webNodes, galaxies };
}

let cachedSim: Cosmos3DSim | null = null;
export function getCosmos3DSim(): Cosmos3DSim {
  if (!cachedSim) cachedSim = createCosmos3DSim();
  return cachedSim;
}

/** Rotate 3D point around Y (yaw) and X (pitch) for smooth continuous camera orbit */
function project3D(
  p: Vec3,
  camYaw: number,
  camPitch: number,
  camDist: number,
  cx: number,
  cy: number,
  focal: number
): { sx: number; sy: number; depth: number; scale: number; visible: boolean } {
  const cosY = Math.cos(camYaw);
  const sinY = Math.sin(camYaw);
  const x1 = p.x * cosY - p.z * sinY;
  const z1 = p.x * sinY + p.z * cosY;

  const cosP = Math.cos(camPitch);
  const sinP = Math.sin(camPitch);
  const y2 = p.y * cosP - z1 * sinP;
  const z2 = p.y * sinP + z1 * cosP;

  const depth = camDist + z2;
  if (depth <= 0.15) return { sx: 0, sy: 0, depth, scale: 0, visible: false };
  const scale = focal / depth;
  return {
    sx: cx + x1 * scale,
    sy: cy + y2 * scale,
    depth,
    scale,
    visible: true,
  };
}

/**
 * Render the entire unbroken 3D particle cosmology frame driven smoothly by `uProgress` [0..1].
 * Zero photo switches, zero modulo jumps — pure continuous physics & lighting!
 */
export function renderCosmos3D(
  ctx: CanvasRenderingContext2D,
  sim: Cosmos3DSim,
  opts: {
    w: number;
    h: number;
    uProgress: number; // smooth story progress 0..1 across Universe
    yearsAgo: number;
    animTime: number;
    opacity: number;
    diveZoom: number; // 0..1 when diving into Earth
    parallaxX: number;
    parallaxY: number;
    reducedMotion: boolean;
  }
) {
  const { w, h, uProgress, yearsAgo, animTime, opacity, diveZoom, parallaxX, parallaxY, reducedMotion } = opts;
  if (opacity <= 0.005) return;

  const cx = w * 0.5;
  const cy = h * 0.5;
  const minDim = Math.min(w, h);

  // Smooth continuous phase morph weights (driven strictly by continuous uProgress 0..1!)
  // Phase 0 -> 1: Big Bang expansion -> Cosmic Web (0.00 -> 0.22)
  const wWeb = smoothstep(0.05, 0.22, uProgress);
  // Phase 1 -> 2: Cosmic Dawn First Stars igniting inside web knots (0.18 -> 0.36)
  const wDawn = smoothstep(0.17, 0.28, uProgress) * (1 - smoothstep(0.36, 0.52, uProgress));
  // Phase 2 -> 3: 3D Galaxies coalescing from the web (0.28 -> 0.50)
  const wGalaxies = smoothstep(0.28, 0.46, uProgress);
  // Phase 3 -> 4: Solar System Protoplanetary Disk (peaking cleanly at 0.65..0.78 around 4.6B ya!)
  const wSolar = smoothstep(0.56, 0.68, uProgress) * (1 - smoothstep(0.76, 0.86, uProgress));
  // Phase 4 -> 5: Grand 3D Barred-Spiral Milky Way & Expanding Cosmos (0.76 -> 1.00)
  const wMilkyWay = smoothstep(0.74, 0.86, uProgress);

  // Continuous smooth 3D camera orbit (ZERO modulo wraparound!)
  const baseYaw = uProgress * 1.65 + (reducedMotion ? 0 : animTime * 0.055) + parallaxX * 0.22;
  const basePitch = 0.22 + Math.sin(uProgress * Math.PI * 1.5) * 0.16 + parallaxY * 0.16;
  const camDist = lerp(2.55, 2.15, wSolar) - diveZoom * 1.45;
  const focal = minDim * (0.86 + diveZoom * 2.1);

  ctx.save();
  ctx.globalAlpha = opacity;

  // 1. Subtle deep cosmic ambient nebula backdrop (shifts naturally from hot gold -> velvet dark -> galactic sapphire)
  const bgGlowR = minDim * 0.72;
  const bgGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, bgGlowR);
  const cmbWarmth = (1 - smoothstep(0.06, 0.24, uProgress)) * 0.42;
  const mwWarmth = wMilkyWay * 0.18 + wSolar * 0.28;
  bgGrad.addColorStop(
    0,
    `rgba(${Math.round(40 + cmbWarmth * 210 + mwWarmth * 165)}, ${Math.round(
      46 + cmbWarmth * 145 + mwWarmth * 120
    )}, ${Math.round(68 + wDawn * 95 + wGalaxies * 55)}, ${0.32 + cmbWarmth * 0.55})`
  );
  bgGrad.addColorStop(0.55, 'rgba(10, 15, 25, 0.24)');
  bgGrad.addColorStop(1, 'rgba(4, 6, 10, 0)');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  // 2. Incandescent Big Bang Singularity & Expanding Plasma Sphere (uProgress 0.00 -> 0.18)
  const bbFade = 1 - smoothstep(0.02, 0.18, uProgress);
  if (bbFade > 0.005) {
    const expandT = smoothstep(0.0, 0.14, uProgress);
    const rCore = minDim * (0.14 + expandT * 0.52);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rCore);
    g.addColorStop(0, `rgba(255, 254, 246, ${bbFade})`);
    g.addColorStop(0.22, `rgba(255, 228, 162, ${bbFade * 0.9})`);
    g.addColorStop(0.52, `rgba(232, 144, 70, ${bbFade * 0.45})`);
    g.addColorStop(1, 'rgba(232, 144, 70, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, rCore, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 3. Soft Glowing Nebular Gas Clouds at Cosmic Web Knots (zero straight geometric wireframe lines!)
  const webGasAlpha = smoothstep(0.08, 0.2, uProgress) * (1 - smoothstep(0.34, 0.48, uProgress));
  if (webGasAlpha > 0.01) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const projNodes = sim.webNodes.map((n) => project3D(n.pos, baseYaw, basePitch, camDist, cx, cy, focal));

    for (let i = 0; i < sim.webNodes.length; i++) {
      const pn = projNodes[i];
      if (!pn.visible) continue;
      const node = sim.webNodes[i];
      const cloudR = (26 + node.sparkScale * 22) * (pn.scale / (minDim * 0.42));
      const ng = ctx.createRadialGradient(pn.sx, pn.sy, 0, pn.sx, pn.sy, cloudR);
      ng.addColorStop(0, `rgba(228, 178, 114, ${webGasAlpha * 0.22})`);
      ng.addColorStop(0.45, `rgba(138, 174, 218, ${webGasAlpha * 0.1})`);
      ng.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = ng;
      ctx.beginPath();
      ctx.arc(pn.sx, pn.sy, cloudR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Cosmic Dawn: First Blue Supergiant Stars igniting right inside the Cosmic Web knots!
    if (wDawn > 0.01) {
      for (let i = 0; i < sim.webNodes.length; i++) {
        const pn = projNodes[i];
        if (!pn.visible) continue;
        const node = sim.webNodes[i];
        const pulse = reducedMotion ? 1 : 0.82 + 0.18 * Math.sin(animTime * 2.1 + i * 1.7);
        const rad = (9 + node.sparkScale * 14) * (pn.scale / (minDim * 0.42)) * pulse;
        const a = wDawn * node.dawnIntensity;

        const sg = ctx.createRadialGradient(pn.sx, pn.sy, 0, pn.sx, pn.sy, rad);
        sg.addColorStop(0, `rgba(245, 250, 255, ${a})`);
        sg.addColorStop(0.24, `rgba(136, 198, 255, ${a * 0.72})`);
        sg.addColorStop(0.6, `rgba(82, 146, 230, ${a * 0.18})`);
        sg.addColorStop(1, 'rgba(82, 146, 230, 0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(pn.sx, pn.sy, rad, 0, Math.PI * 2);
        ctx.fill();

        // Crisp 6-point observatory diffraction spikes on the brightest first stars
        if (i % 2 === 0 && rad > 10) {
          ctx.strokeStyle = `rgba(218, 238, 255, ${a * 0.42})`;
          ctx.lineWidth = 0.75;
          const sp = rad * 1.1;
          ctx.beginPath();
          ctx.moveTo(pn.sx - sp, pn.sy);
          ctx.lineTo(pn.sx + sp, pn.sy);
          ctx.moveTo(pn.sx - sp * 0.5, pn.sy - sp * 0.86);
          ctx.lineTo(pn.sx + sp * 0.5, pn.sy + sp * 0.86);
          ctx.moveTo(pn.sx + sp * 0.5, pn.sy - sp * 0.86);
          ctx.lineTo(pn.sx - sp * 0.5, pn.sy + sp * 0.86);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  // 4. Galactic Cores Glow during Age of Galaxies (0.34 -> 0.70)
  const galGlowAlpha = smoothstep(0.32, 0.48, uProgress) * (1 - smoothstep(0.6, 0.74, uProgress));
  if (galGlowAlpha > 0.01) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const expansion = 0.92 + smoothstep(0.34, 0.7, uProgress) * 0.35;
    for (let i = 0; i < sim.galaxies.length; i++) {
      const g = sim.galaxies[i];
      const p = project3D(
        { x: g.center.x * expansion, y: g.center.y * expansion, z: g.center.z * expansion },
        baseYaw,
        basePitch,
        camDist,
        cx,
        cy,
        focal
      );
      if (!p.visible) continue;
      const r = g.radius * p.scale * 0.58;
      const coreGrad = ctx.createRadialGradient(p.sx, p.sy, 0, p.sx, p.sy, r);
      coreGrad.addColorStop(0, `rgba(255, 246, 224, ${galGlowAlpha * 0.65})`);
      coreGrad.addColorStop(
        0.38,
        g.warmTint
          ? `rgba(235, 186, 118, ${galGlowAlpha * 0.25})`
          : `rgba(142, 188, 248, ${galGlowAlpha * 0.22})`
      );
      coreGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(p.sx, p.sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 5. Newborn Sun Ignition & Protoplanets inside the 3D Solar Accretion Disk (uProgress 0.58 -> 0.84)
  if (wSolar > 0.01) {
    const sunProj = project3D({ x: 0, y: 0, z: 0 }, baseYaw, basePitch, camDist, cx, cy, focal);
    if (sunProj.visible) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const sunR = minDim * (0.14 + wSolar * 0.08);
      const sg = ctx.createRadialGradient(sunProj.sx, sunProj.sy, 0, sunProj.sx, sunProj.sy, sunR);
      sg.addColorStop(0, `rgba(255, 253, 242, ${wSolar})`);
      sg.addColorStop(0.26, `rgba(255, 214, 132, ${wSolar * 0.88})`);
      sg.addColorStop(0.58, `rgba(238, 146, 66, ${wSolar * 0.34})`);
      sg.addColorStop(1, 'rgba(238, 146, 66, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(sunProj.sx, sunProj.sy, sunR, 0, Math.PI * 2);
      ctx.fill();

      // Glowing rocky protoplanets orbiting inside the carved dust rings!
      const protoPlanets = [
        { r: 0.34, speed: 1.5, phase: 0.6, color: '#ff965a', size: 3.4 },
        { r: 0.56, speed: 0.9, phase: 2.3, color: '#7de0ca', size: 4.2 }, // Newborn Proto-Earth!
        { r: 0.78, speed: 0.55, phase: 4.4, color: '#e6b96a', size: 4.8 },
      ];
      for (const pl of protoPlanets) {
        const ang = pl.phase + (reducedMotion ? 0 : animTime * pl.speed * 0.35);
        const px = Math.cos(ang) * pl.r;
        const pz = Math.sin(ang) * pl.r;
        const tilt = 0.42;
        const pp = project3D(
          { x: px, y: pz * Math.sin(tilt), z: pz * Math.cos(tilt) },
          baseYaw * 0.35,
          0.35,
          camDist,
          cx,
          cy,
          focal
        );
        if (pp.visible) {
          ctx.fillStyle = pl.color;
          ctx.globalAlpha = opacity * wSolar;
          ctx.beginPath();
          ctx.arc(pp.sx, pp.sy, pl.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
  }

  // 6. Grand Milky Way Core Glow (uProgress 0.74 -> 1.00)
  if (wMilkyWay > 0.01) {
    const mwCenter = project3D({ x: 0, y: 0, z: 0 }, baseYaw * 0.25, 0.56, camDist, cx, cy, focal);
    if (mwCenter.visible) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.translate(mwCenter.sx, mwCenter.sy);
      ctx.scale(1.45, 0.62);
      const rCore = minDim * 0.26;
      const mg = ctx.createRadialGradient(0, 0, 0, 0, 0, rCore);
      mg.addColorStop(0, `rgba(255, 250, 236, ${wMilkyWay * 0.85})`);
      mg.addColorStop(0.32, `rgba(236, 194, 130, ${wMilkyWay * 0.42})`);
      mg.addColorStop(0.7, `rgba(130, 174, 236, ${wMilkyWay * 0.12})`);
      mg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(0, 0, rCore, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // =========================================================================
  // 7. RENDER ALL 2,600 CONTINUOUSLY MORPHING 3D PARTICLES!
  // =========================================================================
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  const galExpansion = 0.92 + smoothstep(0.34, 0.7, uProgress) * 0.35;
  const bbExpandRadius = smoothstep(0.0, 0.16, uProgress) * 1.15 + 0.02;
  const spinT = reducedMotion ? 0 : animTime;

  // Precompute galaxy trig once per frame
  const galCosX = sim.galaxies.map((g) => Math.cos(g.tiltX));
  const galSinX = sim.galaxies.map((g) => Math.sin(g.tiltX));
  const galCosZ = sim.galaxies.map((g) => Math.cos(g.tiltZ));
  const galSinZ = sim.galaxies.map((g) => Math.sin(g.tiltZ));

  for (let i = 0; i < sim.particles.length; i++) {
    const pt = sim.particles[i];

    // Stage 0: Big Bang radial burst
    let x = pt.bigBangDir.x * pt.bigBangSpeed * bbExpandRadius;
    let y = pt.bigBangDir.y * pt.bigBangSpeed * bbExpandRadius;
    let z = pt.bigBangDir.z * pt.bigBangSpeed * bbExpandRadius;

    // Stage 1: Pull smoothly onto 3D Cosmic Web filaments
    if (wWeb > 0.001) {
      x = lerp(x, pt.webPos.x, wWeb);
      y = lerp(y, pt.webPos.y, wWeb);
      z = lerp(z, pt.webPos.z, wWeb);
    }

    // Stage 2: Swirl smoothly into 20 distinct 3D rotating galaxies
    if (wGalaxies > 0.001) {
      const gi = pt.galaxyIdx;
      const g = sim.galaxies[gi];
      const theta = pt.galaxyLocalTheta + spinT * g.spinSpeed * 0.38;
      const lx = Math.cos(theta) * pt.galaxyLocalR;
      const lz = Math.sin(theta) * pt.galaxyLocalR;
      const ly = pt.galaxyLocalY;

      // Apply each galaxy's unique 3D inclination
      const rx = lx * galCosZ[gi] - ly * galSinZ[gi];
      const ry1 = lx * galSinZ[gi] + ly * galCosZ[gi];
      const ry = ry1 * galCosX[gi] - lz * galSinX[gi];
      const rz = ry1 * galSinX[gi] + lz * galCosX[gi];

      const gx = g.center.x * galExpansion + rx;
      const gy = g.center.y * galExpansion + ry;
      const gz = g.center.z * galExpansion + rz;

      x = lerp(x, gx, wGalaxies);
      y = lerp(y, gy, wGalaxies);
      z = lerp(z, gz, wGalaxies);
    }

    // Stage 3: Dive into swirling 3D Keplerian Solar System protoplanetary disk
    if (wSolar > 0.001) {
      const sTheta = pt.solarTheta + spinT * pt.solarSpeed * 0.42;
      const sx0 = Math.cos(sTheta) * pt.solarR;
      const sz0 = Math.sin(sTheta) * pt.solarR;
      const sy0 = pt.solarY;
      // Tilted gracefully toward the camera
      const tilt = 0.42;
      const sx = sx0;
      const sy = sy0 * Math.cos(tilt) + sz0 * Math.sin(tilt);
      const sz = -sy0 * Math.sin(tilt) + sz0 * Math.cos(tilt);

      x = lerp(x, sx, wSolar);
      y = lerp(y, sy, wSolar);
      z = lerp(z, sz, wSolar);
    }

    // Stage 4: Pull smoothly back into our 3D barred-spiral Milky Way + receding cosmos
    if (wMilkyWay > 0.001) {
      const mwSpin = pt.mwR < 1.1 ? spinT * 0.14 : 0;
      const mTheta = pt.mwTheta + mwSpin;
      const barStretch = pt.mwInBulge ? 1.55 : 1.0;
      const mx0 = Math.cos(mTheta) * pt.mwR * barStretch;
      const mz0 = Math.sin(mTheta) * pt.mwR * (pt.mwInBulge ? 0.65 : 1.0);
      const my0 = pt.mwY;
      const mwTilt = 0.56;
      const mx = mx0;
      const my = my0 * Math.cos(mwTilt) + mz0 * Math.sin(mwTilt);
      const mz = -my0 * Math.sin(mwTilt) + mz0 * Math.cos(mwTilt);

      x = lerp(x, mx, wMilkyWay);
      y = lerp(y, my, wMilkyWay);
      z = lerp(z, mz, wMilkyWay);
    }

    const yawNow = lerp(baseYaw, baseYaw * 0.28, Math.max(wSolar, wMilkyWay));
    const pitchNow = lerp(basePitch, 0.28, Math.max(wSolar, wMilkyWay));
    const proj = project3D({ x, y, z }, yawNow, pitchNow, camDist, cx, cy, focal);
    if (!proj.visible) continue;
    if (proj.sx < -4 || proj.sx > w + 4 || proj.sy < -4 || proj.sy > h + 4) continue;

    // Color evolves organically across cosmic physics:
    // Hot white-gold plasma -> amber hydrogen web -> sapphire first stars -> golden/blue galaxies -> warm golden solar disk -> Milky Way
    let cr = 248;
    let cg = 232;
    let cb = 196;

    if (wSolar > 0.35) {
      // Warm glowing golden protoplanetary dust
      cr = 255;
      cg = Math.round(182 + pt.colorSeed * 56);
      cb = Math.round(98 + pt.colorSeed * 62);
    } else if (wMilkyWay > 0.35) {
      if (pt.mwInBulge) {
        cr = 255;
        cg = 226;
        cb = 166;
      } else {
        cr = Math.round(168 + pt.colorSeed * 82);
        cg = Math.round(200 + pt.colorSeed * 46);
        cb = 255;
      }
    } else if (wDawn > 0.2) {
      // Brilliant newborn blue Population III stars
      cr = Math.round(156 + pt.colorSeed * 90);
      cg = Math.round(205 + pt.colorSeed * 48);
      cb = 255;
    } else if (wGalaxies > 0.25) {
      const warm = sim.galaxies[pt.galaxyIdx].warmTint || pt.galaxyLocalR < 0.06;
      cr = warm ? 255 : Math.round(168 + pt.colorSeed * 76);
      cg = warm ? Math.round(218 + pt.colorSeed * 30) : Math.round(204 + pt.colorSeed * 44);
      cb = warm ? Math.round(152 + pt.colorSeed * 48) : 255;
    } else if (wWeb > 0.15) {
      cr = Math.round(218 + pt.colorSeed * 34);
      cg = Math.round(176 + pt.colorSeed * 42);
      cb = Math.round(132 + pt.colorSeed * 70);
    }

    const depthFade = clamp(1.45 - proj.depth * 0.34, 0.18, 1);
    const twinkle = reducedMotion ? 0.9 : 0.72 + 0.28 * Math.sin(animTime * 1.8 + pt.twinkleOffset);
    const alpha = opacity * depthFade * twinkle * (0.45 + 0.45 * clamp(proj.scale / (minDim * 0.45), 0.3, 1.2));
    const r = pt.size * clamp(proj.scale / (minDim * 0.48), 0.55, 1.8);

    ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, ${clamp(alpha, 0, 0.95)})`;
    ctx.beginPath();
    ctx.arc(proj.sx, proj.sy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 8. Pale Blue Dot Editorial Callout locked onto the orbiting Orion Arm of our 3D Milky Way!
  if (yearsAgo <= 4_540_000_000 && wMilkyWay > 0.35) {
    const earthArmAngle = 0.32 + spinT * 0.14;
    const ex0 = Math.cos(earthArmAngle) * 0.62;
    const ez0 = Math.sin(earthArmAngle) * 0.62;
    const mwTilt = 0.56;
    const ep = project3D(
      { x: ex0, y: ez0 * Math.sin(mwTilt), z: ez0 * Math.cos(mwTilt) },
      baseYaw * 0.28,
      0.28,
      camDist,
      cx,
      cy,
      focal
    );
    if (ep.visible) {
      const pulse = reducedMotion ? 1 : 0.85 + 0.15 * Math.sin(animTime * 2.4);
      const dirX = ep.sx >= cx ? 1 : -1;
      const elbowX = ep.sx + dirX * 26;
      const elbowY = ep.sy - 28;
      const labelW = 74;
      const pillX = dirX > 0 ? elbowX : elbowX - labelW;

      ctx.save();
      ctx.globalAlpha = opacity * clamp(wMilkyWay * 1.2, 0, 1);

      ctx.strokeStyle = 'rgba(88, 196, 168, 0.9)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(ep.sx, ep.sy, 11.5 * pulse, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#9cf5de';
      ctx.beginPath();
      ctx.arc(ep.sx, ep.sy, 3.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(243, 239, 230, 0.6)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(ep.sx + dirX * 9, ep.sy - 8);
      ctx.lineTo(elbowX, elbowY);
      ctx.stroke();

      // Crisp dark pill backing for 100% legibility anywhere over the galaxy
      ctx.fillStyle = 'rgba(7, 10, 16, 0.82)';
      ctx.strokeStyle = 'rgba(88, 196, 168, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(pillX, elbowY - 12, labelW, 20, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#f3efe6';
      ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('OUR EARTH', pillX + labelW * 0.5, elbowY + 1.5);
      ctx.textAlign = 'start';
      ctx.restore();
    }
  }

  ctx.restore();
}
