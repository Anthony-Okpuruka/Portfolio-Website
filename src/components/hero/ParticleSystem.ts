import * as THREE from 'three';
import { generateHeadParticleCloud } from '../../lib/headGeometry';

export interface ParticleSystemOptions {
  container: HTMLElement;
  reducedMotion: boolean;
  onReady?: () => void;
  onHeadHoverChange?: (hovering: boolean) => void;
  onContextFailed?: () => void;
}

interface RippleWave {
  active: boolean;
  origin: THREE.Vector3;
  age: number;
  maxAge: number;
  strength: number;
}

const VERTEX_SHADER = /* glsl */ `
  attribute vec3 aNormal;
  attribute float aSize;
  attribute float aBrightness;
  attribute float aSeed;
  attribute float aEdgeFade;
  attribute float aDisplacement;

  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uPointScale;
  uniform float uOpacity;
  uniform float uReducedMotion;

  varying float vLum;
  varying float vAccentMix;
  varying float vAlpha;

  void main() {
    vec3 pos = position;

    // Ultra-subtle organic micro-motion when idle (zero CPU cost)
    float motionAmp = mix(0.0042, 0.0, uReducedMotion);
    float phase = aSeed * 6.2831853 + uTime * 0.9;
    pos += aNormal * (sin(phase) * motionAmp);
    pos.y += cos(phase * 0.7 + aSeed * 12.0) * (motionAmp * 0.6);

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    vec3 viewDir = normalize(-mvPosition.xyz);
    vec3 vNormal = normalize(normalMatrix * aNormal);

    // Three-point sculptural shading for crisp 3D volume readability from all angles
    vec3 keyDir = normalize(vec3(-0.42, 0.52, 0.78));
    vec3 fillDir = normalize(vec3(0.65, -0.15, 0.55));

    float keyDiff = max(dot(vNormal, keyDir), 0.0);
    float fillDiff = max(dot(vNormal, fillDir), 0.0);

    // Grazing Fresnel rim along silhouette contours
    float ndotv = dot(viewDir, vNormal);
    float facing = smoothstep(-0.35, 0.35, ndotv);
    float rim = pow(1.0 - clamp(abs(ndotv), 0.0, 1.0), 2.4);

    // Sculptural depth & luminance: front particles crisp, rear-facing softly recessed
    float frontShade = 0.24 + keyDiff * 0.62 + fillDiff * 0.16 + rim * 0.34;
    float backShade = 0.16 + rim * 0.26;
    float lighting = mix(backShade, frontShade, facing);

    // Depth cue across the volume of the head
    float depthFade = smoothstep(-5.8, -2.5, mvPosition.z);

    vLum = clamp(lighting * aBrightness * (0.68 + 0.32 * depthFade), 0.12, 1.18);

    // Subtle cool-blue electric highlight on grazing rim edges and actively scattered particles
    float scatterGlow = clamp(aDisplacement * 2.1, 0.0, 1.0);
    vAccentMix = clamp(rim * 0.24 + scatterGlow * 0.62, 0.0, 0.82);

    // Alpha combines collar edge dissolve, facing depth, and entrance opacity
    float baseAlpha = mix(0.32, 0.94, facing) * aEdgeFade * uOpacity;
    vAlpha = clamp(baseAlpha + scatterGlow * 0.14, 0.0, 1.0);

    float sizeBoost = 1.0 + scatterGlow * 0.22;
    float perspectiveSize = aSize * sizeBoost * uPixelRatio * (uPointScale / max(-mvPosition.z, 0.8));
    gl_PointSize = clamp(perspectiveSize, 1.15 * uPixelRatio, 4.6 * uPixelRatio);

    gl_Position = projectionMatrix * mvPosition;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uBaseColor;
  uniform vec3 uSilverColor;
  uniform vec3 uAccentColor;

  varying float vLum;
  varying float vAccentMix;
  varying float vAlpha;

  void main() {
    vec2 centered = gl_PointCoord - vec2(0.5);
    float dist = length(centered);
    if (dist > 0.5) discard;

    // Crisp micro-dot with tight anti-aliased edge and subtle bright core
    float disc = smoothstep(0.5, 0.16, dist);
    float core = smoothstep(0.32, 0.0, dist);

    vec3 mono = mix(uSilverColor, uBaseColor, clamp(vLum, 0.0, 1.0));
    vec3 color = mix(mono, uAccentColor, vAccentMix);
    color *= (0.78 + 0.38 * core) * max(vLum, 0.25);

    float alpha = disc * vAlpha;
    if (alpha < 0.01) discard;

    gl_FragColor = vec4(color, alpha);
  }
`;

const AMBIENT_VERTEX_SHADER = /* glsl */ `
  attribute float aSize;
  attribute float aSeed;
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uOpacity;
  varying float vAlpha;

  void main() {
    vec3 pos = position;
    pos.y += sin(uTime * 0.22 + aSeed * 6.2831) * 0.08;
    pos.x += cos(uTime * 0.18 + aSeed * 9.4247) * 0.06;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = clamp(aSize * uPixelRatio * (5.5 / max(-mvPosition.z, 1.0)), 1.0, 2.8 * uPixelRatio);
    vAlpha = (0.06 + 0.11 * fract(aSeed * 7.13)) * uOpacity;
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const AMBIENT_FRAGMENT_SHADER = /* glsl */ `
  varying float vAlpha;

  void main() {
    float dist = length(gl_PointCoord - vec2(0.5));
    if (dist > 0.5) discard;
    float disc = smoothstep(0.5, 0.1, dist);
    gl_FragColor = vec4(vec3(0.76, 0.80, 0.94), disc * vAlpha);
  }
`;

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function selectParticleCount(): number {
  const width = window.innerWidth;
  const cores = navigator.hardwareConcurrency || 4;
  if (width < 640) return 9500;
  if (width < 1024 || cores <= 4) return 16500;
  return 26000;
}

export class ParticleHeadEngine {
  private container: HTMLElement;
  private reducedMotion: boolean;
  private isSoftwareGl: boolean;
  private onHeadHoverChange?: (hovering: boolean) => void;
  private onContextFailed?: () => void;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private headGroup!: THREE.Group;
  private headPoints!: THREE.Points;
  private headGeometry!: THREE.BufferGeometry;
  private headMaterial!: THREE.ShaderMaterial;
  private ambientPoints!: THREE.Points;
  private ambientGeometry!: THREE.BufferGeometry;
  private ambientMaterial!: THREE.ShaderMaterial;
  private proxyMesh!: THREE.Mesh;

  // Physics arrays (pre-allocated, zero GC in animation loop)
  private count = 0;
  private homePositions!: Float32Array;
  private scatterPositions!: Float32Array;
  private currentPositions!: Float32Array;
  private velocities!: Float32Array;
  private displacements!: Float32Array;
  private normals!: Float32Array;
  private seeds!: Float32Array;
  private positionAttr!: THREE.BufferAttribute;
  private displacementAttr!: THREE.BufferAttribute;

  // Formation & animation state
  private formationStarted = false;
  private formationElapsed = 0;
  private formationComplete = false;
  private paused = false;
  private disposed = false;
  private frameId = 0;
  private lastTimestamp = 0;
  private elapsedTime = 0;

  // Interaction state (reusable pre-allocated math objects)
  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2(99, 99);
  private pointerActive = false;
  private hoveringHead = false;
  private isDragging = false;
  private dragMovedDist = 0;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private dragRotY = 0;
  private dragRotX = 0;
  private dragVelY = 0;
  private dragVelX = 0;
  private targetParallaxX = 0;
  private targetParallaxY = 0;
  private currentParallaxX = 0;
  private currentParallaxY = 0;
  private idleYaw = 0;

  private pointerLocal = new THREE.Vector3(999, 999, 999);
  private prevPointerLocal = new THREE.Vector3(999, 999, 999);
  private pointerVelLocal = new THREE.Vector3();
  private hasPrevPointerLocal = false;
  private invHeadMatrix = new THREE.Matrix4();
  private fallbackPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  private planeNormal = new THREE.Vector3();
  private hitWorld = new THREE.Vector3();
  private hitLocal = new THREE.Vector3();
  private headWorldPos = new THREE.Vector3();

  // Pre-allocated ripple pool for click disturbances
  private ripples: RippleWave[] = [
    { active: false, origin: new THREE.Vector3(), age: 0, maxAge: 1.05, strength: 0 },
    { active: false, origin: new THREE.Vector3(), age: 0, maxAge: 1.05, strength: 0 },
    { active: false, origin: new THREE.Vector3(), age: 0, maxAge: 1.05, strength: 0 },
  ];
  private rippleCursor = 0;

  // Resize observer
  private resizeObserver: ResizeObserver | null = null;

  constructor(options: ParticleSystemOptions) {
    this.container = options.container;
    this.reducedMotion = options.reducedMotion;
    this.onHeadHoverChange = options.onHeadHoverChange;
    this.onContextFailed = options.onContextFailed;
    this.isSoftwareGl = detectSoftwareWebGL();

    const initialized = this.initScene();
    if (!initialized) {
      this.onContextFailed?.();
      return;
    }

    this.bindEvents();
    this.handleResize();

    if (this.reducedMotion) {
      this.formationStarted = true;
      this.formationComplete = true;
      this.formationElapsed = 4;
      this.currentPositions.set(this.homePositions);
      this.positionAttr.needsUpdate = true;
      this.headMaterial.uniforms.uOpacity.value = 1;
      this.ambientMaterial.uniforms.uOpacity.value = 1;
    }

    options.onReady?.();

    this.lastTimestamp = performance.now();
    this.scheduleNextFrame();
  }

  public startFormation(): void {
    this.formationStarted = true;
  }

  public setPaused(paused: boolean): void {
    if (this.paused === paused) return;
    this.paused = paused;
    if (!paused && !this.disposed) {
      this.lastTimestamp = performance.now();
      this.cancelScheduledFrame();
      this.scheduleNextFrame();
    } else if (paused) {
      this.cancelScheduledFrame();
    }
  }

  public setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
    if (this.headMaterial) {
      this.headMaterial.uniforms.uReducedMotion.value = reduced ? 1.0 : 0.0;
    }
  }

  private initScene(): boolean {
    try {
      this.renderer = new THREE.WebGLRenderer({
        antialias: !this.isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return false;
    }

    const gl = this.renderer.getContext();
    if (!gl) {
      this.renderer.dispose();
      return false;
    }

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.setClearColor(0x050505, 0);
    const dpr = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(dpr);

    const canvas = this.renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.style.touchAction = 'pan-y';
    this.container.appendChild(canvas);

    this.scene = new THREE.Scene();

    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    this.camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 30);
    this.updateCameraFraming(width, height);

    this.headGroup = new THREE.Group();
    this.scene.add(this.headGroup);

    // Generate procedural sculpted 3D human head point cloud
    const particleCount = selectParticleCount();
    const cloud = generateHeadParticleCloud(particleCount);
    this.count = cloud.count;
    this.homePositions = cloud.homePositions;
    this.scatterPositions = cloud.scatterPositions;
    this.normals = cloud.normals;
    this.seeds = cloud.seeds;

    this.currentPositions = new Float32Array(this.scatterPositions);
    this.velocities = new Float32Array(this.count * 3);
    this.displacements = new Float32Array(this.count);

    this.headGeometry = new THREE.BufferGeometry();
    this.positionAttr = new THREE.BufferAttribute(this.currentPositions, 3);
    this.positionAttr.setUsage(THREE.DynamicDrawUsage);
    this.displacementAttr = new THREE.BufferAttribute(this.displacements, 1);
    this.displacementAttr.setUsage(THREE.DynamicDrawUsage);

    this.headGeometry.setAttribute('position', this.positionAttr);
    this.headGeometry.setAttribute('aNormal', new THREE.BufferAttribute(cloud.normals, 3));
    this.headGeometry.setAttribute('aSize', new THREE.BufferAttribute(cloud.sizes, 1));
    this.headGeometry.setAttribute('aBrightness', new THREE.BufferAttribute(cloud.brightness, 1));
    this.headGeometry.setAttribute('aSeed', new THREE.BufferAttribute(cloud.seeds, 1));
    this.headGeometry.setAttribute('aEdgeFade', new THREE.BufferAttribute(cloud.edgeFade, 1));
    this.headGeometry.setAttribute('aDisplacement', this.displacementAttr);

    const isMobile = width < 768;
    this.headMaterial = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: dpr },
        uPointScale: { value: isMobile ? 8.2 : 9.4 },
        uOpacity: { value: 0.0 },
        uReducedMotion: { value: this.reducedMotion ? 1.0 : 0.0 },
        uBaseColor: { value: new THREE.Color('#F7F8FA') },
        uSilverColor: { value: new THREE.Color('#9EA3B0') },
        uAccentColor: { value: new THREE.Color('#8B9CFF') },
      },
    });

    this.headPoints = new THREE.Points(this.headGeometry, this.headMaterial);
    this.headPoints.frustumCulled = false;
    this.headGroup.add(this.headPoints);

    // Invisible simplified ellipsoid proxy for fast, exact 3D surface raycasting
    const proxyGeo = new THREE.SphereGeometry(1.16, 20, 16);
    proxyGeo.scale(0.76, 1.06, 0.88);
    const proxyMat = new THREE.MeshBasicMaterial({ visible: false });
    this.proxyMesh = new THREE.Mesh(proxyGeo, proxyMat);
    this.proxyMesh.position.set(0, 0.06, -0.02);
    this.headGroup.add(this.proxyMesh);

    // Subtle deep atmospheric particles (very sparse, restrained)
    this.initAmbientField(dpr);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    return true;
  }

  private initAmbientField(dpr: number): void {
    const ambientCount = 130;
    const positions = new Float32Array(ambientCount * 3);
    const sizes = new Float32Array(ambientCount);
    const seeds = new Float32Array(ambientCount);

    let s = 918273;
    const rand = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };

    for (let i = 0; i < ambientCount; i++) {
      const r = 2.4 + rand() * 3.8;
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi) * 0.72;
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta) - 1.2;
      sizes[i] = 0.8 + rand() * 1.1;
      seeds[i] = rand();
    }

    this.ambientGeometry = new THREE.BufferGeometry();
    this.ambientGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.ambientGeometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    this.ambientGeometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));

    this.ambientMaterial = new THREE.ShaderMaterial({
      vertexShader: AMBIENT_VERTEX_SHADER,
      fragmentShader: AMBIENT_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: dpr },
        uOpacity: { value: 0 },
      },
    });

    this.ambientPoints = new THREE.Points(this.ambientGeometry, this.ambientMaterial);
    this.scene.add(this.ambientPoints);
  }

  private updateCameraFraming(width: number, height: number): void {
    const aspect = width / Math.max(height, 1);
    this.camera.aspect = aspect;

    // Frame the particle head as a commanding central architectural sculpture
    if (width < 640) {
      this.camera.position.set(0, 0.04, 4.9);
    } else if (width < 1024) {
      this.camera.position.set(0, 0.03, 4.55);
    } else {
      this.camera.position.set(0, 0.02, 4.15);
    }

    this.camera.lookAt(0, -0.02, 0);
    this.camera.updateProjectionMatrix();
  }

  private bindEvents(): void {
    const canvas = this.renderer.domElement;

    canvas.addEventListener('webglcontextlost', this.handleContextLost, false);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestored, false);

    // Track pointer across window for fluid approach scattering even near hero text
    window.addEventListener('pointermove', this.handlePointerMove, { passive: true });
    window.addEventListener('pointerup', this.handlePointerUp, { passive: true });
    window.addEventListener('pointercancel', this.handlePointerUp, { passive: true });
    canvas.addEventListener('pointerdown', this.handlePointerDown, { passive: true });
    document.addEventListener('pointerleave', this.handlePointerLeave, { passive: true });

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);
  }

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.cancelScheduledFrame();
  };

  private handleContextRestored = (): void => {
    if (!this.disposed && !this.paused) {
      this.lastTimestamp = performance.now();
      this.scheduleNextFrame();
    }
  };

  private handleResize = (): void => {
    if (this.disposed || !this.renderer) return;
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    const dpr = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);

    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height, false);
    this.updateCameraFraming(width, height);

    if (this.headMaterial) {
      this.headMaterial.uniforms.uPixelRatio.value = dpr;
      this.headMaterial.uniforms.uPointScale.value = width < 768 ? 8.2 : 9.4;
    }
    if (this.ambientMaterial) {
      this.ambientMaterial.uniforms.uPixelRatio.value = dpr;
    }
  };

  private updatePointerFromClient(clientX: number, clientY: number): boolean {
    const rect = this.container.getBoundingClientRect();
    if (
      clientX < rect.left ||
      clientX > rect.right ||
      clientY < rect.top ||
      clientY > rect.bottom
    ) {
      return false;
    }

    const nx = ((clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
    const ny = -((clientY - rect.top) / Math.max(rect.height, 1)) * 2 + 1;

    this.pointerNdc.set(nx, ny);
    this.targetParallaxX = nx * 0.14;
    this.targetParallaxY = ny * 0.08;
    return true;
  }

  private handlePointerMove = (e: PointerEvent): void => {
    if (this.paused || this.disposed) return;

    const inside = this.updatePointerFromClient(e.clientX, e.clientY);
    this.pointerActive = inside;

    if (!inside) {
      this.hasPrevPointerLocal = false;
      this.setHoveringHead(false);
    }

    if (this.isDragging) {
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.dragMovedDist += Math.hypot(dx, dy);
      this.dragRotY += dx * 0.0068;
      this.dragRotX = THREE.MathUtils.clamp(this.dragRotX + dy * 0.0042, -0.46, 0.46);
      this.dragVelY = dx * 0.0045;
      this.dragVelX = dy * 0.0025;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    }
  };

  private handlePointerDown = (e: PointerEvent): void => {
    if (this.paused || this.disposed) return;
    const inside = this.updatePointerFromClient(e.clientX, e.clientY);
    if (!inside) return;

    this.pointerActive = true;
    this.isDragging = true;
    this.dragMovedDist = 0;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (!this.isDragging) return;
    this.isDragging = false;

    // Short click/tap without dragging triggers radial wave click disturbance
    if (this.dragMovedDist < 10 && !this.reducedMotion) {
      this.updatePointerFromClient(e.clientX, e.clientY);
      this.triggerClickDisturbance();
    }

    if (e.pointerType === 'touch') {
      this.pointerActive = false;
      this.hasPrevPointerLocal = false;
      this.setHoveringHead(false);
    }
  };

  private handlePointerLeave = (): void => {
    this.pointerActive = false;
    this.hasPrevPointerLocal = false;
    this.targetParallaxX = 0;
    this.targetParallaxY = 0;
    this.setHoveringHead(false);
  };

  private setHoveringHead(next: boolean): void {
    if (this.hoveringHead === next) return;
    this.hoveringHead = next;
    this.onHeadHoverChange?.(next);
  }

  private computePointerLocalPoint(): boolean {
    if (!this.pointerActive) {
      this.setHoveringHead(false);
      return false;
    }

    this.headGroup.updateMatrixWorld();
    this.invHeadMatrix.copy(this.headGroup.matrixWorld).invert();
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);

    const hits = this.raycaster.intersectObject(this.proxyMesh, false);
    if (hits.length > 0) {
      this.hitWorld.copy(hits[0].point);
      this.hitLocal.copy(this.hitWorld).applyMatrix4(this.invHeadMatrix);
      this.setHoveringHead(true);
      return true;
    }

    // Soft halo outside proxy so approaching particles react smoothly
    this.camera.getWorldDirection(this.planeNormal).negate();
    this.headGroup.getWorldPosition(this.headWorldPos);
    this.fallbackPlane.setFromNormalAndCoplanarPoint(this.planeNormal, this.headWorldPos);

    if (this.raycaster.ray.intersectPlane(this.fallbackPlane, this.hitWorld)) {
      this.hitLocal.copy(this.hitWorld).applyMatrix4(this.invHeadMatrix);
      const distFromOrigin = this.hitLocal.length();
      this.setHoveringHead(distFromOrigin < 1.32);
      if (distFromOrigin < 1.72) {
        return true;
      }
    }

    this.setHoveringHead(false);
    return false;
  }

  private triggerClickDisturbance(): void {
    const hasPoint = this.computePointerLocalPoint();
    const origin = hasPoint ? this.hitLocal : this.headWorldPos.set(0, 0.05, 0.72);

    const ripple = this.ripples[this.rippleCursor];
    this.rippleCursor = (this.rippleCursor + 1) % this.ripples.length;

    ripple.active = true;
    ripple.origin.copy(origin);
    ripple.age = 0;
    ripple.maxAge = 1.1;
    ripple.strength = 1.0;

    // Immediate localized radial impulse around click point
    const ox = origin.x;
    const oy = origin.y;
    const oz = origin.z;
    const burstRadius = 0.85;
    const burstRadiusSq = burstRadius * burstRadius;

    for (let i = 0; i < this.count; i++) {
      const i3 = i * 3;
      const dx = this.currentPositions[i3] - ox;
      const dy = this.currentPositions[i3 + 1] - oy;
      const dz = this.currentPositions[i3 + 2] - oz;
      const dSq = dx * dx + dy * dy + dz * dz;

      if (dSq < burstRadiusSq) {
        const d = Math.sqrt(dSq) + 0.0001;
        const falloff = 1 - d / burstRadius;
        const impulse = falloff * falloff * 2.95;

        const invD = 1 / d;
        this.velocities[i3] += (dx * invD * 0.72 + this.normals[i3] * 0.45) * impulse;
        this.velocities[i3 + 1] += (dy * invD * 0.72 + this.normals[i3 + 1] * 0.45) * impulse;
        this.velocities[i3 + 2] += (dz * invD * 0.72 + this.normals[i3 + 2] * 0.45) * impulse;
      }
    }
  }

  private stepSimulation(dt: number): void {
    // 1. Update head group rotation & subtle idle breathing
    if (!this.reducedMotion) {
      if (!this.isDragging) {
        // Gentle inertia settle after drag
        const dragDecay = Math.exp(-5.0 * dt);
        this.dragRotY += this.dragVelY;
        this.dragRotX = THREE.MathUtils.clamp(this.dragRotX + this.dragVelX, -0.46, 0.46);
        this.dragVelY *= dragDecay;
        this.dragVelX *= dragDecay;
        this.dragRotX = THREE.MathUtils.damp(this.dragRotX, 0, 1.1, dt);

        // Slow continuous dignified rotation so all 3D angles (front, 3/4, profile) breathe naturally
        this.idleYaw += dt * 0.14;
      }

      this.currentParallaxX = THREE.MathUtils.damp(
        this.currentParallaxX,
        this.targetParallaxX,
        3.2,
        dt,
      );
      this.currentParallaxY = THREE.MathUtils.damp(
        this.currentParallaxY,
        this.targetParallaxY,
        3.2,
        dt,
      );

      // Combine slow orbital sway with user drag rotation & subtle pointer parallax
      const idleSweep = Math.sin(this.idleYaw) * 0.56;
      this.headGroup.rotation.y = idleSweep + this.dragRotY + this.currentParallaxX;
      this.headGroup.rotation.x =
        Math.sin(this.elapsedTime * 0.42) * 0.035 + this.dragRotX - this.currentParallaxY * 0.7;
      this.headGroup.position.y = Math.sin(this.elapsedTime * 0.62) * 0.042;
    } else {
      this.headGroup.rotation.set(0, 0.24, 0);
      this.headGroup.position.y = 0;
    }

    // 2. Initial formation emergence
    if (this.formationStarted && !this.formationComplete) {
      this.formationElapsed += dt;
      const totalDuration = 2.2;
      const rawOpacity = Math.min(this.formationElapsed / 1.1, 1);
      const easedOpacity = 1 - Math.pow(1 - rawOpacity, 3);
      this.headMaterial.uniforms.uOpacity.value = easedOpacity;
      this.ambientMaterial.uniforms.uOpacity.value = easedOpacity;

      let allSettled = this.formationElapsed >= totalDuration;

      for (let i = 0; i < this.count; i++) {
        const i3 = i * 3;
        const delay = this.seeds[i] * 0.48;
        const localT = Math.min(Math.max((this.formationElapsed - delay) / 1.55, 0), 1);
        // Smooth spring-like quintic ease out
        const ease = 1 - Math.pow(1 - localT, 4);

        const sx = this.scatterPositions[i3];
        const sy = this.scatterPositions[i3 + 1];
        const sz = this.scatterPositions[i3 + 2];

        const hx = this.homePositions[i3];
        const hy = this.homePositions[i3 + 1];
        const hz = this.homePositions[i3 + 2];

        this.currentPositions[i3] = sx + (hx - sx) * ease;
        this.currentPositions[i3 + 1] = sy + (hy - sy) * ease;
        this.currentPositions[i3 + 2] = sz + (hz - sz) * ease;
        this.displacements[i] = (1 - ease) * 0.5;

        if (localT < 1) allSettled = false;
      }

      this.positionAttr.needsUpdate = true;
      this.displacementAttr.needsUpdate = true;

      if (allSettled) {
        this.formationComplete = true;
        this.headMaterial.uniforms.uOpacity.value = 1;
        this.ambientMaterial.uniforms.uOpacity.value = 1;
      }
      return;
    }

    if (!this.formationStarted) {
      return;
    }

    // 3. Live spring-damper physics + localized cursor scattering + click wave ripples
    const hasPointerHit = !this.reducedMotion && this.computePointerLocalPoint();
    if (hasPointerHit) {
      if (this.hasPrevPointerLocal) {
        this.pointerVelLocal
          .subVectors(this.hitLocal, this.prevPointerLocal)
          .divideScalar(Math.max(dt, 0.008));
        // Clamp velocity to avoid extreme teleport spikes
        const velLen = this.pointerVelLocal.length();
        if (velLen > 7.5) {
          this.pointerVelLocal.multiplyScalar(7.5 / velLen);
        }
      } else {
        this.pointerVelLocal.set(0, 0, 0);
      }
      this.pointerLocal.copy(this.hitLocal);
      this.prevPointerLocal.copy(this.hitLocal);
      this.hasPrevPointerLocal = true;
    } else {
      this.hasPrevPointerLocal = false;
      this.pointerVelLocal.set(0, 0, 0);
    }

    // Advance active click ripples
    let anyRippleActive = false;
    for (let r = 0; r < this.ripples.length; r++) {
      const ripple = this.ripples[r];
      if (!ripple.active) continue;
      ripple.age += dt;
      if (ripple.age >= ripple.maxAge) {
        ripple.active = false;
      } else {
        anyRippleActive = true;
      }
    }

    // Physics constants tuned for crisp localized scattering & silky spring return
    const interactRadius = 0.56;
    const interactRadiusSq = interactRadius * interactRadius;
    const repelStrength = 14.5;
    const wakeStrength = 0.65;
    const stiffness = 26.0;
    const dampingFactor = Math.exp(-5.8 * dt);

    const px = this.pointerLocal.x;
    const py = this.pointerLocal.y;
    const pz = this.pointerLocal.z;
    const pvx = this.pointerVelLocal.x;
    const pvy = this.pointerVelLocal.y;
    const pvz = this.pointerVelLocal.z;

    let anyModified = false;

    for (let i = 0; i < this.count; i++) {
      const i3 = i * 3;
      let cx = this.currentPositions[i3];
      let cy = this.currentPositions[i3 + 1];
      let cz = this.currentPositions[i3 + 2];

      const hx = this.homePositions[i3];
      const hy = this.homePositions[i3 + 1];
      const hz = this.homePositions[i3 + 2];

      let vx = this.velocities[i3];
      let vy = this.velocities[i3 + 1];
      let vz = this.velocities[i3 + 2];

      // Localized cursor repulsion & tangential wake
      if (hasPointerHit) {
        const dx = cx - px;
        const dy = cy - py;
        const dz = cz - pz;
        const dSq = dx * dx + dy * dy + dz * dz;

        if (dSq < interactRadiusSq) {
          const d = Math.sqrt(dSq) + 0.0001;
          const t = 1 - d / interactRadius;
          const falloff = t * t;
          const force = falloff * repelStrength * dt;
          const invD = 1 / d;

          // Push radially away from cursor + subtle lift along surface normal
          vx += (dx * invD * 0.78 + this.normals[i3] * 0.34) * force + pvx * falloff * wakeStrength * dt;
          vy += (dy * invD * 0.78 + this.normals[i3 + 1] * 0.34) * force + pvy * falloff * wakeStrength * dt;
          vz += (dz * invD * 0.78 + this.normals[i3 + 2] * 0.34) * force + pvz * falloff * wakeStrength * dt;
        }
      }

      // Click disturbance expanding spherical wave
      if (anyRippleActive) {
        for (let r = 0; r < this.ripples.length; r++) {
          const ripple = this.ripples[r];
          if (!ripple.active) continue;

          const rx = cx - ripple.origin.x;
          const ry = cy - ripple.origin.y;
          const rz = cz - ripple.origin.z;
          const dist = Math.sqrt(rx * rx + ry * ry + rz * rz) + 0.0001;

          const waveFront = ripple.age * 2.85;
          const bandWidth = 0.28;
          const bandDist = Math.abs(dist - waveFront);
          if (bandDist < bandWidth) {
            const waveProfile = 1 - bandDist / bandWidth;
            const decay = (1 - ripple.age / ripple.maxAge);
            const wavePush = waveProfile * waveProfile * decay * 11.5 * dt;
            const invDist = 1 / dist;

            vx += (rx * invDist * 0.45 + this.normals[i3] * 0.75) * wavePush;
            vy += (ry * invDist * 0.45 + this.normals[i3 + 1] * 0.75) * wavePush;
            vz += (rz * invDist * 0.45 + this.normals[i3 + 2] * 0.75) * wavePush;
          }
        }
      }

      // Fast skip for completely settled particles (saves CPU on idle particles)
      const ox = hx - cx;
      const oy = hy - cy;
      const oz = hz - cz;
      const dispSq = ox * ox + oy * oy + oz * oz;
      const velSq = vx * vx + vy * vy + vz * vz;

      if (dispSq > 1e-7 || velSq > 1e-7) {
        // Second-order restoring spring + exponential damping
        vx = (vx + ox * stiffness * dt) * dampingFactor;
        vy = (vy + oy * stiffness * dt) * dampingFactor;
        vz = (vz + oz * stiffness * dt) * dampingFactor;

        cx += vx * dt;
        cy += vy * dt;
        cz += vz * dt;

        this.currentPositions[i3] = cx;
        this.currentPositions[i3 + 1] = cy;
        this.currentPositions[i3 + 2] = cz;
        this.velocities[i3] = vx;
        this.velocities[i3 + 1] = vy;
        this.velocities[i3 + 2] = vz;
        this.displacements[i] = Math.min(Math.sqrt(dispSq) * 1.4, 1.0);
        anyModified = true;
      } else if (this.displacements[i] !== 0) {
        this.currentPositions[i3] = hx;
        this.currentPositions[i3 + 1] = hy;
        this.currentPositions[i3 + 2] = hz;
        this.velocities[i3] = 0;
        this.velocities[i3 + 1] = 0;
        this.velocities[i3 + 2] = 0;
        this.displacements[i] = 0;
        anyModified = true;
      }
    }

    if (anyModified) {
      this.positionAttr.needsUpdate = true;
      this.displacementAttr.needsUpdate = true;
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed || this.paused) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 90);
    }
  }

  private cancelScheduledFrame(): void {
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.frameId = 0;
  }

  private scheduleNextFrame(): void {
    if (this.disposed || this.paused) return;
    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private tick = (): void => {
    if (this.disposed || this.paused) return;

    const now = performance.now();
    const rawDt = Math.max((now - this.lastTimestamp) / 1000, 0.001);
    const dt = Math.min(rawDt, 0.05);
    this.lastTimestamp = now;
    this.elapsedTime += Math.min(rawDt, 0.15);

    if (this.formationStarted && !this.formationComplete) {
      this.formationElapsed += Math.min(rawDt, 0.14) - dt;
    }

    this.stepSimulation(dt);

    this.headMaterial.uniforms.uTime.value = this.elapsedTime;
    this.ambientMaterial.uniforms.uTime.value = this.elapsedTime;
    this.ambientPoints.rotation.y = this.elapsedTime * 0.015;

    this.renderer.render(this.scene, this.camera);
    this.scheduleNextFrame();
  };

  public dispose(): void {
    this.disposed = true;
    this.cancelScheduledFrame();

    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('pointercancel', this.handlePointerUp);
    document.removeEventListener('pointerleave', this.handlePointerLeave);

    if (this.renderer?.domElement) {
      const canvas = this.renderer.domElement;
      canvas.removeEventListener('pointerdown', this.handlePointerDown);
      canvas.removeEventListener('webglcontextlost', this.handleContextLost);
      canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);
      if (canvas.parentElement === this.container) {
        this.container.removeChild(canvas);
      }
    }

    this.resizeObserver?.disconnect();
    this.headGeometry?.dispose();
    this.headMaterial?.dispose();
    this.ambientGeometry?.dispose();
    this.ambientMaterial?.dispose();
    if (this.proxyMesh) {
      this.proxyMesh.geometry.dispose();
      (this.proxyMesh.material as THREE.Material).dispose();
    }
    this.renderer?.dispose();
  }
}
