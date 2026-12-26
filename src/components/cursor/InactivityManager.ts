export interface Point2D {
  x: number;
  y: number;
}

export interface InactivityManagerOptions {
  inactivityDelayMs?: number;
  isBlocked: () => boolean;
  onInactive: (lastPointer: Point2D) => void;
  onActive: (pointer: Point2D, pointerMoved: boolean) => void;
  onVisibilityChange?: (hidden: boolean) => void;
}

function isEditableElement(el: Element | null): boolean {
  if (!el) return false;
  const tag = el.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (el instanceof HTMLElement && el.isContentEditable) return true;
  return false;
}

export class InactivityManager {
  private delayMs: number;
  private isBlocked: () => boolean;
  private onInactive: (lastPointer: Point2D) => void;
  private onActive: (pointer: Point2D, pointerMoved: boolean) => void;
  private onVisibilityChange?: (hidden: boolean) => void;

  private timerId: number | null = null;
  private isInactive = false;
  private hasPointer = false;
  private lastPointer: Point2D = { x: -100, y: -100 };
  private disposed = false;

  constructor(options: InactivityManagerOptions) {
    this.delayMs = options.inactivityDelayMs ?? 7000;
    this.isBlocked = options.isBlocked;
    this.onInactive = options.onInactive;
    this.onActive = options.onActive;
    this.onVisibilityChange = options.onVisibilityChange;

    this.bind();
    this.resetTimer();
  }

  public setDelay(ms: number): void {
    this.delayMs = Math.max(1500, ms);
    if (!this.isInactive) {
      this.resetTimer();
    }
  }

  public getLastPointer(): Point2D {
    return this.lastPointer;
  }

  public notifyBlockedStateChanged(blocked: boolean): void {
    if (blocked) {
      this.clearTimer();
      if (this.isInactive) {
        this.isInactive = false;
        this.onActive(this.lastPointer, false);
      }
    } else if (!this.isInactive) {
      this.resetTimer();
    }
  }

  private bind(): void {
    window.addEventListener('pointermove', this.handlePointerMove, { passive: true });
    window.addEventListener('pointerdown', this.handleActivity, { passive: true });
    window.addEventListener('click', this.handleActivity, { passive: true });
    window.addEventListener('keydown', this.handleActivity, { passive: true });
    window.addEventListener('wheel', this.handleActivity, { passive: true });
    window.addEventListener('scroll', this.handleActivity, { passive: true });
    window.addEventListener('touchstart', this.handleActivity, { passive: true });
    document.addEventListener('visibilitychange', this.handleVisibility);
  }

  private clearTimer(): void {
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  private resetTimer(): void {
    if (this.disposed) return;
    this.clearTimer();

    if (document.hidden || this.isBlocked()) return;

    this.timerId = window.setTimeout(() => {
      this.timerId = null;
      if (this.disposed) return;

      if (
        document.hidden ||
        this.isBlocked() ||
        !this.hasPointer ||
        isEditableElement(document.activeElement)
      ) {
        this.resetTimer();
        return;
      }

      // Ensure last pointer is safely inside the viewport before transforming
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      if (
        this.lastPointer.x < 4 ||
        this.lastPointer.x > vw - 4 ||
        this.lastPointer.y < 4 ||
        this.lastPointer.y > vh - 4
      ) {
        this.resetTimer();
        return;
      }

      this.isInactive = true;
      this.onInactive({ x: this.lastPointer.x, y: this.lastPointer.y });
    }, this.delayMs);
  }

  private handlePointerMove = (e: PointerEvent): void => {
    if (e.pointerType !== 'mouse') return;

    const dx = e.clientX - this.lastPointer.x;
    const dy = e.clientY - this.lastPointer.y;
    const movedEnough = !this.hasPointer || dx * dx + dy * dy >= 4;

    this.lastPointer.x = e.clientX;
    this.lastPointer.y = e.clientY;
    this.hasPointer = true;

    if (!movedEnough) return;

    if (this.isInactive) {
      this.isInactive = false;
      this.onActive({ x: this.lastPointer.x, y: this.lastPointer.y }, true);
    }
    this.resetTimer();
  };

  private handleActivity = (): void => {
    if (this.isInactive) {
      this.isInactive = false;
      this.onActive({ x: this.lastPointer.x, y: this.lastPointer.y }, false);
    }
    this.resetTimer();
  };

  private handleVisibility = (): void => {
    const hidden = document.hidden;
    this.onVisibilityChange?.(hidden);
    if (hidden) {
      this.clearTimer();
      if (this.isInactive) {
        this.isInactive = false;
        this.onActive({ x: this.lastPointer.x, y: this.lastPointer.y }, false);
      }
    } else {
      this.resetTimer();
    }
  };

  public dispose(): void {
    this.disposed = true;
    this.clearTimer();
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerdown', this.handleActivity);
    window.removeEventListener('click', this.handleActivity);
    window.removeEventListener('keydown', this.handleActivity);
    window.removeEventListener('wheel', this.handleActivity);
    window.removeEventListener('scroll', this.handleActivity);
    window.removeEventListener('touchstart', this.handleActivity);
    document.removeEventListener('visibilitychange', this.handleVisibility);
  }
}
