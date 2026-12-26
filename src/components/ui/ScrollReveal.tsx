import { type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { useReducedMotion } from '../../hooks/useReducedMotion';

export const SCROLL_EASE = [0.16, 1, 0.3, 1] as const;

interface ScrollRevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  duration?: number;
  y?: number;
  x?: number;
  amount?: number;
}

/**
 * Bidirectional, repeatable scroll-reveal wrapper powered by Framer Motion.
 * Animates smoothly both when scrolling down and when scrolling back up,
 * and respects prefers-reduced-motion automatically.
 */
export function ScrollReveal({
  children,
  className = '',
  delay = 0,
  duration = 0.65,
  y = 26,
  x = 0,
  amount = 0.16,
}: ScrollRevealProps) {
  const reducedMotion = useReducedMotion();

  if (reducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y, x }}
      whileInView={{ opacity: 1, y: 0, x: 0 }}
      viewport={{ once: false, amount }}
      transition={{ duration, delay, ease: SCROLL_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
