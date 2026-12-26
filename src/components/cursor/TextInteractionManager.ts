export interface InteractiveTextGroup {
  id: string;
  container: HTMLElement;
  letters: HTMLSpanElement[];
}

interface SpringBody {
  el: HTMLElement;
  x: number;
  y: number;
  rot: number;
  vx: number;
  vy: number;
  vrot: number;
  dragged: boolean;
  dragTargetX: number;
  dragTargetY: number;
}

class TextInteractionManagerImpl {
  private groups = new Map<string, InteractiveTextGroup>();
  private springs = new Map<HTMLElement, SpringBody>();
  private draggedEl: HTMLElement | null = null;

  public registerGroup(
    id: string,
    container: HTMLElement,
    letters: HTMLSpanElement[],
  ): void {
    this.groups.set(id, { id, container, letters });
  }

  public unregisterGroup(id: string): void {
    const group = this.groups.get(id);
    if (group) {
      for (const letter of group.letters) {
        this.resetElementImmediate(letter);
      }
      this.groups.delete(id);
    }
  }

  public getVisibleTextGroups(): InteractiveTextGroup[] {
    const vh = window.innerHeight;
    const vw = window.innerWidth;
    const visible: InteractiveTextGroup[] = [];

    this.groups.forEach((group) => {
      if (!group.container.isConnected || group.letters.length === 0) return;
      const rect = group.container.getBoundingClientRect();
      if (
        rect.width > 0 &&
        rect.height > 0 &&
        rect.bottom > 80 &&
        rect.top < vh - 80 &&
        rect.right > 40 &&
        rect.left < vw - 40
      ) {
        visible.push(group);
      }
    });

    return visible;
  }

  public getVisibleAgentTargets(
    kind: 'card' | 'button' | 'skill',
  ): HTMLElement[] {
    const vh = window.innerHeight;
    const vw = window.innerWidth;
    const nodes = document.querySelectorAll<HTMLElement>(
      `[data-agent-target="${kind}"]`,
    );
    const visible: HTMLElement[] = [];

    nodes.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (
        rect.width > 12 &&
        rect.height > 12 &&
        rect.bottom > 70 &&
        rect.top < vh - 70 &&
        rect.right > 30 &&
        rect.left < vw - 30
      ) {
        visible.push(el);
      }
    });

    return visible;
  }

  private getOrCreateSpring(el: HTMLElement): SpringBody {
    let body = this.springs.get(el);
    if (!body) {
      body = {
        el,
        x: 0,
        y: 0,
        rot: 0,
        vx: 0,
        vy: 0,
        vrot: 0,
        dragged: false,
        dragTargetX: 0,
        dragTargetY: 0,
      };
      el.style.willChange = 'transform';
      this.springs.set(el, body);
    }
    return body;
  }

  /**
   * Gently disturbs a few approved letters inside a specific text group near (x, y).
   */
  public disturbGroupLetters(
    group: InteractiveTextGroup,
    originX: number,
    originY: number,
    mode: 'push' | 'knock' | 'drag',
  ): { targetX: number; targetY: number } | null {
    if (!group.container.isConnected) return null;

    const candidates: Array<{
      el: HTMLSpanElement;
      cx: number;
      cy: number;
      dist: number;
    }> = [];

    for (const letter of group.letters) {
      if (!letter.textContent || letter.textContent.trim() === '') continue;
      const r = letter.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) continue;
      const cx = r.left + r.width * 0.5;
      const cy = r.top + r.height * 0.5;
      const dist = Math.hypot(cx - originX, cy - originY);
      candidates.push({ el: letter, cx, cy, dist });
    }

    if (candidates.length === 0) return null;
    candidates.sort((a, b) => a.dist - b.dist);

    if (mode === 'knock') {
      const chosen = candidates[0];
      const body = this.getOrCreateSpring(chosen.el);
      const angle = Math.atan2(chosen.cy - originY, chosen.cx - originX);
      const kick = 150 + Math.random() * 75;
      body.vx += Math.cos(angle) * kick + (Math.random() - 0.5) * 45;
      body.vy += Math.sin(angle) * kick - 85 - Math.random() * 55;
      body.vrot += (Math.random() > 0.5 ? 1 : -1) * (160 + Math.random() * 140);
      return { targetX: chosen.cx, targetY: chosen.cy };
    }

    if (mode === 'drag') {
      const chosen = candidates[0];
      this.releaseDrag();
      const body = this.getOrCreateSpring(chosen.el);
      body.dragged = true;
      body.dragTargetX = 0;
      body.dragTargetY = 0;
      this.draggedEl = chosen.el;
      return { targetX: chosen.cx, targetY: chosen.cy };
    }

    // 'push': disturb 2 to 4 nearby letters softly
    const count = Math.min(candidates.length, 2 + Math.floor(Math.random() * 3));
    for (let i = 0; i < count; i++) {
      const c = candidates[i];
      if (c.dist > 110 && i > 0) break;
      const body = this.getOrCreateSpring(c.el);
      const angle = Math.atan2(c.cy - originY, c.cx - originX);
      const falloff = 1 - i / Math.max(count, 1) * 0.45;
      const push = (95 + Math.random() * 55) * falloff;
      body.vx += Math.cos(angle) * push;
      body.vy += Math.sin(angle) * push - 35 * falloff;
      body.vrot += (Math.random() - 0.5) * 180 * falloff;
    }

    return { targetX: candidates[0].cx, targetY: candidates[0].cy };
  }

  public updateDraggedLetter(offsetX: number, offsetY: number): void {
    if (!this.draggedEl) return;
    const body = this.springs.get(this.draggedEl);
    if (!body || !body.dragged) return;
    // Clamp temporary letter tug so layout remains legible and restrained
    const maxOffset = 14;
    const len = Math.hypot(offsetX, offsetY);
    const scale = len > maxOffset ? maxOffset / len : 1;
    body.dragTargetX = offsetX * scale;
    body.dragTargetY = offsetY * scale;
  }

  public releaseDrag(): void {
    if (!this.draggedEl) return;
    const body = this.springs.get(this.draggedEl);
    if (body) {
      body.dragged = false;
      body.dragTargetX = 0;
      body.dragTargetY = 0;
    }
    this.draggedEl = null;
  }

  /**
   * Gently nudges a button or skill item purely visually via transform (never activates it).
   */
  public bumpElement(el: HTMLElement, dirX: number, dirY: number): void {
    if (!el.isConnected) return;
    const body = this.getOrCreateSpring(el);
    const len = Math.hypot(dirX, dirY) || 1;
    body.vx += (dirX / len) * 68;
    body.vy += (dirY / len) * 52;
    body.vrot += (dirX >= 0 ? 1 : -1) * 14;
  }

  public releaseAll(): void {
    this.releaseDrag();
  }

  public hasActiveSprings(): boolean {
    return this.springs.size > 0;
  }

  /**
   * Steps spring restoration for any temporarily displaced elements.
   * Zero work when idle.
   */
  public stepSprings(dt: number, fastReturn: boolean): void {
    if (this.springs.size === 0) return;

    const stiffness = fastReturn ? 270 : 145;
    const damping = fastReturn ? 19 : 11.2;
    const rotStiffness = fastReturn ? 240 : 125;
    const rotDamping = fastReturn ? 18 : 10.5;

    const toClear: HTMLElement[] = [];

    this.springs.forEach((body, el) => {
      if (!el.isConnected) {
        toClear.push(el);
        return;
      }

      const targetX = body.dragged ? body.dragTargetX : 0;
      const targetY = body.dragged ? body.dragTargetY : 0;
      const targetRot = body.dragged ? body.dragTargetX * 0.55 : 0;

      const ax = (targetX - body.x) * stiffness - body.vx * damping;
      const ay = (targetY - body.y) * stiffness - body.vy * damping;
      const arot = (targetRot - body.rot) * rotStiffness - body.vrot * rotDamping;

      body.vx += ax * dt;
      body.vy += ay * dt;
      body.vrot += arot * dt;

      body.x += body.vx * dt;
      body.y += body.vy * dt;
      body.rot += body.vrot * dt;

      // Clamp safety so nothing ever flies off-screen
      body.x = Math.max(-28, Math.min(28, body.x));
      body.y = Math.max(-24, Math.min(24, body.y));
      body.rot = Math.max(-26, Math.min(26, body.rot));

      if (
        !body.dragged &&
        Math.abs(body.x) < 0.06 &&
        Math.abs(body.y) < 0.06 &&
        Math.abs(body.rot) < 0.08 &&
        Math.abs(body.vx) < 0.35 &&
        Math.abs(body.vy) < 0.35 &&
        Math.abs(body.vrot) < 0.5
      ) {
        toClear.push(el);
      } else {
        el.style.transform = `translate3d(${body.x.toFixed(2)}px, ${body.y.toFixed(2)}px, 0) rotate(${body.rot.toFixed(2)}deg)`;
      }
    });

    for (const el of toClear) {
      this.resetElementImmediate(el);
    }
  }

  public resetAllImmediate(): void {
    this.draggedEl = null;
    const all = Array.from(this.springs.keys());
    for (const el of all) {
      this.resetElementImmediate(el);
    }
  }

  private resetElementImmediate(el: HTMLElement): void {
    el.style.transform = '';
    el.style.willChange = '';
    this.springs.delete(el);
  }
}

export const textInteractionManager = new TextInteractionManagerImpl();
