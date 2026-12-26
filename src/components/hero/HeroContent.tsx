import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowDown, ArrowRight, ArrowUpRight } from 'lucide-react';
import { PROFILE } from '../../lib/portfolioData';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { MagneticButton } from '../ui/MagneticButton';
import { InteractiveText } from '../ui/InteractiveText';
import { SCROLL_EASE } from '../ui/ScrollReveal';
import { ParticleHead } from './ParticleHead';

interface HeroContentProps {
  formationActive: boolean;
  onHeadReady: () => void;
  onHeadHoverChange: (hovering: boolean) => void;
}

export function HeroContent({
  formationActive,
  onHeadReady,
  onHeadHoverChange,
}: HeroContentProps) {
  const reducedMotion = useReducedMotion();
  const [isDesktop, setIsDesktop] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return true;
    return window.matchMedia('(min-width: 768px)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(min-width: 768px)');
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    setIsDesktop(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const revealInitial = reducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 };
  const revealTarget = formationActive ? { opacity: 1, y: 0 } : revealInitial;

  return (
    <section
      id="top"
      aria-label="Introduction"
      className="relative min-h-[100dvh] w-full overflow-hidden bg-[#050505]"
    >
      {/* Barely visible radial atmospheric depth centered behind sculpture */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 44%, rgba(139, 156, 255, 0.065) 0%, rgba(10, 11, 14, 0.35) 36%, rgba(5, 5, 5, 1) 74%)',
        }}
      />

      {isDesktop ? (
        /* DESKTOP / TABLET FULL-STAGE 3D CANVAS (md and up) */
        <div className="relative z-10 min-h-[100dvh]">
          {/* Independent 3D particle head sculpture */}
          <div className="absolute inset-0">
            <ParticleHead
              formationActive={formationActive}
              onReady={onHeadReady}
              onHeadHoverChange={onHeadHoverChange}
            />
          </div>

          {/* Subtle peripheral contrast scrim at bottom so typography always meets WCAG AA */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-[#050505] via-[#050505]/70 to-transparent"
          />

          {/* Integrated editorial peripheral composition with bidirectional scroll reveal */}
          <div className="pointer-events-none relative z-20 mx-auto flex min-h-[100dvh] max-w-[1360px] flex-col justify-between px-8 pb-10 pt-24 lg:px-12 lg:pb-12 lg:pt-28">
            {/* Upper peripheral row */}
            <div className="flex items-start justify-between gap-6">
              <motion.div
                initial={revealInitial}
                whileInView={revealTarget}
                viewport={{ once: false, amount: 0.2 }}
                transition={{ duration: 0.68, delay: 0.1, ease: SCROLL_EASE }}
                className="pointer-events-auto flex flex-col gap-1.5"
              >
                <p className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#F5F5F5]">
                  {PROFILE.name} / {PROFILE.role}
                </p>
                <p className="font-mono-tech text-[11px] tracking-[0.14em] text-[#92949B]">
                  {PROFILE.location}
                </p>
              </motion.div>

              <motion.p
                initial={revealInitial}
                whileInView={revealTarget}
                viewport={{ once: false, amount: 0.2 }}
                transition={{ duration: 0.68, delay: 0.18, ease: SCROLL_EASE }}
                className="hidden font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[#92949B]/80 lg:block"
              >
                Move to scatter · Click to ripple · Drag to orbit
              </motion.p>
            </div>

            {/* Lower peripheral row: Headline bottom-left, CTAs + Availability bottom-right */}
            <div className="grid grid-cols-12 items-end gap-8 pt-8">
              <div className="pointer-events-auto col-span-12 max-w-[540px] lg:col-span-6">
                <motion.div
                  initial={revealInitial}
                  whileInView={revealTarget}
                  viewport={{ once: false, amount: 0.15 }}
                  transition={{ duration: 0.78, delay: 0.14, ease: SCROLL_EASE }}
                >
                  <InteractiveText
                    as="h1"
                    text="Building ideas into digital experiences."
                    className="font-display text-balance text-[clamp(2.25rem,3.6vw,3.45rem)] font-medium leading-[1.06] tracking-[-0.03em] text-[#F5F5F5]"
                  />
                </motion.div>

                <motion.p
                  initial={revealInitial}
                  whileInView={revealTarget}
                  viewport={{ once: false, amount: 0.15 }}
                  transition={{ duration: 0.72, delay: 0.24, ease: SCROLL_EASE }}
                  className="mt-4 max-w-[46ch] text-[15px] leading-[1.65] text-[#92949B]"
                >
                  I&apos;m Anthony Okpuruka, a Software Engineer focused on developing functional,
                  thoughtful and user-centred software.
                </motion.p>
              </div>

              <div className="pointer-events-auto col-span-12 flex flex-col items-start gap-5 lg:col-span-6 lg:items-end">
                <motion.div
                  initial={revealInitial}
                  whileInView={revealTarget}
                  viewport={{ once: false, amount: 0.15 }}
                  transition={{ duration: 0.72, delay: 0.28, ease: SCROLL_EASE }}
                  className="flex flex-wrap items-center gap-3.5"
                >
                  <div data-agent-target="button">
                    <MagneticButton
                      href="#projects"
                      className="group h-11 bg-[#F5F5F5] px-6 font-mono-tech text-[11px] font-medium uppercase tracking-[0.16em] text-[#050505] hover:bg-white"
                    >
                      <span>Explore my work</span>
                      <ArrowRight
                        className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </MagneticButton>
                  </div>

                  <div data-agent-target="button">
                    <MagneticButton
                      href="#contact"
                      className="group h-11 border border-white/[0.16] bg-[#050505]/70 px-6 font-mono-tech text-[11px] font-medium uppercase tracking-[0.16em] text-[#F5F5F5] hover:border-[#8B9CFF]/70 hover:text-[#8B9CFF]"
                    >
                      <span>Get in touch</span>
                      <ArrowUpRight
                        className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </MagneticButton>
                  </div>
                </motion.div>

                <motion.p
                  initial={revealInitial}
                  whileInView={revealTarget}
                  viewport={{ once: false, amount: 0.15 }}
                  transition={{ duration: 0.68, delay: 0.36, ease: SCROLL_EASE }}
                  className="font-mono-tech text-[11px] uppercase tracking-[0.15em] text-[#92949B] lg:text-right"
                >
                  {PROFILE.availability}
                </motion.p>
              </div>
            </div>
          </div>

          {/* Understated bottom-center scroll indicator */}
          <motion.a
            href="#about"
            data-cursor="link"
            aria-label="Scroll to About section"
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
            whileInView={formationActive ? { opacity: 1 } : { opacity: 0 }}
            viewport={{ once: false, amount: 0.1 }}
            transition={{ duration: 0.7, delay: 0.45, ease: SCROLL_EASE }}
            className="group absolute bottom-6 left-1/2 z-30 hidden -translate-x-1/2 flex-col items-center gap-2 text-[#92949B] transition-colors hover:text-[#F5F5F5] lg:flex"
          >
            <span className="font-mono-tech text-[10px] uppercase tracking-[0.22em]">Scroll</span>
            <span className="relative h-7 w-[1px] overflow-hidden bg-white/15">
              {!reducedMotion && (
                <motion.span
                  animate={{ y: ['-100%', '200%'] }}
                  transition={{ repeat: Infinity, duration: 2.1, ease: 'easeInOut' }}
                  className="absolute inset-x-0 top-0 h-3.5 bg-[#8B9CFF]"
                />
              )}
            </span>
          </motion.a>
        </div>
      ) : (
        /* MOBILE INTENTIONAL HERO COMPOSITION (< md) */
        <div className="relative z-10 flex min-h-[100dvh] flex-col justify-between px-5 pb-10 pt-20">
          <motion.div
            initial={revealInitial}
            whileInView={revealTarget}
            viewport={{ once: false, amount: 0.2 }}
            transition={{ duration: 0.6, ease: SCROLL_EASE }}
            className="flex items-center justify-between gap-4"
          >
            <p className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#F5F5F5]">
              {PROFILE.name} / {PROFILE.role}
            </p>
          </motion.div>

          {/* Dedicated touch-interactive 3D particle head showcase */}
          <div className="relative my-2 h-[46vh] min-h-[300px] w-full">
            <ParticleHead
              formationActive={formationActive}
              onReady={onHeadReady}
              onHeadHoverChange={onHeadHoverChange}
            />
            <p className="pointer-events-none absolute inset-x-0 bottom-1 text-center font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[#92949B]/75">
              Touch to scatter · Tap to ripple
            </p>
          </div>

          {/* Mobile editorial copy & accessible touch buttons */}
          <div className="flex flex-col gap-5">
            <motion.div
              initial={revealInitial}
              whileInView={revealTarget}
              viewport={{ once: false, amount: 0.15 }}
              transition={{ duration: 0.68, delay: 0.08, ease: SCROLL_EASE }}
            >
              <h1 className="font-display text-balance text-[2rem] font-medium leading-[1.08] tracking-[-0.03em] text-[#F5F5F5]">
                Building ideas into digital experiences.
              </h1>
              <p className="mt-3 text-[15px] leading-[1.6] text-[#92949B]">
                I&apos;m Anthony Okpuruka, a Software Engineer focused on developing functional,
                thoughtful and user-centred software.
              </p>
            </motion.div>

            <motion.div
              initial={revealInitial}
              whileInView={revealTarget}
              viewport={{ once: false, amount: 0.15 }}
              transition={{ duration: 0.68, delay: 0.16, ease: SCROLL_EASE }}
              className="flex flex-col gap-3 sm:flex-row"
            >
              <a
                href="#projects"
                className="inline-flex h-12 flex-1 items-center justify-center gap-2 bg-[#F5F5F5] px-5 font-mono-tech text-[11px] font-medium uppercase tracking-[0.16em] text-[#050505]"
              >
                <span>Explore my work</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
              <a
                href="#contact"
                className="inline-flex h-12 flex-1 items-center justify-center gap-2 border border-white/[0.16] px-5 font-mono-tech text-[11px] font-medium uppercase tracking-[0.16em] text-[#F5F5F5]"
              >
                <span>Get in touch</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </motion.div>

            <motion.div
              initial={revealInitial}
              whileInView={revealTarget}
              viewport={{ once: false, amount: 0.15 }}
              transition={{ duration: 0.65, delay: 0.22, ease: SCROLL_EASE }}
              className="flex items-center justify-between border-t border-white/[0.08] pt-4"
            >
              <p className="font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[#92949B]">
                {PROFILE.availability}
              </p>
              <a
                href="#about"
                aria-label="Scroll to About"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center text-[#92949B]"
              >
                <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </a>
            </motion.div>
          </div>
        </div>
      )}
    </section>
  );
}
