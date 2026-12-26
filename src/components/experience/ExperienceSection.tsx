import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { TIMELINE } from '../../lib/portfolioData';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { InteractiveText } from '../ui/InteractiveText';
import { SCROLL_EASE, ScrollReveal } from '../ui/ScrollReveal';

const TYPE_LABELS: Record<'experience' | 'education' | 'certification', string> = {
  experience: 'Experience',
  education: 'Education',
  certification: 'Certification',
};

export function ExperienceSection() {
  const reducedMotion = useReducedMotion();
  const timelineRef = useRef<HTMLDivElement | null>(null);

  const { scrollYProgress } = useScroll({
    target: timelineRef,
    offset: ['start 80%', 'end 60%'],
  });
  const spineScaleY = useTransform(scrollYProgress, [0, 1], [0, 1]);

  return (
    <section
      id="experience"
      aria-labelledby="experience-heading"
      className="relative border-t border-white/[0.08] bg-[#050505] py-24 sm:py-32 lg:py-40"
    >
      <div className="mx-auto max-w-[1360px] px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 gap-14 lg:grid-cols-12 lg:gap-16">
          {/* Sticky left heading */}
          <div className="lg:col-span-4">
            <ScrollReveal y={24} duration={0.68} className="lg:sticky lg:top-28">
              <p className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#92949B]">
                04 · Experience &amp; Education
              </p>
              <InteractiveText
                as="h2"
                id="experience-heading"
                text="Practical foundation."
                className="font-display mt-4 text-balance text-[clamp(2rem,3.4vw,3.15rem)] font-medium leading-[1.08] tracking-[-0.03em] text-[#F5F5F5]"
              />
              <p className="mt-5 max-w-[36ch] text-[15px] leading-[1.68] text-[#92949B]">
                Hands-on web engineering internships, supervised telecommunications and
                cybersecurity training, and formal undergraduate study.
              </p>
            </ScrollReveal>
          </div>

          {/* Refined vertical timeline with scroll-linked bidirectional hairline spine */}
          <div ref={timelineRef} className="relative lg:col-span-8">
            {/* Base architectural hairline spine */}
            <div
              aria-hidden="true"
              className="absolute bottom-2 left-[5px] top-2 w-[1px] bg-white/[0.08]"
            />

            {/* Bidirectional scroll-drawn electric-blue accent hairline */}
            {!reducedMotion && (
              <motion.div
                aria-hidden="true"
                style={{ scaleY: spineScaleY, transformOrigin: 'top' }}
                className="absolute bottom-2 left-[5px] top-2 w-[1px] bg-[#8B9CFF]/65"
              />
            )}

            <ol className="space-y-12 sm:space-y-14">
              {TIMELINE.map((entry, idx) => (
                <motion.li
                  key={entry.id}
                  initial={reducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 28 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: false, amount: 0.16 }}
                  transition={{ duration: 0.68, delay: 0.06 * idx, ease: SCROLL_EASE }}
                  className="relative pl-9 sm:pl-12"
                >
                  {/* Quiet architectural square timeline marker */}
                  <span
                    aria-hidden="true"
                    className={`absolute left-0 top-1.5 h-[11px] w-[11px] border bg-[#050505] ${
                      idx === 0 ? 'border-[#8B9CFF]' : 'border-white/25'
                    }`}
                  />

                  <div className="border-b border-white/[0.08] pb-12 last:border-b-0 sm:pb-14">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[#92949B]">
                      <span className="text-[#8B9CFF]">{TYPE_LABELS[entry.type]}</span>
                      <span aria-hidden="true">·</span>
                      <span>{entry.period}</span>
                      {entry.duration && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{entry.duration}</span>
                        </>
                      )}
                      {entry.location && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{entry.location}</span>
                        </>
                      )}
                    </div>

                    <h3 className="font-display mt-3.5 text-xl font-medium tracking-[-0.02em] text-[#F5F5F5] sm:text-2xl">
                      {entry.organization}
                    </h3>
                    <p className="mt-1 text-[15px] font-medium text-[#C8CAD0]">
                      {entry.role}
                    </p>

                    {entry.summary && (
                      <p className="mt-4 max-w-[62ch] text-[15px] leading-[1.7] text-[#92949B]">
                        {entry.summary}
                      </p>
                    )}

                    {entry.highlights && entry.highlights.length > 0 && (
                      <ul className="mt-5 space-y-2.5">
                        {entry.highlights.map((item) => (
                          <li
                            key={item}
                            className="flex items-baseline gap-3 text-sm leading-[1.65] text-[#C8CAD0]"
                          >
                            <span
                              aria-hidden="true"
                              className="h-[1px] w-2.5 shrink-0 bg-white/25"
                            />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </motion.li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
