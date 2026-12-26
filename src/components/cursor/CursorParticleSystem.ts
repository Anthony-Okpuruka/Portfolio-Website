export type CursorParticleRole = 'core' | 'eye' | 'halo' | 'ribbon';

interface AgentParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  ringX: number;
  ringY: number;
  scatterX: number;
  scatterY: number;
  role: CursorParticleRole;
  angle: number;
  radius: number;
  orbitSpeed: number;
  size: number;
  baseAlpha: number;
  accentMix: number;
  phase: number;
}

interface TrailParticle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  maxAge: number;
  size: number;
  accent: boolean;
}

export interface AgentPose {
  x: number;
  y: number;
  vx: number;
  vy: number;
  lookX: number;
  lookY: number;
  excitement: number;
  emitTrail: boolean;
}

export class CursorParticleSystem {
  private particles: AgentParticle[] = [];
  private trail: TrailParticle[] = [];
  private trailCursor = 0;
  private trailEmitAccum = 0;
  private time = 0;

  constructor(particleCount = 44) {
    this.initParticles(particleCount);
    for (let i = 0; i < 40; i++) {
      this.trail.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        age: 0,
        maxAge: 0.45,
        size: 1.4,
        accent: false,
      });
    }
  }

  private initParticles(total: number): void {
    // 2 optic/eye sparks + 14 core cluster + remaining orbiting halo/ribbon particles
    const eyeCount = 2;
    const coreCount = Math.max(10, Math.round(total * 0.32));
    const outerCount = Math.max(12, total - eyeCount - coreCount);

    let seed = 133742;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    const ringRadius = 13; // Matches the 26px outer cursor ring exactly

    // 1. Twin luminous optic sparks (originate from the central 5px cursor dot)
    for (let i = 0; i < eyeCount; i++) {
      const side = i === 0 ? -1 : 1;
      const a = i * Math.PI;
      this.particles.push({
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        ringX: Math.cos(a) * 1.1,
        ringY: Math.sin(a) * 1.1,
        scatterX: side * (8 + rand() * 8),
        scatterY: -6 - rand() * 8,
        role: 'eye',
        angle: side,
        radius: 3.1,
        orbitSpeed: 0,
        size: 1.9,
        baseAlpha: 0.98,
        accentMix: 0.92,
        phase: rand() * Math.PI * 2,
      });
    }

    // 2. Core body particles (originate from inner dot + inner ring edge)
    for (let i = 0; i < coreCount; i++) {
      const frac = i / coreCount;
      const fromDot = i < 6;
      const ringAngle = frac * Math.PI * 2;
      const rOrigin = fromDot ? rand() * 2.2 : ringRadius;
      const scatterAngle = ringAngle + (rand() - 0.5) * 0.7;
      const scatterDist = 14 + rand() * 14;

      this.particles.push({
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        ringX: Math.cos(ringAngle) * rOrigin,
        ringY: Math.sin(ringAngle) * rOrigin,
        scatterX: Math.cos(scatterAngle) * scatterDist,
        scatterY: Math.sin(scatterAngle) * scatterDist,
        role: 'core',
        angle: frac * Math.PI * 2,
        radius: 2.2 + rand() * 5.2,
        orbitSpeed: (rand() > 0.5 ? 1 : -1) * (1.2 + rand() * 1.4),
        size: 1.25 + rand() * 0.75,
        baseAlpha: 0.78 + rand() * 0.2,
        accentMix: rand() * 0.25,
        phase: rand() * Math.PI * 2,
      });
    }

    // 3. Outer halo & trailing ribbon particles (originate evenly around the 26px outer ring)
    for (let i = 0; i < outerCount; i++) {
      const frac = i / outerCount;
      const ringAngle = frac * Math.PI * 2;
      const scatterAngle = ringAngle + (rand() - 0.5) * 0.55;
      const scatterDist = 20 + rand() * 16;
      const isRibbon = i % 3 === 0;

      this.particles.push({
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        ringX: Math.cos(ringAngle) * ringRadius,
        ringY: Math.sin(ringAngle) * ringRadius,
        scatterX: Math.cos(scatterAngle) * scatterDist,
        scatterY: Math.sin(scatterAngle) * scatterDist,
        role: isRibbon ? 'ribbon' : 'halo',
        angle: ringAngle,
        radius: isRibbon ? 10.5 + rand() * 4.5 : 8.2 + rand() * 4.2,
        orbitSpeed: (isRibbon ? 2.1 : 1.35) * (i % 2 === 0 ? 1 : -1),
        size: 0.95 + rand() * 0.75,
        baseAlpha: 0.48 + rand() * 0.36,
        accentMix: i % 4 === 0 ? 0.65 : 0.14,
        phase: rand() * Math.PI * 2,
      });
    }
  }

  /**
   * Snaps all particles directly onto the exact cursor ring & central dot coordinates
   * so disintegration begins with zero visual jump.
   */
  public seedFromCursor(
    dotX: number,
    dotY: number,
    ringX: number,
    ringY: number,
  ): void {
    for (const p of this.particles) {
      const useDot = p.role === 'eye' || Math.hypot(p.ringX, p.ringY) < 4;
      p.x = (useDot ? dotX : ringX) + p.ringX;
      p.y = (useDot ? dotY : ringY) + p.ringY;
      p.vx = p.scatterX * 2.1;
      p.vy = p.scatterY * 2.1;
    }
    this.clearTrail();
  }

  public clearTrail(): void {
    for (const t of this.trail) {
      t.active = false;
    }
    this.trailEmitAccum = 0;
  }

  private getCharacterTarget(
    p: AgentParticle,
    pose: AgentPose,
    out: { x: number; y: number },
  ): void {
    const speed = Math.hypot(pose.vx, pose.vy);
    const speedNorm = Math.min(speed / 280, 1);
    const moveDirX = speed > 8 ? pose.vx / speed : pose.lookX;
    const moveDirY = speed > 8 ? pose.vy / speed : pose.lookY;

    const bobY = Math.sin(this.time * 3.1) * (1.8 + pose.excitement * 1.2);
    const breath = 1 + Math.sin(this.time * 2.4 + p.phase) * 0.08;

    if (p.role === 'eye') {
      // Subtle twin luminous eyes looking toward travel/inspection vector
      const side = p.angle; // -1 or +1
      const perpX = -moveDirY * 0.35;
      const forwardX = pose.lookX * 3.4;
      const forwardY = pose.lookY * 2.8;
      out.x = pose.x + side * p.radius + forwardX + perpX;
      out.y = pose.y - 1.2 + bobY + forwardY;
      return;
    }

    if (p.role === 'core') {
      const a = p.angle + this.time * p.orbitSpeed;
      const rx = p.radius * breath;
      const ry = p.radius * 0.88 * breath;
      out.x = pose.x + Math.cos(a) * rx;
      out.y = pose.y + bobY + Math.sin(a) * ry;
      return;
    }

    if (p.role === 'ribbon') {
      // Trailing scarf/tail particles elongate gracefully behind velocity vector
      const a = p.angle + this.time * p.orbitSpeed;
      const trailDrag = 10 * speedNorm;
      out.x = pose.x + Math.cos(a) * p.radius * 0.85 - moveDirX * trailDrag;
      out.y = pose.y + bobY + Math.sin(a) * p.radius * 0.85 - moveDirY * trailDrag;
      return;
    }

    // Orbiting halo
    const a = p.angle + this.time * p.orbitSpeed;
    const stretch = 1 + speedNorm * 0.16;
    out.x = pose.x + Math.cos(a) * p.radius * stretch * breath;
    out.y = pose.y + bobY + Math.sin(a) * p.radius * 0.92 * breath;
  }

  /**
   * Phase 1->2: Disintegrate cursor into particles, bloom slightly outward, then gather into character.
   */
  public stepDisintegrating(
    dt: number,
    progress: number,
    originX: number,
    originY: number,
    pose: AgentPose,
  ): void {
    this.time += dt;
    const target = { x: 0, y: 0 };

    // First 42%: gentle outward fracture; remaining 58%: spring gather into character
    const gatherPhase = Math.max(0, (progress - 0.36) / 0.64);
    const stiffness = 18 + gatherPhase * 150;
    const damping = 7.5 + gatherPhase * 9.5;

    for (const p of this.particles) {
      if (progress < 0.36) {
        target.x = originX + p.scatterX * 0.95;
        target.y = originY + p.scatterY * 0.95;
      } else {
        this.getCharacterTarget(p, pose, target);
      }

      const ax = (target.x - p.x) * stiffness - p.vx * damping;
      const ay = (target.y - p.y) * stiffness - p.vy * damping;
      p.vx += ax * dt;
      p.vy += ay * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  /**
   * Active autonomous exploration & smooth return travel.
   */
  public stepCharacter(dt: number, pose: AgentPose): void {
    this.time += dt;
    const target = { x: 0, y: 0 };
    const stiffness = 155;
    const damping = 15.5;

    for (const p of this.particles) {
      this.getCharacterTarget(p, pose, target);
      const ax = (target.x - p.x) * stiffness - p.vx * damping;
      const ay = (target.y - p.y) * stiffness - p.vy * damping;
      p.vx += ax * dt;
      p.vy += ay * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    // Subtle trail emission only when gliding meaningfully
    const speed = Math.hypot(pose.vx, pose.vy);
    if (pose.emitTrail && speed > 42) {
      this.trailEmitAccum += dt * Math.min(speed / 12, 26);
      while (this.trailEmitAccum >= 1) {
        this.trailEmitAccum -= 1;
        this.spawnTrailParticle(pose.x, pose.y, pose.vx, pose.vy);
      }
    }

    this.stepTrail(dt);
  }

  /**
   * Final seamless return: disintegrate character and spring-lock particles back onto exact cursor ring & dot.
   */
  public stepReforming(
    dt: number,
    progress: number,
    cursorX: number,
    cursorY: number,
  ): void {
    this.time += dt;
    // Brief outward shimmer at the very beginning, then rapid crisp lock to cursor ring/dot
    const burst = Math.sin(Math.min(progress / 0.35, 1) * Math.PI) * 0.42;
    const stiffness = 120 + progress * 340;
    const damping = 13 + progress * 16;

    for (const p of this.particles) {
      const tx = cursorX + p.ringX + p.scatterX * burst;
      const ty = cursorY + p.ringY + p.scatterY * burst;

      const ax = (tx - p.x) * stiffness - p.vx * damping;
      const ay = (ty - p.y) * stiffness - p.vy * damping;
      p.vx += ax * dt;
      p.vy += ay * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    this.stepTrail(dt * 1.8);
  }

  private spawnTrailParticle(x: number, y: number, vx: number, vy: number): void {
    const t = this.trail[this.trailCursor];
    this.trailCursor = (this.trailCursor + 1) % this.trail.length;
    t.active = true;
    t.x = x + (Math.random() - 0.5) * 8;
    t.y = y + (Math.random() - 0.5) * 8;
    t.vx = -vx * 0.06 + (Math.random() - 0.5) * 14;
    t.vy = -vy * 0.06 + (Math.random() - 0.5) * 14;
    t.age = 0;
    t.maxAge = 0.32 + Math.random() * 0.24;
    t.size = 0.8 + Math.random() * 0.85;
    t.accent = Math.random() < 0.38;
  }

  private stepTrail(dt: number): void {
    for (const t of this.trail) {
      if (!t.active) continue;
      t.age += dt;
      if (t.age >= t.maxAge) {
        t.active = false;
        continue;
      }
      t.x += t.vx * dt;
      t.y += t.vy * dt;
      t.vx *= Math.exp(-3.5 * dt);
      t.vy *= Math.exp(-3.5 * dt);
    }
  }

  public render(
    ctx: CanvasRenderingContext2D,
    mode: 'DISINTEGRATING' | 'EXPLORING' | 'RETURNING' | 'REFORMING',
    phaseProgress: number,
  ): void {
    // 1. Render subtle trail sparks first
    for (const t of this.trail) {
      if (!t.active) continue;
      const life = 1 - t.age / t.maxAge;
      const alpha = life * life * 0.42;
      if (alpha < 0.01) continue;
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.size * (0.5 + 0.5 * life), 0, Math.PI * 2);
      ctx.fillStyle = t.accent
        ? `rgba(139, 156, 255, ${alpha.toFixed(3)})`
        : `rgba(245, 245, 245, ${alpha.toFixed(3)})`;
      ctx.fill();
    }

    // 2. Subtle soft ambient aura behind character during exploration
    if (mode === 'EXPLORING' || mode === 'RETURNING') {
      let cx = 0;
      let cy = 0;
      for (const p of this.particles) {
        cx += p.x;
        cy += p.y;
      }
      cx /= this.particles.length;
      cy /= this.particles.length;

      const grad = ctx.createRadialGradient(cx, cy, 1, cx, cy, 22);
      grad.addColorStop(0, 'rgba(139, 156, 255, 0.14)');
      grad.addColorStop(0.55, 'rgba(245, 245, 245, 0.04)');
      grad.addColorStop(1, 'rgba(5, 5, 5, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, 22, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Render the 44 individual particles
    const reformFade = mode === 'REFORMING' ? Math.max(0.15, 1 - Math.pow(phaseProgress, 3) * 0.6) : 1;

    for (const p of this.particles) {
      const shimmer = 0.85 + 0.15 * Math.sin(this.time * 4.2 + p.phase);
      const alpha = Math.min(1, p.baseAlpha * shimmer * reformFade);

      // Blend smoothly between crisp white-silver (#F5F5F5) and electric blue (#8B9CFF)
      const mix = p.role === 'eye' && mode !== 'REFORMING' ? 0.92 : p.accentMix;
      const r = Math.round(245 + (139 - 245) * mix);
      const g = Math.round(245 + (156 - 245) * mix);
      const b = Math.round(245 + (255 - 245) * mix);

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
      ctx.fill();
    }
  }
}
