import {
  textInteractionManager,
  type InteractiveTextGroup,
} from './TextInteractionManager';
import type { AgentPose } from './CursorParticleSystem';

type SubBehavior =
  | 'observe'
  | 'play_text'
  | 'orbit_card'
  | 'bump_button'
  | 'wander';

export class AgentBehaviour {
  public x = 0;
  public y = 0;
  public vx = 0;
  public vy = 0;
  public lookX = 1;
  public lookY = 0;
  public excitement = 0;

  private behavior: SubBehavior = 'observe';
  private lastBehavior: SubBehavior = 'wander';
  private stateTimer = 0;
  private stateDuration = 1.4;
  private subStage = 0;

  // Waypoints & active interaction references
  private targetX = 0;
  private targetY = 0;
  private curveBias = 0;
  private activeTextGroup: InteractiveTextGroup | null = null;
  private activeCardRect: DOMRect | null = null;
  private orbitStartAngle = 0;
  private orbitAngle = 0;
  private orbitSpan = 1.8;
  private activeBumpEl: HTMLElement | null = null;
  private textMode: 'push' | 'knock' | 'drag' = 'knock';
  private dragOriginX = 0;
  private dragOriginY = 0;

  public spawnAt(x: number, y: number): void {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.lookX = 0;
    this.lookY = 0;
    this.excitement = 0.25;
    this.behavior = 'observe';
    this.lastBehavior = 'wander';
    this.stateTimer = 0;
    this.stateDuration = 0.65;
    this.subStage = 0;
    this.clearTargets();
  }

  public stopInteractions(): void {
    textInteractionManager.releaseAll();
    this.clearTargets();
    this.excitement = 0;
  }

  private clearTargets(): void {
    this.activeTextGroup = null;
    this.activeCardRect = null;
    this.activeBumpEl = null;
  }

  private clampToViewport(px: number, py: number): { x: number; y: number } {
    const pad = 48;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    return {
      x: Math.max(pad, Math.min(vw - pad, px)),
      y: Math.max(pad + 20, Math.min(vh - pad, py)),
    };
  }

  private pickNextBehavior(): void {
    this.clearTargets();
    textInteractionManager.releaseDrag();
    this.stateTimer = 0;
    this.subStage = 0;

    const visibleTexts = textInteractionManager.getVisibleTextGroups();
    const visibleCards = textInteractionManager.getVisibleAgentTargets('card');
    const visibleButtons = [
      ...textInteractionManager.getVisibleAgentTargets('button'),
      ...textInteractionManager.getVisibleAgentTargets('skill'),
    ];

    const pool: SubBehavior[] = ['observe', 'wander'];
    if (visibleTexts.length > 0) {
      pool.push('play_text', 'play_text');
    }
    if (visibleCards.length > 0) {
      pool.push('orbit_card');
    }
    if (visibleButtons.length > 0) {
      pool.push('bump_button');
    }

    // Avoid repeating the same behavior back-to-back
    const filtered = pool.filter((b) => b !== this.lastBehavior);
    const chosen = filtered[Math.floor(Math.random() * filtered.length)] ?? 'observe';

    this.behavior = chosen;
    this.lastBehavior = chosen;

    if (chosen === 'observe') {
      this.stateDuration = 1.4 + Math.random() * 1.4;
      this.excitement = 0.05;
      return;
    }

    if (chosen === 'play_text' && visibleTexts.length > 0) {
      const group = visibleTexts[Math.floor(Math.random() * visibleTexts.length)];
      this.activeTextGroup = group;
      const validLetters = group.letters.filter(
        (l) => l.textContent && l.textContent.trim() !== '',
      );
      const letter =
        validLetters[Math.floor(Math.random() * validLetters.length)] ?? group.letters[0];
      const rect = letter.getBoundingClientRect();
      const clamped = this.clampToViewport(
        rect.left + rect.width * 0.5,
        rect.top + rect.height * 0.5,
      );
      this.targetX = clamped.x;
      this.targetY = clamped.y;
      this.curveBias = (Math.random() > 0.5 ? 1 : -1) * (0.28 + Math.random() * 0.24);
      const modes: Array<'push' | 'knock' | 'drag'> = ['knock', 'push', 'drag'];
      this.textMode = modes[Math.floor(Math.random() * modes.length)];
      this.stateDuration = 4.6;
      return;
    }

    if (chosen === 'orbit_card' && visibleCards.length > 0) {
      const card = visibleCards[Math.floor(Math.random() * visibleCards.length)];
      const rect = card.getBoundingClientRect();
      this.activeCardRect = rect;
      this.orbitStartAngle = Math.random() * Math.PI * 2;
      this.orbitAngle = this.orbitStartAngle;
      this.orbitSpan = (Math.random() > 0.5 ? 1 : -1) * (1.5 + Math.random() * 1.2);
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const rx = Math.min(rect.width * 0.48, 220);
      const ry = Math.min(rect.height * 0.48, 150);
      const clamped = this.clampToViewport(
        cx + Math.cos(this.orbitAngle) * rx,
        cy + Math.sin(this.orbitAngle) * ry,
      );
      this.targetX = clamped.x;
      this.targetY = clamped.y;
      this.curveBias = (Math.random() - 0.5) * 0.4;
      this.stateDuration = 4.2;
      return;
    }

    if (chosen === 'bump_button' && visibleButtons.length > 0) {
      const el = visibleButtons[Math.floor(Math.random() * visibleButtons.length)];
      this.activeBumpEl = el;
      const rect = el.getBoundingClientRect();
      const clamped = this.clampToViewport(
        rect.left + rect.width * 0.5,
        rect.top + rect.height * 0.5,
      );
      this.targetX = clamped.x;
      this.targetY = clamped.y;
      this.curveBias = (Math.random() > 0.5 ? 1 : -1) * 0.32;
      this.stateDuration = 3.5;
      return;
    }

    // Default calm wander waypoint in viewport negative space
    this.behavior = 'wander';
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const marginX = Math.min(180, vw * 0.14);
    const marginY = Math.min(140, vh * 0.16);
    const clamped = this.clampToViewport(
      marginX + Math.random() * Math.max(100, vw - marginX * 2),
      marginY + Math.random() * Math.max(100, vh - marginY * 2),
    );
    this.targetX = clamped.x;
    this.targetY = clamped.y;
    this.curveBias = (Math.random() > 0.5 ? 1 : -1) * (0.3 + Math.random() * 0.35);
    this.stateDuration = 3.2;
  }

  private steerToward(
    tx: number,
    ty: number,
    dt: number,
    maxSpeed: number,
    curve = 0,
  ): number {
    const dx = tx - this.x;
    const dy = ty - this.y;
    const dist = Math.hypot(dx, dy);

    if (dist > 0.5) {
      const dirX = dx / dist;
      const dirY = dy / dist;

      // Smooth curved arc approach that fades as agent nears destination
      const arcStrength = curve * Math.min(dist / 160, 1);
      const steerDirX = dirX - dirY * arcStrength;
      const steerDirY = dirY + dirX * arcStrength;
      const norm = Math.hypot(steerDirX, steerDirY) || 1;

      // Graceful deceleration envelope inside 120px
      const desiredSpeed = maxSpeed * Math.min(dist / 115, 1);
      const desiredVx = (steerDirX / norm) * desiredSpeed;
      const desiredVy = (steerDirY / norm) * desiredSpeed;

      const accel = 1 - Math.exp(-5.4 * dt);
      this.vx += (desiredVx - this.vx) * accel;
      this.vy += (desiredVy - this.vy) * accel;

      this.lookX += (dirX - this.lookX) * Math.min(dt * 8, 1);
      this.lookY += (dirY - this.lookY) * Math.min(dt * 8, 1);
    } else {
      this.vx *= Math.exp(-8 * dt);
      this.vy *= Math.exp(-8 * dt);
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Gentle elastic viewport boundary bounce
    const pad = 34;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    if (this.x < pad) {
      this.x = pad;
      this.vx = Math.abs(this.vx) * 0.55;
    } else if (this.x > vw - pad) {
      this.x = vw - pad;
      this.vx = -Math.abs(this.vx) * 0.55;
    }
    if (this.y < pad + 18) {
      this.y = pad + 18;
      this.vy = Math.abs(this.vy) * 0.55;
    } else if (this.y > vh - pad) {
      this.y = vh - pad;
      this.vy = -Math.abs(this.vy) * 0.55;
    }

    return dist;
  }

  public stepExploring(dt: number): AgentPose {
    this.stateTimer += dt;
    let emitTrail = true;

    if (this.behavior === 'observe') {
      emitTrail = false;
      this.vx *= Math.exp(-6 * dt);
      this.vy *= Math.exp(-6 * dt);
      this.x += this.vx * dt;
      this.y += this.vy * dt;

      // Curious gentle glance left and right while resting
      this.lookX = Math.sin(this.stateTimer * 2.1) * 0.75;
      this.lookY = Math.cos(this.stateTimer * 1.4) * 0.25;
      this.excitement = 0.08;

      if (this.stateTimer >= this.stateDuration) {
        this.pickNextBehavior();
      }
    } else if (this.behavior === 'wander') {
      const dist = this.steerToward(this.targetX, this.targetY, dt, 185, this.curveBias);
      this.excitement = 0.22;
      if (dist < 14 || this.stateTimer >= this.stateDuration) {
        this.pickNextBehavior();
      }
    } else if (this.behavior === 'play_text') {
      if (this.subStage === 0) {
        // Glide to the chosen heading letter
        const dist = this.steerToward(this.targetX, this.targetY, dt, 210, this.curveBias);
        this.excitement = 0.38;
        if (dist < 18) {
          this.subStage = 1;
          this.stateTimer = 0;
        } else if (this.stateTimer > 3.2) {
          this.pickNextBehavior();
        }
      } else if (this.subStage === 1) {
        // Brief curious pause before nudging
        emitTrail = false;
        this.vx *= Math.exp(-9 * dt);
        this.vy *= Math.exp(-9 * dt);
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.excitement = 0.55;

        if (this.stateTimer >= 0.28) {
          if (this.activeTextGroup) {
            const hit = textInteractionManager.disturbGroupLetters(
              this.activeTextGroup,
              this.x,
              this.y,
              this.textMode,
            );
            if (hit && this.textMode === 'drag') {
              this.dragOriginX = hit.targetX;
              this.dragOriginY = hit.targetY;
              const angle = Math.random() * Math.PI * 2;
              this.targetX = this.dragOriginX + Math.cos(angle) * 18;
              this.targetY = this.dragOriginY + Math.sin(angle) * 14 - 8;
            } else {
              // Playful little recoil hop after knocking a letter
              this.vx += (Math.random() - 0.5) * 90;
              this.vy -= 48 + Math.random() * 35;
            }
          }
          this.subStage = 2;
          this.stateTimer = 0;
        }
      } else if (this.subStage === 2) {
        if (this.textMode === 'drag' && this.stateTimer < 0.42) {
          this.steerToward(this.targetX, this.targetY, dt, 95, 0);
          textInteractionManager.updateDraggedLetter(
            this.x - this.dragOriginX,
            this.y - this.dragOriginY,
          );
          this.excitement = 0.72;
        } else {
          if (this.textMode === 'drag') {
            textInteractionManager.releaseDrag();
          }
          // Hover & watch the letters spring back cleanly
          emitTrail = false;
          this.vx *= Math.exp(-6.5 * dt);
          this.vy *= Math.exp(-6.5 * dt);
          this.x += this.vx * dt;
          this.y += this.vy * dt;
          this.excitement = 0.22;

          if (this.stateTimer >= 1.15) {
            this.pickNextBehavior();
          }
        }
      }
    } else if (this.behavior === 'orbit_card') {
      const rect = this.activeCardRect;
      if (!rect) {
        this.pickNextBehavior();
      } else if (this.subStage === 0) {
        const dist = this.steerToward(this.targetX, this.targetY, dt, 200, this.curveBias);
        this.excitement = 0.3;
        if (dist < 20 || this.stateTimer > 2.6) {
          this.subStage = 1;
          this.stateTimer = 0;
        }
      } else {
        // Trace a graceful partial orbit around the project card perimeter
        const duration = 2.4;
        const t = Math.min(this.stateTimer / duration, 1);
        const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        this.orbitAngle = this.orbitStartAngle + this.orbitSpan * eased;

        const cx = rect.left + rect.width * 0.5;
        const cy = rect.top + rect.height * 0.5;
        const rx = Math.min(rect.width * 0.49, 240);
        const ry = Math.min(rect.height * 0.49, 155);
        const pt = this.clampToViewport(
          cx + Math.cos(this.orbitAngle) * rx,
          cy + Math.sin(this.orbitAngle) * ry,
        );
        this.steerToward(pt.x, pt.y, dt, 190, 0);
        this.excitement = 0.4;

        if (t >= 1) {
          this.pickNextBehavior();
        }
      }
    } else if (this.behavior === 'bump_button') {
      if (this.subStage === 0) {
        const dist = this.steerToward(this.targetX, this.targetY, dt, 210, this.curveBias);
        this.excitement = 0.42;
        if (dist < 22) {
          if (this.activeBumpEl) {
            textInteractionManager.bumpElement(
              this.activeBumpEl,
              this.vx || 1,
              this.vy || -0.4,
            );
          }
          // Gentle elastic bounce back off the button
          this.vx = -this.vx * 0.68 + (Math.random() - 0.5) * 50;
          this.vy = -this.vy * 0.68 - 35;
          this.subStage = 1;
          this.stateTimer = 0;
        } else if (this.stateTimer > 2.8) {
          this.pickNextBehavior();
        }
      } else {
        emitTrail = false;
        this.vx *= Math.exp(-5.5 * dt);
        this.vy *= Math.exp(-5.5 * dt);
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.excitement = 0.25;

        if (this.stateTimer >= 0.95) {
          this.pickNextBehavior();
        }
      }
    }

    return {
      x: this.x,
      y: this.y,
      vx: this.vx,
      vy: this.vy,
      lookX: this.lookX,
      lookY: this.lookY,
      excitement: this.excitement,
      emitTrail,
    };
  }

  /**
   * Swift, silky return glide directly back toward the cursor's restore coordinates.
   */
  public stepReturning(
    dt: number,
    targetX: number,
    targetY: number,
  ): { pose: AgentPose; arrived: boolean } {
    const dx = targetX - this.x;
    const dy = targetY - this.y;
    const dist = Math.hypot(dx, dy);

    // High-responsiveness damped pursuit so return feels nimble, never sluggish
    const pull = 1 - Math.exp(-15 * dt);
    const nextX = this.x + dx * pull;
    const nextY = this.y + dy * pull;
    this.vx = (nextX - this.x) / Math.max(dt, 0.008);
    this.vy = (nextY - this.y) / Math.max(dt, 0.008);
    this.x = nextX;
    this.y = nextY;

    if (dist > 1) {
      this.lookX = dx / dist;
      this.lookY = dy / dist;
    }

    const arrived = dist < 8;
    if (arrived) {
      this.x = targetX;
      this.y = targetY;
      this.vx = 0;
      this.vy = 0;
    }

    return {
      arrived,
      pose: {
        x: this.x,
        y: this.y,
        vx: this.vx,
        vy: this.vy,
        lookX: this.lookX,
        lookY: this.lookY,
        excitement: 0.45,
        emitTrail: false,
      },
    };
  }
}
