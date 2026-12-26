import { useEffect, useRef, useState } from 'react';
import { ParticleHeadEngine } from './ParticleSystem';
import { useReducedMotion } from '../../hooks/useReducedMotion';

interface ParticleHeadProps {
  formationActive: boolean;
  onReady?: () => void;
  onHeadHoverChange?: (hovering: boolean) => void;
}

/**
 * Algorithmic non-WebGL SVG point-cloud silhouette fallback so the signature
 * sculptural identity renders cleanly even if WebGL is unavailable.
 */
function StaticHeadFallback() {
  const dots: Array<{ cx: number; cy: number; r: number; opacity: number; accent: boolean }> = [];
  // Generate concentric sculptural point profile rings
  for (let row = 0; row < 34; row++) {
    const v = row / 33;
    const y = 44 + v * 312;
    let halfW = 0;
    if (v < 0.15) halfW = Math.sin((v / 0.15) * (Math.PI / 2)) * 88;
    else if (v < 0.56) halfW = 88 - (v - 0.15) * 32;
    else if (v < 0.74) halfW = 75 - ((v - 0.56) / 0.18) * 35;
    else if (v < 0.88) halfW = 38 + ((v - 0.74) / 0.14) * 6;
    else halfW = 44 + ((v - 0.88) / 0.12) * 54;

    const cols = Math.max(4, Math.round(halfW / 7.5));
    for (let c = -cols; c <= cols; c++) {
      const nx = c / Math.max(cols, 1);
      const x = 160 + nx * halfW;
      const edge = Math.abs(nx);
      const fadeBottom = v > 0.84 ? Math.max(0, 1 - (v - 0.84) / 0.16) : 1;
      const eyeHollow =
        Math.abs(v - 0.34) < 0.05 && Math.abs(Math.abs(nx) - 0.36) < 0.2 ? 0.35 : 1;
      dots.push({
        cx: x,
        cy: y,
        r: 1.05 + (1 - edge) * 0.65,
        opacity: (0.28 + (1 - edge * 0.55) * 0.62) * fadeBottom * eyeHollow,
        accent: edge > 0.86,
      });
    }
  }

  return (
    <div
      className="flex h-full w-full items-center justify-center"
      aria-label="Sculptural particle head silhouette"
    >
      <svg
        viewBox="0 0 320 400"
        className="h-[72%] max-h-[540px] w-auto opacity-90"
        role="img"
        aria-label="Three-dimensional point cloud sculpture of a human head"
      >
        {dots.map((d, i) => (
          <circle
            key={i}
            cx={d.cx}
            cy={d.cy}
            r={d.r}
            fill={d.accent ? '#8B9CFF' : '#F5F5F5'}
            fillOpacity={d.opacity}
          />
        ))}
      </svg>
    </div>
  );
}

export function ParticleHead({
  formationActive,
  onReady,
  onHeadHoverChange,
}: ParticleHeadProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<ParticleHeadEngine | null>(null);
  const onReadyRef = useRef(onReady);
  const onHoverRef = useRef(onHeadHoverChange);
  const reducedMotion = useReducedMotion();
  const [webglFailed, setWebglFailed] = useState(false);

  onReadyRef.current = onReady;
  onHoverRef.current = onHeadHoverChange;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new ParticleHeadEngine({
      container,
      reducedMotion,
      onReady: () => onReadyRef.current?.(),
      onHeadHoverChange: (hovering) => onHoverRef.current?.(hovering),
      onContextFailed: () => {
        setWebglFailed(true);
        onReadyRef.current?.();
      },
    });
    engineRef.current = engine;

    if (formationActive) {
      engine.startFormation();
    }

    // Pause WebGL simulation when scrolled past the hero to save GPU/battery
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        engine.setPaused(!entry.isIntersecting);
      },
      { threshold: 0.02 },
    );
    observer.observe(container);

    return () => {
      observer.disconnect();
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (formationActive) {
      engineRef.current?.startFormation();
    }
  }, [formationActive]);

  useEffect(() => {
    engineRef.current?.setReducedMotion(reducedMotion);
  }, [reducedMotion]);

  if (webglFailed) {
    return <StaticHeadFallback />;
  }

  return (
    <div
      ref={mountRef}
      className="relative h-full w-full select-none"
      aria-label="Interactive 3D particle head sculpture. Move pointer to scatter particles, click to ripple, drag to rotate."
      role="img"
    />
  );
}
