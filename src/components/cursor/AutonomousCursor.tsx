import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { InactivityManager } from './InactivityManager';
import { CursorParticleSystem } from './CursorParticleSystem';
import { AgentBehaviour } from './AgentBehaviour';
import { textInteractionManager } from './TextInteractionManager';

type CursorVariant = 'default' | 'button' | 'link' | 'project' | 'particle';
type AgentMode =
  | 'NORMAL'
  | 'DISINTEGRATING'
  | 'EXPLORING'
  | 'RETURNING'
  | 'REFORMING';

interface AutonomousCursorProps {
  isOverParticleHead: boolean;
  isModalOpen: boolean;
  inactivityDelayMs?: number;
}

export function AutonomousCursor({
  isOverParticleHead,
  isModalOpen,
  inactivityDelayMs = 7000,
}: AutonomousCursorProps) {
  const reducedMotion = useReducedMotion();
  const [enabled, setEnabled] = useState(false);

  const dotRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const headHoverRef = useRef(isOverParticleHead);
  headHoverRef.current = isOverParticleHead;

  const modalOpenRef = useRef(isModalOpen);
  modalOpenRef.current = isModalOpen;

  const inactivityRef = useRef<InactivityManager | null>(null);

  // Enable strictly on fine-pointer desktop/laptop devices with motion allowed
  useEffect(() => {
    if (reducedMotion || typeof window === 'undefined' || !window.matchMedia) {
      setEnabled(false);
      document.body.classList.remove('custom-cursor-active');
      textInteractionManager.resetAllImmediate();
      return;
    }

    const mq = window.matchMedia('(pointer: fine)');
    const updateEnabled = () => {
      const fine = mq.matches && window.innerWidth >= 768;
      setEnabled(fine);
      document.body.classList.toggle('custom-cursor-active', fine);
    };

    updateEnabled();
    mq.addEventListener('change', updateEnabled);
    window.addEventListener('resize', updateEnabled, { passive: true });

    return () => {
      mq.removeEventListener('change', updateEnabled);
      window.removeEventListener('resize', updateEnabled);
      document.body.classList.remove('custom-cursor-active');
    };
  }, [reducedMotion]);

  // Propagate modal open/close guard to InactivityManager immediately
  useEffect(() => {
    inactivityRef.current?.notifyBlockedStateChanged(isModalOpen);
  }, [isModalOpen]);

  useEffect(() => {
    inactivityRef.current?.setDelay(inactivityDelayMs);
  }, [inactivityDelayMs]);

  useEffect(() => {
    if (!enabled) return;

    const dot = dotRef.current;
    const ring = ringRef.current;
    const canvas = canvasRef.current;
    if (!dot || !ring || !canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cores = navigator.hardwareConcurrency || 4;
    const particleSystem = new CursorParticleSystem(cores <= 4 ? 30 : 44);
    const behaviour = new AgentBehaviour();

    let mode: AgentMode = 'NORMAL';
    let phaseElapsed = 0;
    let tabHidden = document.hidden;

    // Normal cursor tracking state
    let targetX = -100;
    let targetY = -100;
    let ringX = -100;
    let ringY = -100;
    let originX = -100;
    let originY = -100;
    let returnTargetX = -100;
    let returnTargetY = -100;
    let pointerVisible = false;
    let pressed = false;
    let domVariant: CursorVariant = 'default';
    let appliedVariant: CursorVariant = 'default';
    let lastTime = performance.now();
    let rafId = 0;
    let canvasW = 0;
    let canvasH = 0;
    let dpr = 1;

    const resizeCanvas = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvasW = window.innerWidth;
      canvasH = window.innerHeight;
      canvas.width = Math.floor(canvasW * dpr);
      canvas.height = Math.floor(canvasH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resizeCanvas();

    const setDomCursorVisible = (show: boolean) => {
      const val = show && pointerVisible ? '1' : '0';
      dot.style.opacity = val;
      ring.style.opacity = val;
    };

    const resolveDomVariant = (target: EventTarget | null): CursorVariant => {
      if (!(target instanceof Element)) return 'default';
      const custom = target.closest<HTMLElement>('[data-cursor]');
      if (custom) {
        const val = custom.dataset.cursor;
        if (val === 'button' || val === 'link' || val === 'project' || val === 'particle') {
          return val;
        }
      }
      if (target.closest('button, [role="button"]')) return 'button';
      if (target.closest('a[href]')) return 'link';
      return 'default';
    };

    const applyRingStyle = (variant: CursorVariant, isDown: boolean) => {
      let scale = 1;
      let borderColor = 'rgba(245, 245, 245, 0.38)';
      let borderStyle = 'solid';
      let bgColor = 'transparent';
      let dotScale = 1;
      let dotColor = '#F5F5F5';

      if (variant === 'button') {
        scale = 1.42;
        borderColor = 'rgba(139, 156, 255, 0.72)';
        bgColor = 'rgba(139, 156, 255, 0.06)';
        dotScale = 0.75;
        dotColor = '#8B9CFF';
      } else if (variant === 'link') {
        scale = 1.28;
        borderColor = 'rgba(245, 245, 245, 0.65)';
        dotScale = 0.85;
      } else if (variant === 'project') {
        scale = 1.52;
        borderColor = 'rgba(139, 156, 255, 0.62)';
        bgColor = 'rgba(139, 156, 255, 0.04)';
        dotScale = 0.9;
      } else if (variant === 'particle') {
        scale = 1.35;
        borderColor = 'rgba(139, 156, 255, 0.68)';
        borderStyle = 'dashed';
        dotScale = 1.15;
        dotColor = '#8B9CFF';
      }

      if (isDown) {
        scale *= 0.82;
        dotScale *= 1.3;
      }

      ring.style.borderColor = borderColor;
      ring.style.borderStyle = borderStyle;
      ring.style.backgroundColor = bgColor;
      ring.dataset.scale = String(scale);
      dot.style.backgroundColor = dotColor;
      dot.dataset.scale = String(dotScale);
    };

    applyRingStyle('default', false);

    // Initialize inactivity manager (default 7 seconds)
    const inactivityManager = new InactivityManager({
      inactivityDelayMs,
      isBlocked: () => modalOpenRef.current || !pointerVisible,
      onInactive: (lastPos) => {
        if (mode !== 'NORMAL') return;
        originX = lastPos.x;
        originY = lastPos.y;
        returnTargetX = lastPos.x;
        returnTargetY = lastPos.y;

        // Seed exact particle coordinates from current DOM cursor ring & dot (seamless zero-jump handoff)
        particleSystem.seedFromCursor(targetX, targetY, ringX, ringY);
        behaviour.spawnAt(originX, originY);

        mode = 'DISINTEGRATING';
        phaseElapsed = 0;
        setDomCursorVisible(false);
      },
      onActive: (pointer, pointerMoved) => {
        if (mode === 'NORMAL') return;
        behaviour.stopInteractions();

        // Return smoothly to the last recorded cursor position (or live pointer if actively moving)
        returnTargetX = pointerMoved ? pointer.x : originX;
        returnTargetY = pointerMoved ? pointer.y : originY;

        if (mode === 'DISINTEGRATING') {
          // If woken mid-disintegration, reform directly without awkward jump
          mode = 'REFORMING';
          phaseElapsed = 0;
        } else if (mode === 'EXPLORING') {
          mode = 'RETURNING';
          phaseElapsed = 0;
        }
      },
      onVisibilityChange: (hidden) => {
        tabHidden = hidden;
        if (hidden) {
          textInteractionManager.resetAllImmediate();
          ctx.clearRect(0, 0, canvasW, canvasH);
          mode = 'NORMAL';
          setDomCursorVisible(true);
        } else {
          lastTime = performance.now();
        }
      },
    });
    inactivityRef.current = inactivityManager;

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      targetX = e.clientX;
      targetY = e.clientY;

      if (!pointerVisible) {
        ringX = targetX;
        ringY = targetY;
        pointerVisible = true;
        if (mode === 'NORMAL') {
          setDomCursorVisible(true);
        }
      }

      // If agent is currently returning/reforming, smoothly converge onto user's live pointer
      if (mode === 'RETURNING' || mode === 'REFORMING') {
        returnTargetX = targetX;
        returnTargetY = targetY;
      }

      domVariant = resolveDomVariant(e.target);
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      pressed = true;
      const effective: CursorVariant =
        domVariant !== 'default' ? domVariant : headHoverRef.current ? 'particle' : 'default';
      applyRingStyle(effective, true);
    };

    const onPointerUp = () => {
      pressed = false;
      const effective: CursorVariant =
        domVariant !== 'default' ? domVariant : headHoverRef.current ? 'particle' : 'default';
      applyRingStyle(effective, false);
    };

    const onMouseLeave = () => {
      pointerVisible = false;
      setDomCursorVisible(false);
    };

    const DISINTEGRATE_DURATION = 0.68;
    const REFORM_DURATION = 0.28;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      if (tabHidden) return;

      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      // Always finish restoring any temporarily displaced letters/buttons smoothly
      if (textInteractionManager.hasActiveSprings()) {
        textInteractionManager.stepSprings(dt, mode !== 'EXPLORING');
      }

      if (mode === 'NORMAL') {
        const effective: CursorVariant =
          domVariant !== 'default' ? domVariant : headHoverRef.current ? 'particle' : 'default';
        if (effective !== appliedVariant) {
          appliedVariant = effective;
          applyRingStyle(effective, pressed);
        }

        const ringAlpha = 1 - Math.exp(-14.5 * dt);
        ringX += (targetX - ringX) * ringAlpha;
        ringY += (targetY - ringY) * ringAlpha;

        const ringScale = Number(ring.dataset.scale || '1');
        const dotScale = Number(dot.dataset.scale || '1');

        dot.style.transform = `translate3d(${targetX}px, ${targetY}px, 0) translate(-50%, -50%) scale(${dotScale})`;
        ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%) scale(${ringScale})`;
        return;
      }

      // Autonomous particle canvas modes (DOM cursor strictly hidden)
      ctx.clearRect(0, 0, canvasW, canvasH);
      phaseElapsed += dt;

      if (mode === 'DISINTEGRATING') {
        const progress = Math.min(phaseElapsed / DISINTEGRATE_DURATION, 1);
        particleSystem.stepDisintegrating(dt, progress, originX, originY, {
          x: originX,
          y: originY,
          vx: 0,
          vy: 0,
          lookX: 0,
          lookY: 0,
          excitement: 0.3,
          emitTrail: false,
        });
        particleSystem.render(ctx, 'DISINTEGRATING', progress);

        if (progress >= 1) {
          mode = 'EXPLORING';
          phaseElapsed = 0;
        }
        return;
      }

      if (mode === 'EXPLORING') {
        const pose = behaviour.stepExploring(dt);
        particleSystem.stepCharacter(dt, pose);
        particleSystem.render(ctx, 'EXPLORING', 1);
        return;
      }

      if (mode === 'RETURNING') {
        const { pose, arrived } = behaviour.stepReturning(
          dt,
          returnTargetX,
          returnTargetY,
        );
        particleSystem.stepCharacter(dt, pose);
        particleSystem.render(ctx, 'RETURNING', 1);

        if (arrived || phaseElapsed > 0.65) {
          mode = 'REFORMING';
          phaseElapsed = 0;
        }
        return;
      }

      if (mode === 'REFORMING') {
        const progress = Math.min(phaseElapsed / REFORM_DURATION, 1);
        particleSystem.stepReforming(dt, progress, returnTargetX, returnTargetY);
        particleSystem.render(ctx, 'REFORMING', progress);

        if (progress >= 1) {
          // Seamless final handoff back to DOM custom cursor at exact coordinates & scale
          ctx.clearRect(0, 0, canvasW, canvasH);
          targetX = returnTargetX;
          targetY = returnTargetY;
          ringX = returnTargetX;
          ringY = returnTargetY;
          domVariant = 'default';
          appliedVariant = 'default';
          applyRingStyle('default', pressed);

          dot.style.transform = `translate3d(${targetX}px, ${targetY}px, 0) translate(-50%, -50%) scale(1)`;
          ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%) scale(1)`;

          mode = 'NORMAL';
          phaseElapsed = 0;
          setDomCursorVisible(true);
        }
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('resize', resizeCanvas, { passive: true });
    document.addEventListener('mouseleave', onMouseLeave, { passive: true });

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      inactivityManager.dispose();
      inactivityRef.current = null;
      textInteractionManager.resetAllImmediate();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', resizeCanvas);
      document.removeEventListener('mouseleave', onMouseLeave);
    };
  }, [enabled, inactivityDelayMs]);

  if (!enabled) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[100] overflow-hidden">
      {/* Lightweight 2D particle layer for disintegration, character exploration & reformation */}
      <canvas ref={canvasRef} className="fixed inset-0 h-full w-full" />

      {/* Normal desktop custom cursor (hidden automatically whenever agent is active) */}
      <div
        ref={ringRef}
        className="fixed left-0 top-0 h-[26px] w-[26px] rounded-full border transition-[border-color,background-color] duration-150 ease-out will-change-transform"
        style={{ opacity: 0, borderWidth: '1px' }}
      />
      <div
        ref={dotRef}
        className="fixed left-0 top-0 h-[5px] w-[5px] rounded-full bg-[#F5F5F5] transition-[background-color] duration-150 ease-out will-change-transform"
        style={{ opacity: 0 }}
      />
    </div>
  );
}
