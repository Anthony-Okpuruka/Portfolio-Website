import * as THREE from 'three';

export interface HeadParticleCloudData {
  homePositions: Float32Array;
  scatterPositions: Float32Array;
  normals: Float32Array;
  sizes: Float32Array;
  brightness: Float32Array;
  seeds: Float32Array;
  edgeFade: Float32Array;
  accentBoost: Float32Array;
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

const HEAD_Y_OFFSET = 0.05;
const HEAD_SCALE = 1.02;

/**
 * Classical handsome male head + neck + upper clavicle profile loft.
 * +Y is up, +Z is front (face), +X is subject left (viewer right).
 */
const PROFILE_SLICES: ProfileSlice[] = [
  { v: 0.0, y: 1.22, zCenter: -0.06, rx: 0.002, rzFront: 0.002, rzBack: 0.002 },
  { v: 0.05, y: 1.17, zCenter: -0.05, rx: 0.37, rzFront: 0.42, rzBack: 0.45 },
  { v: 0.11, y: 1.05, zCenter: -0.04, rx: 0.57, rzFront: 0.64, rzBack: 0.71 },
  { v: 0.18, y: 0.87, zCenter: -0.03, rx: 0.67, rzFront: 0.74, rzBack: 0.85 },
  { v: 0.25, y: 0.66, zCenter: -0.02, rx: 0.70, rzFront: 0.77, rzBack: 0.91 },
  { v: 0.33, y: 0.44, zCenter: -0.01, rx: 0.70, rzFront: 0.78, rzBack: 0.92 },
  { v: 0.40, y: 0.24, zCenter: 0.0, rx: 0.68, rzFront: 0.76, rzBack: 0.89 },
  { v: 0.47, y: 0.05, zCenter: 0.02, rx: 0.67, rzFront: 0.76, rzBack: 0.82 },
  { v: 0.54, y: -0.14, zCenter: 0.03, rx: 0.63, rzFront: 0.75, rzBack: 0.67 },
  // Strong masculine jaw body & angular gonion width
  { v: 0.60, y: -0.32, zCenter: 0.05, rx: 0.59, rzFront: 0.73, rzBack: 0.52 },
  { v: 0.66, y: -0.48, zCenter: 0.06, rx: 0.52, rzFront: 0.71, rzBack: 0.45 },
  // Crisp square-tapered chin base
  { v: 0.71, y: -0.62, zCenter: 0.06, rx: 0.39, rzFront: 0.69, rzBack: 0.42 },
  // Sharp submental undercut beneath jawline into anterior throat
  { v: 0.75, y: -0.70, zCenter: -0.09, rx: 0.36, rzFront: 0.40, rzBack: 0.42 },
  // Athletic masculine neck column
  { v: 0.82, y: -0.88, zCenter: -0.12, rx: 0.37, rzFront: 0.40, rzBack: 0.42 },
  { v: 0.89, y: -1.06, zCenter: -0.12, rx: 0.43, rzFront: 0.43, rzBack: 0.45 },
  // Broad upper trapezius & clavicle bust pedestal
  { v: 0.95, y: -1.21, zCenter: -0.09, rx: 0.72, rzFront: 0.49, rzBack: 0.52 },
  { v: 1.0, y: -1.35, zCenter: -0.07, rx: 0.96, rzFront: 0.53, rzBack: 0.56 },
];

function clamp01(x: number): number {
  return x < 0 ? 0 : x > 1 ? 1 : x;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function gaussian(d: number, s: number): number {
  const n = d / s;
  return Math.exp(-(n * n));
}

function gaussian2D(dx: number, dy: number, sx: number, sy: number): number {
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
 * Evaluates a point on the sculpted 3D handsome male head & upper bust surface.
 */
export function evaluateHeadPoint(u: number, v: number, out: THREE.Vector3): void {
  const slice = sampleProfile(v);
  const sinU = Math.sin(u);
  const cosU = Math.cos(u);
  const absU = Math.abs(u);
  const signX = sinU >= 0 ? 1 : -1;

  const frontMask = smoothstep(-0.32, 0.32, cosU);
  const rz = slice.rzBack * (1 - frontMask) + slice.rzFront * frontMask;

  // Architectural planar forming
  const jawBand = smoothstep(0.47, 0.60, v) * (1 - smoothstep(0.70, 0.76, v));
  const foreheadBand = smoothstep(0.14, 0.25, v) * (1 - smoothstep(0.35, 0.44, v));

  const squarePower = 1 - 0.11 * (foreheadBand * 0.7 + jawBand * 1.1) * smoothstep(-0.2, 0.7, cosU);
  const shapedSinU = signX * Math.pow(Math.max(Math.abs(sinU), 1e-5), squarePower);
  const shapedCosU =
    (cosU >= 0 ? 1 : -1) * Math.pow(Math.max(Math.abs(cosU), 1e-5), 1 - 0.05 * foreheadBand);

  const chinTaper =
    1 -
    0.11 * jawBand * smoothstep(0.25, 0.94, cosU) * smoothstep(0.61, 0.72, v);

  const templePlane =
    1 -
    0.085 *
      smoothstep(0.14, 0.30, v) *
      (1 - smoothstep(0.46, 0.56, v)) *
      gaussian(absU - 1.16, 0.32);

  const parietalBoost =
    1 +
    0.045 *
      smoothstep(0.14, 0.28, v) *
      (1 - smoothstep(0.44, 0.56, v)) *
      gaussian(absU - 2.18, 0.52);

  let x = slice.rx * shapedSinU * chinTaper * templePlane * parietalBoost;
  let y = slice.y;
  let z = slice.zCenter + rz * shapedCosU;

  // Crisp upward mandibular angle sweep rising from chin toward gonial corner
  if (v > 0.55 && v < 0.77) {
    const subJawLift =
      smoothstep(0.55, 0.67, v) *
      (1 - smoothstep(0.71, 0.77, v)) *
      smoothstep(0.32, 1.28, absU) *
      (1 - smoothstep(1.52, 2.30, absU));
    y += subJawLift * 0.16;
  }

  // Subtle flat forehead plane & temporal ridge
  if (cosU > 0.15 && v > 0.14 && v < 0.39) {
    const flatForehead =
      foreheadBand * smoothstep(0.22, 0.85, cosU) * gaussian(Math.abs(x), 0.36);
    z += 0.028 * flatForehead;
    const temporalCrest =
      0.022 * foreheadBand * gaussian2D(Math.abs(x) - 0.44, y - 0.56, 0.08, 0.16);
    z += temporalCrest * 0.5;
    x += signX * temporalCrest * 0.8;
  }

  // Sculpted modern short hairline & tapered crown volume
  const hairlineY =
    0.72 -
    0.045 * smoothstep(0.24, 0.44, Math.abs(x)) +
    0.065 * smoothstep(0.44, 0.58, Math.abs(x));
  const sideburnMask =
    smoothstep(0.95, 1.28, absU) *
    (1 - smoothstep(1.42, 1.62, absU)) *
    smoothstep(-0.04, 0.06, y) *
    (1 - smoothstep(0.56, 0.72, y));
  const backHairLineY = -0.36 + 0.22 * smoothstep(2.6, 1.65, absU);
  const topHairMask =
    smoothstep(hairlineY - 0.03, hairlineY + 0.045, y) * smoothstep(-0.15, 0.85, cosU) +
    smoothstep(backHairLineY - 0.04, backHairLineY + 0.08, y) * smoothstep(0.15, -0.45, cosU);
  const crownHair = clamp01(topHairMask);
  if (crownHair > 0.001 || sideburnMask > 0.001) {
    const upperCrownLift = smoothstep(0.48, 0.96, y) * (0.45 + 0.55 * smoothstep(-0.6, 0.7, cosU));
    const taperFade = smoothstep(0.22, 0.78, y) * 0.72 + 0.28;
    const strandSweep =
      Math.sin(x * 18.0 + z * 9.0) * 0.007 + Math.cos(x * 29.0 - y * 14.0) * 0.004;
    const hairThick =
      crownHair * (0.018 + 0.048 * upperCrownLift) * taperFade +
      crownHair * upperCrownLift * strandSweep +
      sideburnMask * 0.011;

    const radLen = Math.hypot(x, Math.max(y - 0.15, 0), z) + 1e-4;
    x += (x / radLen) * hairThick * 0.72;
    y += (Math.max(y - 0.12, 0) / radLen) * hairThick * 1.18;
    z += (z / radLen) * hairThick * 0.82;
  }

  // === FRONTAL FACIAL ANATOMY ===
  const faceMask = smoothstep(0.04, 0.42, cosU);
  if (faceMask > 0.001) {
    const ax = Math.abs(x);

    // 1. Strong Masculine Brow Ridge & Glabella
    const browY = 0.375 + 0.012 * smoothstep(0.14, 0.34, ax) - 0.042 * smoothstep(0.35, 0.52, ax);
    const browRidge =
      0.095 *
      gaussian2D(ax - 0.225, y - browY, 0.20, 0.048) *
      smoothstep(0.03, 0.11, ax);
    const browTail = 0.032 * gaussian2D(ax - 0.41, y - (browY - 0.015), 0.085, 0.04);
    const glabella =
      0.046 * gaussian2D(ax, y - 0.365, 0.075, 0.048) -
      0.034 * gaussian2D(ax, y - 0.295, 0.055, 0.036);

    // 2. Deep-Set Almond Eyes
    const eyeX = 0.238;
    const eyeTilt = (ax - eyeX) * 0.085;
    const eyeY = 0.242 + eyeTilt;
    const orbitHollow = -0.168 * gaussian2D(ax - eyeX, y - (eyeY + 0.012), 0.155, 0.088);
    const innerCanthus = -0.058 * gaussian2D(ax - 0.112, y - 0.232, 0.048, 0.045);
    const eyeballDome = 0.092 * gaussian2D(ax - eyeX, y - eyeY, 0.076, 0.042);

    const lidArch = -0.022 * Math.pow((ax - eyeX) / 0.115, 2);
    const upperLidHood =
      0.048 *
      gaussian2D(ax - eyeX, y - (eyeY + 0.046 + lidArch), 0.105, 0.018) *
      smoothstep(0.10, 0.15, ax);
    const upperLashCrease =
      -0.032 *
      gaussian2D(ax - eyeX, y - (eyeY + 0.026 + lidArch), 0.095, 0.011) *
      smoothstep(0.11, 0.15, ax);
    const lowerLidRim =
      0.026 *
      gaussian2D(ax - eyeX, y - (eyeY - 0.038 - lidArch * 0.5), 0.098, 0.016) *
      smoothstep(0.11, 0.15, ax);
    const tearTrough = -0.028 * gaussian2D(ax - (eyeX - 0.02), y - (eyeY - 0.072), 0.11, 0.024);

    // 3. Chiseled Straight Classical Nose
    const noseSpan = smoothstep(0.315, 0.245, y) * smoothstep(-0.115, -0.048, y);
    const noseRamp = smoothstep(0.285, -0.038, y);
    const bridgeHalfW = 0.045 + 0.024 * Math.pow(noseRamp, 1.5);
    const noseBridge =
      (0.042 + 0.135 * Math.pow(noseRamp, 1.05)) *
      noseSpan *
      Math.exp(-Math.pow(ax / bridgeHalfW, 2.8));
    const noseSideWall =
      (0.028 + 0.044 * noseRamp) *
      noseSpan *
      Math.exp(-Math.pow(ax / (bridgeHalfW + 0.055), 1.8));
    const noseTip = 0.056 * gaussian2D(ax, y - -0.042, 0.054, 0.038);
    const noseWings = 0.058 * gaussian2D(ax - 0.088, y - -0.072, 0.045, 0.032);
    const alarCrease = -0.024 * gaussian2D(ax - 0.128, y - -0.068, 0.024, 0.034);
    const nostrilRecess = -0.048 * gaussian2D(ax - 0.052, y - -0.098, 0.026, 0.018);
    const columella = 0.024 * gaussian2D(ax, y - -0.094, 0.022, 0.024);
    const subnasaleCut = -0.042 * gaussian2D(ax, y - -0.132, 0.092, 0.022);

    // 4. High Sculpted Cheekbones & Hollow Cheeks
    const cheekboneHigh =
      0.098 * gaussian2D(ax - 0.405, y - 0.095, 0.155, 0.082) +
      0.052 * gaussian2D(ax - 0.555, y - 0.135, 0.135, 0.072);
    const cheekHollow = -0.078 * gaussian2D(ax - 0.395, y - -0.195, 0.135, 0.125);
    const nasolabial = -0.018 * gaussian2D(ax - 0.21, y - -0.15, 0.042, 0.085);

    // 5. Lips, Philtrum & Rickett E-line Balance
    const muzzleArch = 0.056 * gaussian2D(ax, y - -0.265, 0.225, 0.135);
    const philtrumDimple = -0.028 * gaussian2D(ax, y - -0.172, 0.028, 0.036);
    const philtrumRidges = 0.018 * gaussian2D(ax - 0.042, y - -0.178, 0.022, 0.034);

    const cupidDip = -0.014 * Math.exp(-Math.pow(ax / 0.045, 2));
    const cupidPeak = 0.013 * Math.exp(-Math.pow((ax - 0.068) / 0.042, 2));
    const upperLipCenterY = -0.226 + cupidDip + cupidPeak - 0.026 * smoothstep(0.11, 0.22, ax);
    const upperLip =
      0.098 *
      gaussian2D(ax, y - upperLipCenterY, 0.156, 0.027) *
      (1 - 0.34 * smoothstep(0.15, 0.225, ax));

    const mouthCurveY =
      -0.265 +
      0.008 * Math.exp(-Math.pow(ax / 0.06, 2)) +
      0.006 * smoothstep(0.16, 0.23, ax);
    const mouthLine = -0.062 * gaussian2D(ax, y - mouthCurveY, 0.178, 0.013);
    const mouthCorner = -0.036 * gaussian2D(ax - 0.205, y - (mouthCurveY - 0.002), 0.036, 0.026);

    const lowerLip =
      0.082 *
      gaussian2D(ax, y - -0.31, 0.136, 0.03) *
      (1 - 0.24 * smoothstep(0.12, 0.19, ax));

    const mentolabial = -0.066 * gaussian2D(ax, y - -0.41, 0.148, 0.038);

    // 6. Chiseled Square Masculine Chin
    const chinCenter = 0.126 * gaussian2D(ax, y - -0.54, 0.158, 0.082);
    const chinCorners = 0.056 * gaussian2D(ax - 0.128, y - -0.545, 0.074, 0.064);
    const chinCleftHint = -0.012 * gaussian2D(ax, y - -0.555, 0.022, 0.045);

    const zDelta =
      browRidge +
      browTail +
      glabella +
      orbitHollow +
      innerCanthus +
      eyeballDome +
      upperLidHood +
      upperLashCrease +
      lowerLidRim +
      tearTrough +
      noseBridge +
      noseSideWall +
      noseTip +
      noseWings +
      alarCrease +
      nostrilRecess +
      columella +
      subnasaleCut +
      cheekboneHigh * 0.56 +
      cheekHollow * 0.44 +
      nasolabial +
      muzzleArch +
      philtrumDimple +
      philtrumRidges +
      upperLip +
      mouthLine +
      mouthCorner +
      lowerLip +
      mentolabial +
      chinCenter +
      chinCorners +
      chinCleftHint;

    z += zDelta * faceMask;

    const jawAngleGonion = 0.078 * gaussian2D(absU - 1.15, y - -0.36, 0.22, 0.095);
    const jawRidgeLine =
      0.042 *
      gaussian2D(absU - 0.72, y - (-0.54 + (absU - 0.4) * 0.22), 0.34, 0.055) *
      smoothstep(0.28, 0.65, absU);
    x +=
      signX *
      (cheekboneHigh * 0.64 + cheekHollow * 0.56 + jawAngleGonion + jawRidgeLine) *
      smoothstep(0.10, 0.50, Math.abs(sinU));

    y -= 0.032 * gaussian2D(ax, y - -0.565, 0.145, 0.075) * faceMask;
  }

  // Ears kept sleekly tucked inside the over-ear headphone cushions
  const earU = absU - 1.67;
  if (Math.abs(earU) < 0.38 && y > -0.18 && y < 0.34) {
    const earSign = u >= 0 ? 1 : -1;
    const earShape = gaussian2D(earU, y - 0.08, 0.125, 0.16);
    x += earSign * 0.045 * earShape;
    z -= earShape * 0.03;
  }

  // Occipital crest & nape curve
  if (cosU < -0.15) {
    const backMask = smoothstep(-0.15, -0.55, cosU);
    const occiputRidge = 0.036 * gaussian2D(Math.PI - absU, y - 0.04, 0.52, 0.17);
    const napeHollow = -0.056 * gaussian2D(Math.PI - absU, y - -0.54, 0.30, 0.16);
    z -= (occiputRidge + napeHollow) * backMask;
  }

  // Athletic neck, SCM tendons & clavicles
  if (v > 0.73) {
    const neckMask = smoothstep(0.73, 0.81, v);
    const scmTargetU = 0.19 + 1.35 * smoothstep(-1.18, -0.68, y);
    const scmRidge =
      0.042 *
      neckMask *
      gaussian(absU - scmTargetU, 0.19) *
      smoothstep(-1.26, -1.04, y) *
      (1 - smoothstep(-0.74, -0.62, y));
    x += signX * scmRidge * Math.abs(sinU);
    z += scmRidge * Math.max(0, cosU);

    const adamsApple =
      0.028 * gaussian2D(x, y - -0.86, 0.068, 0.052) * smoothstep(0.45, 0.92, cosU);
    z += adamsApple;

    const sternalNotch =
      -0.052 * gaussian2D(x, y - -1.18, 0.105, 0.062) * smoothstep(0.3, 0.85, cosU);
    z += sternalNotch;

    const clavicle =
      0.044 *
      gaussian2D(Math.abs(x) - 0.44, y - -1.21, 0.28, 0.048) *
      smoothstep(0.15, 0.75, cosU);
    z += clavicle;
  }

  out.set(x, y, z);
}

/**
 * Evaluates whether a frontal face point lies behind the tinted designer shades lenses.
 */
function shadesLensCoverage(ax: number, y: number): number {
  const dx = (ax - 0.255) / 0.178;
  const dy = (y - 0.242) / 0.092;
  // Super-ellipse lens mask (sleek rectangular-navigator profile)
  const metric = Math.pow(Math.abs(dx), 3.4) + Math.pow(Math.abs(dy), 3.0);
  return 1 - smoothstep(0.86, 1.06, metric);
}

/**
 * Evaluates sculptural feature contrast & density emphasis for a 3D head surface point.
 */
function evaluateFacialFeatures(
  x: number,
  y: number,
  z: number,
  nx: number,
  ny: number,
  nz: number,
): { tone: number; densityBoost: number; sizeMult: number } {
  let tone = 0.86;
  let densityBoost = 1.0;
  let sizeMult = 1.0;

  const ax = Math.abs(x);
  const frontFactor = smoothstep(0.08, 0.42, z);

  // 1. Hair & hairline contrast
  const hairlineY =
    0.72 -
    0.045 * smoothstep(0.24, 0.44, ax) +
    0.065 * smoothstep(0.44, 0.58, ax);
  const inFrontHair = smoothstep(hairlineY - 0.015, hairlineY + 0.035, y) * smoothstep(-0.1, 0.5, z);
  const inBackHair = smoothstep(-0.32, -0.18, y) * smoothstep(0.12, -0.32, z);
  const hairZone = clamp01(inFrontHair + inBackHair);
  if (hairZone > 0.02) {
    const hairEdge = gaussian(y - hairlineY, 0.024) * frontFactor;
    const sheen = 0.5 + 0.5 * Math.sin(x * 22.0 + z * 11.0);
    tone = tone * (1 - hairZone * 0.24) + hairZone * sheen * 0.14 + hairEdge * 0.16;
    densityBoost += hairEdge * 1.1 + hairZone * 0.18;
  }

  // Subtle dimming inside the ear area covered by the headphone cups so the cups pop cleanly
  const earCover =
    smoothstep(0.55, 0.66, ax) *
    gaussian2D(y - 0.08, z - -0.095, 0.26, 0.20);
  if (earCover > 0.05) {
    tone *= 1 - earCover * 0.55;
    densityBoost *= 1 - earCover * 0.5;
  }

  if (frontFactor > 0.01) {
    if (y > -0.66 && y < 0.68 && ax < 0.62) {
      densityBoost *= 1.5;
    }

    // 2. Eyebrows (sitting cleanly just above the top rim of the shades!)
    const browY = 0.375 + 0.012 * smoothstep(0.14, 0.34, ax) - 0.042 * smoothstep(0.35, 0.52, ax);
    const browMask =
      gaussian2D(ax - 0.235, y - (browY - 0.008), 0.155, 0.024) * smoothstep(0.055, 0.115, ax);
    if (browMask > 0.05) {
      tone += browMask * 0.28 * frontFactor;
      densityBoost += browMask * 1.6;
      sizeMult *= 1 - browMask * 0.12;
    }

    // 3. Eyes (kept defined underneath, softly tinted behind the smoked shades lenses)
    const eyeX = 0.238;
    const eyeTilt = (ax - eyeX) * 0.085;
    const eyeY = 0.242 + eyeTilt;
    const dxEye = ax - eyeX;
    const dyEye = y - eyeY;

    const socketShadow = gaussian2D(dxEye, dyEye - 0.015, 0.145, 0.082);
    tone -= socketShadow * 0.2 * frontFactor;

    const behindLens = shadesLensCoverage(ax, y) * frontFactor;
    if (behindLens > 0.02) {
      // Smoked lens tint: subtly reveals eye contours behind without clashing with frame/glint
      tone *= 1 - behindLens * 0.54;
      densityBoost *= 1 - behindLens * 0.32;
    }

    // 4. Nose bridge highlight, tip facet & crisp nostril shadow
    const noseBridgeLine =
      gaussian(ax, 0.034) * smoothstep(0.28, 0.20, y) * smoothstep(-0.08, -0.01, y);
    const noseTipGlint = gaussian2D(ax, y - -0.042, 0.042, 0.032);
    const nostrilDark = gaussian2D(ax - 0.052, y - -0.098, 0.028, 0.018);
    tone += (noseBridgeLine * 0.26 + noseTipGlint * 0.24 - nostrilDark * 0.48) * frontFactor;
    densityBoost += (noseBridgeLine + noseTipGlint + nostrilDark) * 1.45;

    // 5. Lips: crisp vermilion highlight & deep dark mouth parting line
    const cupidDip = -0.014 * Math.exp(-Math.pow(ax / 0.045, 2));
    const cupidPeak = 0.013 * Math.exp(-Math.pow((ax - 0.068) / 0.042, 2));
    const upperLipY = -0.226 + cupidDip + cupidPeak - 0.026 * smoothstep(0.11, 0.22, ax);
    const mouthLineY =
      -0.265 +
      0.008 * Math.exp(-Math.pow(ax / 0.06, 2)) +
      0.006 * smoothstep(0.16, 0.23, ax);

    const upperLipHighlight = gaussian2D(ax, y - upperLipY, 0.145, 0.019);
    const mouthPartShadow = gaussian2D(ax, y - mouthLineY, 0.172, 0.012);
    const lowerLipHighlight = gaussian2D(ax, y - -0.31, 0.125, 0.022);

    tone +=
      (upperLipHighlight * 0.25 + lowerLipHighlight * 0.27 - mouthPartShadow * 0.52) * frontFactor;
    densityBoost += (upperLipHighlight + mouthPartShadow + lowerLipHighlight) * 1.8;
    sizeMult *= 1 - (upperLipHighlight + lowerLipHighlight) * 0.12;

    // 6. High cheekbone & chiseled chin highlight vs sub-malar shadow
    const cheekHighlight = gaussian2D(ax - 0.405, y - 0.095, 0.13, 0.065);
    const cheekShadow = gaussian2D(ax - 0.395, y - -0.195, 0.12, 0.105);
    const chinHighlight = gaussian2D(ax, y - -0.535, 0.125, 0.06);
    tone += (cheekHighlight * 0.2 + chinHighlight * 0.18 - cheekShadow * 0.14) * frontFactor;
  }

  // 7. Crisp jawline rim & submental shadow
  const underChinShadow =
    smoothstep(-0.56, -0.71, y) * smoothstep(-0.84, -0.72, y) * smoothstep(-0.2, 0.55, z);
  const downwardNormal = clamp01(-ny);
  tone -= underChinShadow * downwardNormal * 0.32;

  const jawEdge =
    gaussian(y - (-0.61 + smoothstep(0.18, 0.58, ax) * 0.24), 0.042) *
    smoothstep(-0.1, 0.45, z) *
    smoothstep(0.0, 0.55, Math.abs(nx) + Math.max(nz, 0) * 0.5);
  tone += jawEdge * 0.2;
  densityBoost += jawEdge * 0.95;

  return {
    tone: Math.max(0.22, Math.min(1.38, tone)),
    densityBoost,
    sizeMult: Math.max(0.68, Math.min(1.12, sizeMult)),
  };
}

/**
 * Generates a lightweight decimated proxy geometry covering the sculpted head +
 * headphones envelope so cursor contact triggers scatter smoothly across the whole silhouette.
 */
export function generateHeadProxyGeometry(): THREE.BufferGeometry {
  const uSegs = 40;
  const vSegs = 32;
  const cols = uSegs + 1;
  const rows = vSegs + 1;
  const positions = new Float32Array(cols * rows * 3);
  const tmp = new THREE.Vector3();

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    for (let iu = 0; iu <= uSegs; iu++) {
      const u = (iu / uSegs) * Math.PI * 2 - Math.PI;
      evaluateHeadPoint(u, v, tmp);

      // Subtle lateral & crown padding in proxy so touching the ear cups or headband triggers scatter too
      const ax = Math.abs(tmp.x);
      if (ax > 0.52 && tmp.y > -0.25 && tmp.y < 0.45) {
        tmp.x += Math.sign(tmp.x) * 0.19;
      }
      if (tmp.y > 1.02) {
        tmp.y += 0.1;
      }

      const idx = (iv * cols + iu) * 3;
      positions[idx] = tmp.x * HEAD_SCALE;
      positions[idx + 1] = (tmp.y + HEAD_Y_OFFSET) * HEAD_SCALE;
      positions[idx + 2] = tmp.z * HEAD_SCALE;
    }
  }

  const indices = new Uint16Array(uSegs * vSegs * 6);
  let ptr = 0;
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * cols + iu;
      const b = a + 1;
      const c = a + cols;
      const d = c + 1;
      indices[ptr++] = a;
      indices[ptr++] = c;
      indices[ptr++] = b;
      indices[ptr++] = b;
      indices[ptr++] = c;
      indices[ptr++] = d;
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setIndex(new THREE.BufferAttribute(indices, 1));
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Deterministic fast PRNG (Mulberry32) for identical balanced distribution across loads.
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
 * Helper to write a single particle in raw head coordinates into the target buffers.
 */
function writeParticle(
  idx: number,
  rawX: number,
  rawY: number,
  rawZ: number,
  nx: number,
  ny: number,
  nz: number,
  size: number,
  lum: number,
  fade: number,
  accent: number,
  rand: () => number,
  homePositions: Float32Array,
  scatterPositions: Float32Array,
  normals: Float32Array,
  sizes: Float32Array,
  brightness: Float32Array,
  seeds: Float32Array,
  edgeFade: Float32Array,
  accentBoost: Float32Array,
): void {
  const nLen = Math.hypot(nx, ny, nz) || 1;
  const nnx = nx / nLen;
  const nny = ny / nLen;
  const nnz = nz / nLen;

  const hx = rawX * HEAD_SCALE;
  const hy = (rawY + HEAD_Y_OFFSET) * HEAD_SCALE;
  const hz = rawZ * HEAD_SCALE;

  const i3 = idx * 3;
  homePositions[i3] = hx;
  homePositions[i3 + 1] = hy;
  homePositions[i3 + 2] = hz;

  normals[i3] = nnx;
  normals[i3 + 1] = nny;
  normals[i3 + 2] = nnz;

  const theta = Math.atan2(hx, hz) + (rand() - 0.5) * 0.9;
  const expand = 1.65 + rand() * 1.45;
  const radialDrift = Math.hypot(hx, hz) * expand + (0.35 + rand() * 0.75);
  scatterPositions[i3] = Math.sin(theta) * radialDrift;
  scatterPositions[i3 + 1] = hy * (1.15 + rand() * 0.45) + (rand() - 0.5) * 0.65;
  scatterPositions[i3 + 2] = Math.cos(theta) * radialDrift + (rand() - 0.5) * 1.35;

  sizes[idx] = size;
  brightness[idx] = lum;
  seeds[idx] = rand();
  edgeFade[idx] = fade;
  accentBoost[idx] = accent;
}

/**
 * Generates sleek modern over-ear studio headphones (arching headband, tapered sliders/yokes,
 * plush oval cushions, and chamfered metallic outer ear shells with minimalist accent ring)
 * constructed 100% from fine 3D particles.
 */
function sampleStudioHeadphones(
  startIdx: number,
  count: number,
  rand: () => number,
  homePositions: Float32Array,
  scatterPositions: Float32Array,
  normals: Float32Array,
  sizes: Float32Array,
  brightness: Float32Array,
  seeds: Float32Array,
  edgeFade: Float32Array,
  accentBoost: Float32Array,
): number {
  let cursor = startIdx;
  const endIdx = startIdx + count;

  const headbandCount = Math.floor(count * 0.34);
  const yokeCount = Math.floor(count * 0.12);
  const cupCushionCount = Math.floor(count * 0.24);
  const cupShellCount = count - headbandCount - yokeCount - cupCushionCount;

  // 1. Sleek Arching Studio Headband sweeping cleanly over the hair crown
  for (let i = 0; i < headbandCount && cursor < endIdx; i++) {
    // theta in [-1.52, +1.52], 0 = top center crown, +-1.52 = above ear cups
    const u = (rand() - 0.5) * 2;
    const theta = u * 1.52;
    const sinT = Math.sin(theta);
    const cosT = Math.cos(theta);

    // Super-elliptical sleek studio arch closely following the skull with clean clearance
    const signT = sinT >= 0 ? 1 : -1;
    const archX = signT * Math.pow(Math.abs(sinT), 0.86) * 0.845;
    const archY = 0.44 + Math.pow(Math.max(cosT, 0), 0.92) * 0.91;
    const archZ = -0.095 + Math.pow(Math.max(cosT, 0), 1.3) * 0.045;

    // Outward radial normal in XY plane
    const radX = sinT;
    const radY = cosT;
    const radLen = Math.hypot(radX, radY) || 1;
    const outX = radX / radLen;
    const outY = radY / radLen;

    // Band cross-section: rounded rectangular strap (depth along Z, thickness radially)
    const bandHalfDepth = 0.095 * (0.72 + 0.28 * cosT); // slightly wider at crown, sleek taper at sides
    const bandHalfThick = 0.036;
    const phi = rand() * Math.PI * 2;
    const cPhi = Math.cos(phi);
    const sPhi = Math.sin(phi);
    // Super-ellipse strap cross-section
    const localR = Math.sign(cPhi) * Math.pow(Math.abs(cPhi), 0.65) * bandHalfThick;
    const localZ = Math.sign(sPhi) * Math.pow(Math.abs(sPhi), 0.65) * bandHalfDepth;

    const px = archX + outX * localR;
    const py = archY + outY * localR;
    const pz = archZ + localZ;

    const nx = outX * cPhi;
    const ny = outY * cPhi;
    const nz = sPhi;

    // Bright chamfered outer edges along the headband; subtly softer inner cushion
    const isOuterEdge = cPhi > 0.3 && Math.abs(sPhi) > 0.65;
    const lum = isOuterEdge
      ? 1.18 + rand() * 0.18
      : cPhi > 0
        ? 0.92 + rand() * 0.2
        : 0.56 + rand() * 0.16;
    const accent = isOuterEdge ? 0.22 : 0.0;
    const size = isOuterEdge ? 0.84 + rand() * 0.34 : 0.72 + rand() * 0.42;

    writeParticle(
      cursor++,
      px,
      py,
      pz,
      nx,
      ny,
      nz,
      size,
      lum,
      1.0,
      accent,
      rand,
      homePositions,
      scatterPositions,
      normals,
      sizes,
      brightness,
      seeds,
      edgeFade,
      accentBoost,
    );
  }

  // 2. Twin Sleek Metallic Slider Stems & Yoke Forks joining headband to ear cups
  for (let i = 0; i < yokeCount && cursor < endIdx; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const t = rand();
    const isFork = t > 0.45;

    let cx: number;
    let cy: number;
    let cz: number;
    const tubeR = 0.022;

    if (!isFork) {
      // Sleek tapered metallic stem descending from headband end
      const st = t / 0.45;
      cx = side * (0.842 + st * 0.032);
      cy = 0.47 - st * 0.16;
      cz = -0.095;
    } else {
      // Twin curved fork arms wrapping front & back of the outer cup hinge
      const ft = (t - 0.45) / 0.55;
      const armSign = rand() > 0.5 ? 1 : -1;
      cx = side * (0.874 + Math.sin(ft * Math.PI * 0.5) * 0.03);
      cy = 0.31 - ft * 0.23;
      cz = -0.095 + armSign * Math.sin(ft * Math.PI * 0.55) * 0.165;
    }

    const ang = rand() * Math.PI * 2;
    const px = cx + Math.cos(ang) * tubeR * 0.8;
    const py = cy + Math.sin(ang) * tubeR * 0.45;
    const pz = cz + Math.sin(ang) * tubeR;

    writeParticle(
      cursor++,
      px,
      py,
      pz,
      side * 0.6 + Math.cos(ang) * 0.5,
      0.15,
      Math.sin(ang) * 0.65,
      0.78 + rand() * 0.32,
      1.08 + rand() * 0.24,
      1.0,
      0.14,
      rand,
      homePositions,
      scatterPositions,
      normals,
      sizes,
      brightness,
      seeds,
      edgeFade,
      accentBoost,
    );
  }

  // 3. Plush Over-Ear Cushions (Left & Right) snugly framing both ears
  const cupY = 0.08;
  const cupZ = -0.095;
  const cupRy = 0.275;
  const cupRz = 0.205;

  for (let i = 0; i < cupCushionCount && cursor < endIdx; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const theta = rand() * Math.PI * 2; // around the oval ear pad
    const phi = rand() * Math.PI * 2; // around the plush torus tube

    // Stadium-oval pad contour
    const cT = Math.cos(theta);
    const sT = Math.sin(theta);
    const ovalY = Math.sign(sT) * Math.pow(Math.abs(sT), 0.85) * cupRy;
    const ovalZ = Math.sign(cT) * Math.pow(Math.abs(cT), 0.85) * cupRz;

    const tubeRad = 0.068;
    const tubeOutX = Math.cos(phi) * 0.056;
    const tubeRadYZ = Math.sin(phi) * tubeRad;

    const dirLen = Math.hypot(ovalY / cupRy, ovalZ / cupRz) || 1;
    const dirY = (ovalY / cupRy) / dirLen;
    const dirZ = (ovalZ / cupRz) / dirLen;

    const baseX = side * 0.725 - (ovalY / cupRy) * side * 0.025;
    const px = baseX + side * tubeOutX;
    const py = cupY + ovalY + dirY * tubeRadYZ;
    const pz = cupZ + ovalZ + dirZ * tubeRadYZ;

    const nx = side * Math.cos(phi);
    const ny = dirY * Math.sin(phi);
    const nz = dirZ * Math.sin(phi);

    // Soft matte leather-cushion contrast (darker graphite-silver so metallic shell pops)
    const lum = 0.64 + rand() * 0.24;

    writeParticle(
      cursor++,
      px,
      py,
      pz,
      nx,
      ny,
      nz,
      0.7 + rand() * 0.42,
      lum,
      1.0,
      0.0,
      rand,
      homePositions,
      scatterPositions,
      normals,
      sizes,
      brightness,
      seeds,
      edgeFade,
      accentBoost,
    );
  }

  // 4. Sleek Chamfered Metallic Outer Ear Cup Shells + Minimalist Concentric Accent Ring
  for (let i = 0; i < cupShellCount && cursor < endIdx; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const role = rand();

    let px: number;
    let py: number;
    let pz: number;
    let nx: number;
    let ny: number;
    let nz: number;
    let lum: number;
    let accent = 0.0;
    let size = 0.76 + rand() * 0.38;

    if (role < 0.28) {
      // Crisp signature luminous accent ring inset on the outer acoustic face
      const theta = rand() * Math.PI * 2;
      const ringRy = 0.165 + (rand() - 0.5) * 0.012;
      const ringRz = 0.125 + (rand() - 0.5) * 0.012;
      const cT = Math.cos(theta);
      const sT = Math.sin(theta);
      const localY = Math.sign(sT) * Math.pow(Math.abs(sT), 0.88) * ringRy;
      const localZ = Math.sign(cT) * Math.pow(Math.abs(cT), 0.88) * ringRz;
      px = side * 0.902 - (localY / cupRy) * side * 0.02;
      py = cupY + localY;
      pz = cupZ + localZ;
      nx = side * 0.96;
      ny = sT * 0.22;
      nz = cT * 0.22;
      lum = 1.24 + rand() * 0.16;
      accent = 0.55;
      size = 0.86 + rand() * 0.3;
    } else if (role < 0.62) {
      // Chamfered outer perimeter bezel wall of the ear cup
      const theta = rand() * Math.PI * 2;
      const depthT = rand();
      const bevelScale = 1.0 - Math.pow(depthT, 1.8) * 0.14;
      const cT = Math.cos(theta);
      const sT = Math.sin(theta);
      const localY = Math.sign(sT) * Math.pow(Math.abs(sT), 0.84) * (cupRy * 0.94 * bevelScale);
      const localZ = Math.sign(cT) * Math.pow(Math.abs(cT), 0.84) * (cupRz * 0.94 * bevelScale);

      px = side * (0.775 + depthT * 0.12) - (localY / cupRy) * side * 0.022;
      py = cupY + localY;
      pz = cupZ + localZ;
      nx = side * (0.35 + depthT * 0.55);
      ny = sT * 0.72;
      nz = cT * 0.72;
      const rimHighlight = smoothstep(0.72, 1.0, depthT);
      lum = 0.88 + rimHighlight * 0.34 + rand() * 0.14;
      accent = rimHighlight * 0.2;
    } else {
      // Smooth brushed-aluminum domed outer faceplate
      const r = Math.sqrt(rand());
      const theta = rand() * Math.PI * 2;
      const cT = Math.cos(theta);
      const sT = Math.sin(theta);
      const localY = Math.sign(sT) * Math.pow(Math.abs(sT), 0.86) * (cupRy * 0.82 * r);
      const localZ = Math.sign(cT) * Math.pow(Math.abs(cT), 0.86) * (cupRz * 0.82 * r);
      const dome = (1 - r * r) * 0.028;

      px = side * (0.882 + dome) - (localY / cupRy) * side * 0.02;
      py = cupY + localY;
      pz = cupZ + localZ;
      nx = side * 0.96;
      ny = sT * r * 0.25;
      nz = cT * r * 0.25;
      lum = 0.86 + (1 - r * 0.35) * 0.2 + rand() * 0.15;
    }

    writeParticle(
      cursor++,
      px,
      py,
      pz,
      nx,
      ny,
      nz,
      size,
      lum,
      1.0,
      accent,
      rand,
      homePositions,
      scatterPositions,
      normals,
      sizes,
      brightness,
      seeds,
      edgeFade,
      accentBoost,
    );
  }

  return cursor;
}

/**
 * Generates sleek minimalist architectural designer sunglasses (crisp geometric frames,
 * double brow-bar nose bridge, tinted smoked lenses with diagonal studio glint, and
 * sculpted side temples sweeping neatly into the headphone cushions) made 100% from dots.
 */
function sampleDesignerShades(
  startIdx: number,
  count: number,
  rand: () => number,
  homePositions: Float32Array,
  scatterPositions: Float32Array,
  normals: Float32Array,
  sizes: Float32Array,
  brightness: Float32Array,
  seeds: Float32Array,
  edgeFade: Float32Array,
  accentBoost: Float32Array,
): number {
  let cursor = startIdx;
  const endIdx = startIdx + count;

  const frameRimCount = Math.floor(count * 0.44);
  const bridgeCount = Math.floor(count * 0.10);
  const templeCount = Math.floor(count * 0.22);
  const lensCount = count - frameRimCount - bridgeCount - templeCount;

  // Sleek wraparound curve closely hugging the facial brow/cheekbone plane
  const zWrap = (x: number): number => 0.892 - 0.52 * x * x;

  const lensCenterX = 0.255;
  const lensCenterY = 0.242;
  const lensHalfW = 0.178;
  const lensHalfH = 0.092;

  // Helper returning point on the sleek super-elliptical masculine lens contour
  const evalLensContour = (theta: number, side: number): { x: number; y: number; z: number } => {
    const cT = Math.cos(theta);
    const sT = Math.sin(theta);
    // Slightly sharper straight top bar, subtle classic taper toward lower inner nose edge
    const expX = sT > 0 ? 0.58 : 0.68;
    const expY = sT > 0 ? 0.56 : 0.72;
    let lx = Math.sign(cT) * Math.pow(Math.abs(cT), expX) * lensHalfW;
    let ly = Math.sign(sT) * Math.pow(Math.abs(sT), expY) * lensHalfH;
    // Slight angular brow-line tilt (outer top corner slightly crisp & elevated)
    if (sT > 0) {
      ly += (lx * side) * 0.035;
    }
    const px = side * lensCenterX + lx;
    const py = lensCenterY + ly;
    const pz = zWrap(px);
    return { x: px, y: py, z: pz };
  };

  // 1. Crisp Geometric Frame Rims (Left & Right)
  for (let i = 0; i < frameRimCount && cursor < endIdx; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const theta = rand() * Math.PI * 2;
    const base = evalLensContour(theta, side);

    // Slightly bolder architectural top brow-rim, crisp slim lower rim
    const isTopBar = Math.sin(theta) > 0.25;
    const rimThick = isTopBar ? 0.017 : 0.011;
    const crossAng = rand() * Math.PI * 2;
    const rimDepth = 0.014;

    const outY = Math.sin(theta);
    const outX = Math.cos(theta);
    const px = base.x + outX * (Math.cos(crossAng) * rimThick * 0.65);
    const py = base.y + outY * (Math.cos(crossAng) * rimThick);
    const pz = base.z + Math.sin(crossAng) * rimDepth;

    const nx = outX * 0.32;
    const ny = outY * 0.35;
    const nz = 0.88;

    writeParticle(
      cursor++,
      px,
      py,
      pz,
      nx,
      ny,
      nz,
      isTopBar ? 0.84 + rand() * 0.28 : 0.72 + rand() * 0.26,
      1.22 + rand() * 0.18,
      1.0,
      isTopBar ? 0.16 : 0.08,
      rand,
      homePositions,
      scatterPositions,
      normals,
      sizes,
      brightness,
      seeds,
      edgeFade,
      accentBoost,
    );
  }

  // 2. Architectural Double Nose Bridge (Sleek top brow bar + curved lower nasal bridge)
  for (let i = 0; i < bridgeCount && cursor < endIdx; i++) {
    const isUpperBar = i % 2 === 0;
    const t = (rand() - 0.5) * 2; // [-1, 1]
    const px = t * 0.088;
    const arch = (1 - t * t) * (isUpperBar ? 0.008 : 0.016);
    const py = (isUpperBar ? 0.326 : 0.272) + arch + (rand() - 0.5) * 0.01;
    const pz = zWrap(px) + (isUpperBar ? 0.004 : -0.004) + (rand() - 0.5) * 0.012;

    writeParticle(
      cursor++,
      px,
      py,
      pz,
      0,
      0.2,
      0.98,
      0.76 + rand() * 0.28,
      1.22 + rand() * 0.16,
      1.0,
      0.16,
      rand,
      homePositions,
      scatterPositions,
      normals,
      sizes,
      brightness,
      seeds,
      edgeFade,
      accentBoost,
    );
  }

  // 3. Sleek Side Temples (Arms) sweeping from outer hinges neatly back to ear cushions
  for (let i = 0; i < templeCount && cursor < endIdx; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const t = rand(); // 0 = front outer hinge, 1 = tucked neatly at ear cushion edge
    // Smooth outward-then-flush curve hugging the temporal plane
    const xStart = side * 0.438;
    const xEnd = side * 0.678;
    const px = xStart + (xEnd - xStart) * Math.pow(t, 0.72);
    const py = 0.292 - t * 0.045 + (rand() - 0.5) * 0.015;
    const pz = 0.79 - t * 0.82;

    writeParticle(
      cursor++,
      px,
      py,
      pz,
      side * 0.92,
      0.15,
      0.25,
      0.74 + rand() * 0.28,
      1.12 + rand() * 0.2,
      1.0,
      0.1,
      rand,
      homePositions,
      scatterPositions,
      normals,
      sizes,
      brightness,
      seeds,
      edgeFade,
      accentBoost,
    );
  }

  // 4. Tinted Reflective Lenses with Crisp Diagonal Studio Sheen
  for (let i = 0; i < lensCount && cursor < endIdx; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    // Uniform area sampling inside lens contour
    const r = Math.sqrt(rand()) * 0.95;
    const theta = rand() * Math.PI * 2;
    const edge = evalLensContour(theta, side);
    const px = side * lensCenterX + (edge.x - side * lensCenterX) * r;
    const py = lensCenterY + (edge.y - lensCenterY) * r;
    const pz = zWrap(px) - 0.004;

    // Diagonal studio reflection bands sweeping crisply across both lenses
    const localU = (px - side * lensCenterX) / lensHalfW;
    const localV = (py - lensCenterY) / lensHalfH;
    const diagCoord = localU * 0.78 - localV * 0.62;
    const glintMain = gaussian(diagCoord + 0.24, 0.14);
    const glintThin = gaussian(diagCoord - 0.26, 0.055);
    const glint = clamp01(glintMain * 0.85 + glintThin * 0.65);

    // Smoked dark lens base with crisp silver-blue studio reflection streak
    const lum = 0.34 + glint * 0.92 + rand() * 0.08;
    const accent = glint * 0.52 + 0.08;
    const size = 0.64 + glint * 0.34 + rand() * 0.18;

    writeParticle(
      cursor++,
      px,
      py,
      pz,
      side * 0.18,
      0.08,
      0.98,
      size,
      lum,
      1.0,
      accent,
      rand,
      homePositions,
      scatterPositions,
      normals,
      sizes,
      brightness,
      seeds,
      edgeFade,
      accentBoost,
    );
  }

  return cursor;
}

/**
 * Builds the high-resolution procedural 3D male head + studio headphones + designer shades
 * point cloud with outward normals, anatomical contrast, and organic initial dispersion.
 */
export function generateHeadParticleCloud(targetCount: number): HeadParticleCloudData {
  const headphoneCount = Math.floor(targetCount * 0.15);
  const shadesCount = Math.floor(targetCount * 0.085);
  const headCount = targetCount - headphoneCount - shadesCount;

  const uSegs = 224;
  const vSegs = 184;
  const cols = uSegs + 1;
  const rows = vSegs + 1;
  const vertCount = cols * rows;

  const meshPositions = new Float32Array(vertCount * 3);
  const tmp = new THREE.Vector3();

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    for (let iu = 0; iu <= uSegs; iu++) {
      const u = (iu / uSegs) * Math.PI * 2 - Math.PI;
      evaluateHeadPoint(u, v, tmp);
      const idx = (iv * cols + iu) * 3;
      meshPositions[idx] = tmp.x;
      meshPositions[idx + 1] = tmp.y;
      meshPositions[idx + 2] = tmp.z;
    }
  }

  const triCount = uSegs * vSegs * 2;
  const indices = new Uint32Array(triCount * 3);
  let ptr = 0;
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * cols + iu;
      const b = a + 1;
      const c = a + cols;
      const d = c + 1;
      // Outward-facing winding
      indices[ptr++] = a;
      indices[ptr++] = c;
      indices[ptr++] = b;
      indices[ptr++] = b;
      indices[ptr++] = c;
      indices[ptr++] = d;
    }
  }

  const meshGeo = new THREE.BufferGeometry();
  meshGeo.setAttribute('position', new THREE.BufferAttribute(meshPositions, 3));
  meshGeo.setIndex(new THREE.BufferAttribute(indices, 1));
  meshGeo.computeVertexNormals();

  const meshNormals = meshGeo.attributes.normal.array as Float32Array;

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

    const cx = (vA.x + vB.x + vC.x) / 3;
    const cy = (vA.y + vB.y + vC.y) / 3;
    const cz = (vA.z + vB.z + vC.z) / 3;

    const nx = (meshNormals[i0] + meshNormals[i1] + meshNormals[i2]) / 3;
    const ny = (meshNormals[i0 + 1] + meshNormals[i1 + 1] + meshNormals[i2 + 1]) / 3;
    const nz = (meshNormals[i0 + 2] + meshNormals[i1 + 2] + meshNormals[i2 + 2]) / 3;

    const dn01 =
      Math.abs(meshNormals[i0] - meshNormals[i1]) +
      Math.abs(meshNormals[i0 + 1] - meshNormals[i1 + 1]) +
      Math.abs(meshNormals[i0 + 2] - meshNormals[i1 + 2]);
    const dn02 =
      Math.abs(meshNormals[i0] - meshNormals[i2]) +
      Math.abs(meshNormals[i0 + 1] - meshNormals[i2 + 1]) +
      Math.abs(meshNormals[i0 + 2] - meshNormals[i2 + 2]);
    const curvatureBoost = 1 + Math.min((dn01 + dn02) * 2.2, 1.45);

    const feature = evaluateFacialFeatures(cx, cy, cz, nx, ny, nz);
    let weight = area * feature.densityBoost * curvatureBoost;

    if (cy < -1.08) {
      const bottomFactor = smoothstep(-1.36, -1.05, cy);
      weight *= 0.16 + 0.84 * bottomFactor;
    }

    totalWeight += weight;
    cdf[t] = totalWeight;
  }

  const rand = createSeededRandom(20261228);

  const homePositions = new Float32Array(targetCount * 3);
  const scatterPositions = new Float32Array(targetCount * 3);
  const normals = new Float32Array(targetCount * 3);
  const sizes = new Float32Array(targetCount);
  const brightness = new Float32Array(targetCount);
  const seeds = new Float32Array(targetCount);
  const edgeFade = new Float32Array(targetCount);
  const accentBoost = new Float32Array(targetCount);

  const nA = new THREE.Vector3();
  const nB = new THREE.Vector3();
  const nC = new THREE.Vector3();
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();

  // Sample the sculpted head
  for (let i = 0; i < headCount; i++) {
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

    const feature = evaluateFacialFeatures(p.x, p.y, p.z, n.x, n.y, n.z);
    const microOffset = (rand() - 0.5) * 0.0035;
    const rawX = p.x + n.x * microOffset;
    const rawY = p.y + n.y * microOffset;
    const rawZ = p.z + n.z * microOffset;

    const sRand = rand();
    const size = (0.68 + Math.pow(sRand, 1.9) * 0.74) * feature.sizeMult;
    const lum = Math.min(1.4, (0.72 + rand() * 0.28) * feature.tone);
    const bottomNoise = (rand() - 0.5) * 0.13;
    const fade = smoothstep(-1.34 + bottomNoise, -0.99 + bottomNoise, p.y);

    writeParticle(
      i,
      rawX,
      rawY,
      rawZ,
      n.x,
      n.y,
      n.z,
      size,
      lum,
      fade,
      0.0,
      rand,
      homePositions,
      scatterPositions,
      normals,
      sizes,
      brightness,
      seeds,
      edgeFade,
      accentBoost,
    );
  }

  meshGeo.dispose();

  // Sample the sleek over-ear studio headphones
  const afterHeadphones = sampleStudioHeadphones(
    headCount,
    headphoneCount,
    rand,
    homePositions,
    scatterPositions,
    normals,
    sizes,
    brightness,
    seeds,
    edgeFade,
    accentBoost,
  );

  // Sample the minimalist architectural designer shades
  sampleDesignerShades(
    afterHeadphones,
    shadesCount,
    rand,
    homePositions,
    scatterPositions,
    normals,
    sizes,
    brightness,
    seeds,
    edgeFade,
    accentBoost,
  );

  return {
    homePositions,
    scatterPositions,
    normals,
    sizes,
    brightness,
    seeds,
    edgeFade,
    accentBoost,
    count: targetCount,
  };
}
