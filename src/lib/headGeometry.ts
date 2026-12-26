import * as THREE from 'three';

export interface HeadParticleCloudData {
  homePositions: Float32Array;
  scatterPositions: Float32Array;
  normals: Float32Array;
  sizes: Float32Array;
  brightness: Float32Array;
  seeds: Float32Array;
  edgeFade: Float32Array;
  count: number;
}

interface ProfileSlice {
  v: number;
  y: number;
  zCenter: number;
  rx: number;
  rzFront: number;
  rzBack: number;
}

// Anatomically proportioned human head + neck + upper clavicle profile loft
// +Y is up, +Z is front (face), +X is subject left (viewer right)
const PROFILE_SLICES: ProfileSlice[] = [
  { v: 0.0, y: 1.18, zCenter: -0.07, rx: 0.002, rzFront: 0.002, rzBack: 0.002 },
  { v: 0.05, y: 1.13, zCenter: -0.07, rx: 0.36, rzFront: 0.39, rzBack: 0.42 },
  { v: 0.11, y: 1.01, zCenter: -0.06, rx: 0.58, rzFront: 0.62, rzBack: 0.69 },
  { v: 0.18, y: 0.84, zCenter: -0.05, rx: 0.69, rzFront: 0.74, rzBack: 0.84 },
  { v: 0.26, y: 0.63, zCenter: -0.04, rx: 0.73, rzFront: 0.79, rzBack: 0.91 },
  { v: 0.34, y: 0.42, zCenter: -0.03, rx: 0.73, rzFront: 0.80, rzBack: 0.92 },
  { v: 0.41, y: 0.24, zCenter: -0.02, rx: 0.71, rzFront: 0.78, rzBack: 0.89 },
  { v: 0.48, y: 0.05, zCenter: 0.0, rx: 0.69, rzFront: 0.78, rzBack: 0.82 },
  { v: 0.55, y: -0.14, zCenter: 0.02, rx: 0.64, rzFront: 0.76, rzBack: 0.67 },
  { v: 0.61, y: -0.32, zCenter: 0.04, rx: 0.57, rzFront: 0.74, rzBack: 0.52 },
  { v: 0.67, y: -0.49, zCenter: 0.05, rx: 0.48, rzFront: 0.70, rzBack: 0.44 },
  { v: 0.72, y: -0.63, zCenter: 0.05, rx: 0.35, rzFront: 0.67, rzBack: 0.41 },
  // Clean submental undercut from chin to anterior throat
  { v: 0.76, y: -0.71, zCenter: -0.09, rx: 0.34, rzFront: 0.39, rzBack: 0.40 },
  // Neck column
  { v: 0.82, y: -0.87, zCenter: -0.13, rx: 0.34, rzFront: 0.37, rzBack: 0.40 },
  { v: 0.89, y: -1.04, zCenter: -0.13, rx: 0.38, rzFront: 0.40, rzBack: 0.43 },
  // Upper trapezius & clavicle pedestal fade
  { v: 0.95, y: -1.19, zCenter: -0.10, rx: 0.62, rzFront: 0.47, rzBack: 0.50 },
  { v: 1.0, y: -1.32, zCenter: -0.08, rx: 0.86, rzFront: 0.51, rzBack: 0.54 },
];

function clamp01(x: number): number {
  return x < 0 ? 0 : x > 1 ? 1 : x;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function gaussian2D(
  dx: number,
  dy: number,
  sx: number,
  sy: number,
): number {
  const nx = dx / sx;
  const ny = dy / sy;
  return Math.exp(-(nx * nx + ny * ny));
}

function catmullRom(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

function sampleProfile(v: number): ProfileSlice {
  const clamped = clamp01(v);
  const last = PROFILE_SLICES.length - 1;

  let i = 0;
  while (i < last - 1 && PROFILE_SLICES[i + 1].v < clamped) {
    i++;
  }

  const s1 = PROFILE_SLICES[i];
  const s2 = PROFILE_SLICES[Math.min(i + 1, last)];
  const s0 = PROFILE_SLICES[Math.max(i - 1, 0)];
  const s3 = PROFILE_SLICES[Math.min(i + 2, last)];

  const span = Math.max(s2.v - s1.v, 1e-5);
  const t = clamp01((clamped - s1.v) / span);

  return {
    v: clamped,
    y: catmullRom(s0.y, s1.y, s2.y, s3.y, t),
    zCenter: catmullRom(s0.zCenter, s1.zCenter, s2.zCenter, s3.zCenter, t),
    rx: Math.max(0.001, catmullRom(s0.rx, s1.rx, s2.rx, s3.rx, t)),
    rzFront: Math.max(0.001, catmullRom(s0.rzFront, s1.rzFront, s2.rzFront, s3.rzFront, t)),
    rzBack: Math.max(0.001, catmullRom(s0.rzBack, s1.rzBack, s2.rzBack, s3.rzBack, t)),
  };
}

/**
 * Evaluates a point on the sculpted 3D human head & upper neck surface.
 * u: azimuth in [-PI, PI] where 0 = front (+Z), +-PI/2 = sides (+-X), +-PI = back (-Z)
 * v: vertical parameter in [0, 1] where 0 = crown, 1 = lower bust fade
 */
function evaluateHeadPoint(u: number, v: number, out: THREE.Vector3): void {
  const slice = sampleProfile(v);
  const sinU = Math.sin(u);
  const cosU = Math.cos(u);
  const absU = Math.abs(u);

  // Smooth transition between front and back depth radii
  const frontMask = smoothstep(-0.35, 0.35, cosU);
  const rz = slice.rzBack * (1 - frontMask) + slice.rzFront * frontMask;

  // Base super-elliptical cross-section that subtly squares the forehead & jaw
  const jawBand = smoothstep(0.46, 0.62, v) * (1 - smoothstep(0.69, 0.76, v));
  const foreheadBand = smoothstep(0.14, 0.25, v) * (1 - smoothstep(0.36, 0.46, v));

  // Taper front lower jaw slightly narrower toward chin while keeping jaw angle crisp
  const chinTaper =
    1 -
    0.16 * jawBand * smoothstep(0.15, 0.9, cosU) * smoothstep(0.58, 0.72, v);

  // Subtle flattening of temporal planes on the sides of the cranium
  const templePlane =
    1 -
    0.055 *
      smoothstep(0.16, 0.32, v) *
      (1 - smoothstep(0.45, 0.56, v)) *
      Math.exp(-Math.pow((absU - 1.12) / 0.34, 2));

  // Subtle cranial parietal fullness slightly behind the ears
  const parietalBoost =
    1 +
    0.04 *
      smoothstep(0.14, 0.28, v) *
      (1 - smoothstep(0.42, 0.54, v)) *
      Math.exp(-Math.pow((absU - 2.15) / 0.55, 2));

  let x = slice.rx * sinU * chinTaper * templePlane * parietalBoost;
  let y = slice.y;
  let z = slice.zCenter + rz * cosU;

  // Subtle upward arch of the submental jaw plane on the sides (jawline rises toward ears)
  if (v > 0.54 && v < 0.77) {
    const subJawLift =
      smoothstep(0.54, 0.68, v) *
      (1 - smoothstep(0.72, 0.78, v)) *
      smoothstep(0.35, 1.35, absU) *
      (1 - smoothstep(1.55, 2.35, absU));
    y += subJawLift * 0.14;
  }

  // Slight forward slope of forehead near the top
  if (cosU > 0 && v < 0.32) {
    z += 0.03 * foreheadBand * Math.pow(cosU, 1.6);
  }

  // === FRONTAL FACIAL ANATOMY (cosU > 0) ===
  const faceMask = smoothstep(0.05, 0.45, cosU);
  if (faceMask > 0.001) {
    const ax = Math.abs(x);

    // 1. Brow ridge (supraorbital arch) + glabella dip
    const browArchY = 0.40 - 0.045 * Math.pow(clamp01((ax - 0.19) / 0.25), 2);
    const browRidge =
      0.068 *
      gaussian2D(ax - 0.22, y - browArchY, 0.20, 0.062) *
      smoothstep(0.04, 0.13, ax);
    const glabella =
      0.036 * gaussian2D(ax, y - 0.37, 0.08, 0.055) -
      0.024 * gaussian2D(ax, y - 0.30, 0.065, 0.045);

    // 2. Eye sockets (orbital cavities) + recessed subtle ocular sphere & upper lid fold
    const eyeX = 0.245;
    const eyeY = 0.255;
    const orbitHollow = -0.135 * gaussian2D(ax - eyeX, y - eyeY, 0.155, 0.095);
    const innerCanthus = -0.042 * gaussian2D(ax - 0.115, y - 0.245, 0.06, 0.055);
    const eyeballDome = 0.062 * gaussian2D(ax - eyeX, y - (eyeY - 0.005), 0.078, 0.052);
    const upperLidRidge = 0.022 * gaussian2D(ax - eyeX, y - (eyeY + 0.038), 0.09, 0.022);
    const lowerLidCrease = -0.022 * gaussian2D(ax - eyeX, y - (eyeY - 0.065), 0.105, 0.026);

    // 3. Nose (bridge, dorsum, tip, columella undercut, and alar wings)
    // Nose vertical profile from nasion (y=0.29) to tip (y=-0.045) to subnasale (y=-0.12)
    const noseSpan = smoothstep(0.32, 0.23, y) * smoothstep(-0.125, -0.055, y);
    const noseRamp = smoothstep(0.28, -0.045, y);
    const noseWidth = 0.058 + 0.046 * noseRamp;
    const noseBridge =
      (0.055 + 0.185 * Math.pow(noseRamp, 1.15)) *
      noseSpan *
      Math.exp(-Math.pow(ax / noseWidth, 2.2));

    // Sculpted nasal tip roundness
    const noseTip = 0.072 * gaussian2D(ax, y - -0.05, 0.068, 0.048);

    // Nasal alae (subtle nostril flares) & tiny recessed nostrils
    const noseWings = 0.058 * gaussian2D(ax - 0.092, y - -0.078, 0.052, 0.038);
    const nostrilRecess = -0.032 * gaussian2D(ax - 0.055, y - -0.102, 0.032, 0.022);

    // Crisp undercut directly beneath nasal tip / columella
    const subnasaleCut = -0.035 * gaussian2D(ax, y - -0.135, 0.09, 0.028);

    // 4. Cheekbones (zygomatic prominence) & sub-malar architectural hollow
    const cheekbone =
      0.072 * gaussian2D(ax - 0.41, y - 0.075, 0.17, 0.105) +
      0.035 * gaussian2D(ax - 0.56, y - 0.12, 0.15, 0.085);
    const cheekHollow = -0.052 * gaussian2D(ax - 0.39, y - -0.20, 0.145, 0.135);

    // 5. Dental barrel (muzzle curvature), philtrum, upper & lower lips
    const muzzleArch = 0.048 * gaussian2D(ax, y - -0.27, 0.23, 0.145);
    const philtrum = -0.018 * gaussian2D(ax, y - -0.175, 0.038, 0.042);

    // Cupid's bow modulation on upper lip
    const bowY = -0.235 + 0.014 * Math.cos(Math.min(ax / 0.13, 1) * Math.PI);
    const upperLip =
      0.076 *
      gaussian2D(ax, y - bowY, 0.165, 0.034) *
      (1 - 0.28 * smoothstep(0.14, 0.22, ax));

    // Crisp lip parting line (oral fissure)
    const mouthLine = -0.044 * gaussian2D(ax, y - -0.272, 0.175, 0.017);
    const mouthCornerDimple = -0.028 * gaussian2D(ax - 0.20, y - -0.272, 0.042, 0.032);

    // Fuller lower lip
    const lowerLip = 0.078 * gaussian2D(ax, y - -0.318, 0.145, 0.038);

    // Mentolabial sulcus (clear indentation between lower lip and chin)
    const mentolabial = -0.054 * gaussian2D(ax, y - -0.415, 0.155, 0.045);

    // 6. Sculpted chin (mentum)
    const chinProminence = 0.088 * gaussian2D(ax, y - -0.545, 0.155, 0.088);

    const zDelta =
      browRidge +
      glabella +
      orbitHollow +
      innerCanthus +
      eyeballDome +
      upperLidRidge +
      lowerLidCrease +
      noseBridge +
      noseTip +
      noseWings +
      nostrilRecess +
      subnasaleCut +
      cheekbone * 0.55 +
      cheekHollow * 0.45 +
      muzzleArch +
      philtrum +
      upperLip +
      mouthLine +
      mouthCornerDimple +
      lowerLip +
      mentolabial +
      chinProminence;

    z += zDelta * faceMask;

    // Lateral cheekbone & jaw corner sculpting along X
    const signX = sinU >= 0 ? 1 : -1;
    const jawCorner = 0.045 * gaussian2D(absU - 1.12, y - -0.38, 0.24, 0.11);
    x += signX * (cheekbone * 0.58 + cheekHollow * 0.48 + jawCorner) * smoothstep(0.12, 0.55, Math.abs(sinU));
    // Slight chin vertical drop for crisp classical profile
    y -= 0.025 * gaussian2D(ax, y - -0.56, 0.14, 0.08) * faceMask;
  }

  // === SCULPTURAL EARS (Lateral Pinnae, slightly behind midline) ===
  const earU = absU - 1.66;
  if (Math.abs(earU) < 0.42 && y > -0.18 && y < 0.36) {
    const signX = u >= 0 ? 1 : -1;
    const earShape = gaussian2D(earU, y - 0.08, 0.145, 0.175);
    const earHelix =
      0.082 *
      earShape *
      (0.65 + 0.55 * smoothstep(0.02, 0.13, Math.hypot(earU * 0.9, (y - 0.08) * 0.85)));
    const earConcha = -0.042 * gaussian2D(earU + 0.035, y - 0.055, 0.065, 0.085);
    const earOffset = earHelix + earConcha;
    x += signX * earOffset;
    z -= earShape * 0.045; // swept subtly rearward
  }

  // === OCCIPITAL RIDGE & NAPE INDENTATION (Back of Skull) ===
  if (cosU < -0.15) {
    const backMask = smoothstep(-0.15, -0.55, cosU);
    // Subtle external occipital protuberance + crisp tuck into nape
    const occiputRidge = 0.032 * gaussian2D(Math.PI - absU, y - 0.05, 0.55, 0.18);
    const napeHollow = -0.048 * gaussian2D(Math.PI - absU, y - -0.52, 0.32, 0.16);
    z -= (occiputRidge + napeHollow) * backMask;
  }

  // === NECK SCULPTURE (Sternocleidomastoid ridges & suprasternal notch) ===
  if (v > 0.74) {
    const neckMask = smoothstep(0.74, 0.82, v);
    const signX = sinU >= 0 ? 1 : -1;
    // Sternocleidomastoid diagonal V-tendons converging toward sternum notch
    const scmTargetU = 0.18 + 1.38 * smoothstep(-1.18, -0.68, y);
    const scmRidge =
      0.032 *
      neckMask *
      Math.exp(-Math.pow((absU - scmTargetU) / 0.22, 2)) *
      smoothstep(-1.26, -1.06, y) *
      (1 - smoothstep(-0.74, -0.62, y));
    x += signX * scmRidge * Math.abs(sinU);
    z += scmRidge * Math.max(0, cosU);

    // Subtle suprasternal notch indentation at collarbone center
    const sternalNotch = -0.042 * gaussian2D(x, y - -1.17, 0.11, 0.065) * smoothstep(0.3, 0.85, cosU);
    z += sternalNotch;

    // Gentle collarbone ridges flaring outward
    const clavicle =
      0.035 *
      gaussian2D(Math.abs(x) - 0.42, y - -1.21, 0.26, 0.055) *
      smoothstep(0.15, 0.75, cosU);
    z += clavicle;
  }

  out.set(x, y, z);
}

/**
 * Deterministic fast PRNG (Mulberry32) so particle distribution is visually
 * balanced and identical across loads without flickering randomness.
 */
function createSeededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Builds the procedural 3D human head mesh and area-weighted samples `targetCount`
 * surface particles with true 3D normals, subtle feature-density emphasis, and
 * organic initial dispersion positions.
 */
export function generateHeadParticleCloud(targetCount: number): HeadParticleCloudData {
  const uSegs = 168;
  const vSegs = 136;
  const cols = uSegs + 1;
  const rows = vSegs + 1;
  const vertCount = cols * rows;

  const meshPositions = new Float32Array(vertCount * 3);
  const tmp = new THREE.Vector3();

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    for (let iu = 0; iu <= uSegs; iu++) {
      // u in [-PI, PI] wrapping cleanly at back seam (-PI / +PI)
      const u = (iu / uSegs) * Math.PI * 2 - Math.PI;
      evaluateHeadPoint(u, v, tmp);
      const idx = (iv * cols + iu) * 3;
      meshPositions[idx] = tmp.x;
      meshPositions[idx + 1] = tmp.y;
      meshPositions[idx + 2] = tmp.z;
    }
  }

  // Build indexed triangles
  const triCount = uSegs * vSegs * 2;
  const indices = new Uint32Array(triCount * 3);
  let ptr = 0;
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * cols + iu;
      const b = a + 1;
      const c = a + cols;
      const d = c + 1;
      // Winding facing outward
      indices[ptr++] = a;
      indices[ptr++] = b;
      indices[ptr++] = c;

      indices[ptr++] = b;
      indices[ptr++] = d;
      indices[ptr++] = c;
    }
  }

  const meshGeo = new THREE.BufferGeometry();
  meshGeo.setAttribute('position', new THREE.BufferAttribute(meshPositions, 3));
  meshGeo.setIndex(new THREE.BufferAttribute(indices, 1));
  meshGeo.computeVertexNormals();

  const meshNormals = meshGeo.attributes.normal.array as Float32Array;

  // Center vertically so the head sculpture sits harmoniously around origin
  const yOffset = 0.08;
  const scale = 1.05;

  // Compute area-weighted CDF with subtle feature emphasis on frontal contours
  const cdf = new Float64Array(triCount);
  const vA = new THREE.Vector3();
  const vB = new THREE.Vector3();
  const vC = new THREE.Vector3();
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  const cross = new THREE.Vector3();
  let totalWeight = 0;

  for (let t = 0; t < triCount; t++) {
    const i0 = indices[t * 3] * 3;
    const i1 = indices[t * 3 + 1] * 3;
    const i2 = indices[t * 3 + 2] * 3;

    vA.set(meshPositions[i0], meshPositions[i0 + 1], meshPositions[i0 + 2]);
    vB.set(meshPositions[i1], meshPositions[i1 + 1], meshPositions[i1 + 2]);
    vC.set(meshPositions[i2], meshPositions[i2 + 1], meshPositions[i2 + 2]);

    ab.subVectors(vB, vA);
    ac.subVectors(vC, vA);
    cross.crossVectors(ab, ac);
    const area = cross.length() * 0.5;

    const cy = (vA.y + vB.y + vC.y) / 3;
    const cz = (vA.z + vB.z + vC.z) / 3;
    const cx = Math.abs((vA.x + vB.x + vC.x) / 3);

    // Gently emphasize facial landmarks (eyes, nose, lips, brow, chin) for crispness
    // while keeping cranium, sides, and back richly populated
    let weight = area;
    if (cz > 0.25 && cy > -0.62 && cy < 0.58 && cx < 0.58) {
      weight *= 1.55;
    }
    // Feather particle density smoothly near the very bottom of the bust collar
    if (cy < -1.06) {
      const bottomFactor = smoothstep(-1.33, -1.04, cy);
      weight *= 0.18 + 0.82 * bottomFactor;
    }

    totalWeight += weight;
    cdf[t] = totalWeight;
  }

  const rand = createSeededRandom(20260809);

  const homePositions = new Float32Array(targetCount * 3);
  const scatterPositions = new Float32Array(targetCount * 3);
  const normals = new Float32Array(targetCount * 3);
  const sizes = new Float32Array(targetCount);
  const brightness = new Float32Array(targetCount);
  const seeds = new Float32Array(targetCount);
  const edgeFade = new Float32Array(targetCount);

  const nA = new THREE.Vector3();
  const nB = new THREE.Vector3();
  const nC = new THREE.Vector3();
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();

  for (let i = 0; i < targetCount; i++) {
    // Binary search in CDF for O(log N) area-weighted triangle sampling
    const r = rand() * totalWeight;
    let lo = 0;
    let hi = triCount - 1;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (cdf[mid] < r) {
        lo = mid + 1;
      } else {
        hi = mid;
      }
    }

    const triIdx = lo;
    const i0 = indices[triIdx * 3] * 3;
    const i1 = indices[triIdx * 3 + 1] * 3;
    const i2 = indices[triIdx * 3 + 2] * 3;

    // Uniform barycentric sampling inside the triangle
    let r1 = rand();
    let r2 = rand();
    if (r1 + r2 > 1) {
      r1 = 1 - r1;
      r2 = 1 - r2;
    }
    const r0 = 1 - r1 - r2;

    p.set(
      meshPositions[i0] * r0 + meshPositions[i1] * r1 + meshPositions[i2] * r2,
      meshPositions[i0 + 1] * r0 + meshPositions[i1 + 1] * r1 + meshPositions[i2 + 1] * r2,
      meshPositions[i0 + 2] * r0 + meshPositions[i1 + 2] * r1 + meshPositions[i2 + 2] * r2,
    );

    nA.set(meshNormals[i0], meshNormals[i0 + 1], meshNormals[i0 + 2]);
    nB.set(meshNormals[i1], meshNormals[i1 + 1], meshNormals[i1 + 2]);
    nC.set(meshNormals[i2], meshNormals[i2 + 1], meshNormals[i2 + 2]);
    n.set(
      nA.x * r0 + nB.x * r1 + nC.x * r2,
      nA.y * r0 + nB.y * r1 + nC.y * r2,
      nA.z * r0 + nB.z * r1 + nC.z * r2,
    ).normalize();

    // Subtle micro-depth stratification (tiny sub-millimeter shell thickness)
    const microOffset = (rand() - 0.5) * 0.008;
    const hx = (p.x + n.x * microOffset) * scale;
    const hy = (p.y + n.y * microOffset + yOffset) * scale;
    const hz = (p.z + n.z * microOffset) * scale;

    const i3 = i * 3;
    homePositions[i3] = hx;
    homePositions[i3 + 1] = hy;
    homePositions[i3 + 2] = hz;

    normals[i3] = n.x;
    normals[i3 + 1] = n.y;
    normals[i3 + 2] = n.z;

    // Elegant dispersed initial formation cloud (coherent orbital expansion + depth)
    const theta = Math.atan2(hx, hz) + (rand() - 0.5) * 0.9;
    const expand = 1.65 + rand() * 1.45;
    const radialDrift = Math.hypot(hx, hz) * expand + (0.35 + rand() * 0.75);
    scatterPositions[i3] = Math.sin(theta) * radialDrift;
    scatterPositions[i3 + 1] = hy * (1.15 + rand() * 0.45) + (rand() - 0.5) * 0.65;
    scatterPositions[i3 + 2] = Math.cos(theta) * radialDrift + (rand() - 0.5) * 1.35;

    // Subtle per-particle size & luminance variation
    const sRand = rand();
    sizes[i] = 0.72 + Math.pow(sRand, 1.8) * 0.88;
    brightness[i] = 0.62 + rand() * 0.38;
    seeds[i] = rand();

    // Organic dissolve along bottom clavicle edge so there is no abrupt cut
    const rawY = p.y;
    const bottomNoise = (rand() - 0.5) * 0.12;
    edgeFade[i] = smoothstep(-1.31 + bottomNoise, -0.98 + bottomNoise, rawY);
  }

  meshGeo.dispose();

  return {
    homePositions,
    scatterPositions,
    normals,
    sizes,
    brightness,
    seeds,
    edgeFade,
    count: targetCount,
  };
}
