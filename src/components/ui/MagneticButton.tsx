import { type ReactNode, useRef } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';
import { useReducedMotion } from '../../hooks/useReducedMotion';

interface MagneticButtonProps {
  children: ReactNode;
  className?: string;
  href?: string;
  target?: string;
  rel?: string;
  download?: string | boolean;
  onClick?: () => void;
  type?: 'button' | 'submit' | 'reset';
  ariaLabel?: string;
  strength?: number;
}

export function MagneticButton({
  children,
  className = '',
  href,
  target,
  rel,
  download,
  onClick,
  type = 'button',
  ariaLabel,
  strength = 0.22,
}: MagneticButtonProps) {
  const reducedMotion = useReducedMotion();
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const innerRawX = useMotionValue(0);
  const innerRawY = useMotionValue(0);

  const springConfig = { stiffness: 280, damping: 22, mass: 0.35 };
  const x = useSpring(rawX, springConfig);
  const y = useSpring(rawY, springConfig);
  const innerX = useSpring(innerRawX, springConfig);
  const innerY = useSpring(innerRawY, springConfig);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || e.pointerType !== 'mouse') return;
    const el = wrapperRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const relX = e.clientX - (rect.left + rect.width / 2);
    const relY = e.clientY - (rect.top + rect.height / 2);

    // Restrained displacement capped at ~6px outer, ~2.5px inner
    const maxShift = 6;
    const tx = Math.max(-maxShift, Math.min(maxShift, relX * strength));
    const ty = Math.max(-maxShift, Math.min(maxShift, relY * strength));

    rawX.set(tx);
    rawY.set(ty);
    innerRawX.set(tx * 0.42);
    innerRawY.set(ty * 0.42);
  };

  const handlePointerLeave = () => {
    rawX.set(0);
    rawY.set(0);
    innerRawX.set(0);
    innerRawY.set(0);
  };

  const innerContent = (
    <motion.span
      style={reducedMotion ? undefined : { x: innerX, y: innerY }}
      className="inline-flex items-center justify-center gap-2.5 whitespace-nowrap"
    >
      {children}
    </motion.span>
  );

  return (
    <motion.div
      ref={wrapperRef}
      style={reducedMotion ? undefined : { x, y }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="inline-flex shrink-0"
    >
      {href ? (
        <a
          href={href}
          target={target}
          rel={rel}
          download={download}
          onClick={onClick}
          aria-label={ariaLabel}
          data-cursor="button"
          className={`inline-flex shrink-0 items-center justify-center whitespace-nowrap transition-colors duration-200 ${className}`}
        >
          {innerContent}
        </a>
      ) : (
        <button
          type={type}
          onClick={onClick}
          aria-label={ariaLabel}
          data-cursor="button"
          className={`inline-flex shrink-0 items-center justify-center whitespace-nowrap transition-colors duration-200 ${className}`}
        >
          {innerContent}
        </button>
      )}
    </motion.div>
  );
}
