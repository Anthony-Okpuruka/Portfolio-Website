import { useState } from 'react';
import { motion } from 'framer-motion';
import { SKILL_CATEGORIES } from '../../lib/portfolioData';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { InteractiveText } from '../ui/InteractiveText';
import { SCROLL_EASE, ScrollReveal } from '../ui/ScrollReveal';

export function SkillsSection() {
  const reducedMotion = useReducedMotion();
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  return (
    <section
      id="skills"
      aria-labelledby="skills-heading"
      className="relative border-t border-white/[0.08] bg-[#0A0B0E] py-24 sm:py-32 lg:py-40"
    >
      <div className="mx-auto max-w-[1360px] px-5 sm:px-8 lg:px-12">
        <div className="mb-14 flex flex-col justify-between gap-6 lg:mb-20 lg:flex-row lg:items-end">
          <ScrollReveal y={24} duration={0.68}>
            <p className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#92949B]">
              03 · Technical Skills
            </p>
            <InteractiveText
              as="h2"
              id="skills-heading"
              text="Tools & foundations."
              className="font-display mt-4 text-balance text-[clamp(2rem,3.4vw,3.15rem)] font-medium leading-[1.08] tracking-[-0.03em] text-[#F5F5F5]"
            />
          </ScrollReveal>

          <ScrollReveal y={24} delay={0.1} duration={0.68}>
            <p className="max-w-[44ch] text-[15px] leading-[1.65] text-[#92949B]">
              Languages, web frameworks, core computer science disciplines, and daily engineering
              tools applied across academic and production work.
            </p>
          </ScrollReveal>
        </div>

        <div className="grid grid-cols-1 gap-px bg-white/[0.08] md:grid-cols-2">
          {SKILL_CATEGORIES.map((category, catIdx) => {
            const isDimmed = activeCategory !== null && activeCategory !== category.id;
            return (
              <motion.div
                key={category.id}
                initial={reducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: false, amount: 0.16 }}
                transition={{ duration: 0.65, delay: catIdx * 0.08, ease: SCROLL_EASE }}
                onMouseEnter={() => setActiveCategory(category.id)}
                onMouseLeave={() => setActiveCategory(null)}
                data-agent-target="card"
                className={`flex flex-col justify-between bg-[#0A0B0E] p-7 transition-opacity duration-300 sm:p-10 ${
                  isDimmed ? 'opacity-65' : 'opacity-100'
                }`}
              >
                <div className="mb-8 flex items-baseline justify-between border-b border-white/[0.08] pb-4">
                  <h3 className="font-mono-tech text-xs font-medium uppercase tracking-[0.2em] text-[#F5F5F5]">
                    {category.title}
                  </h3>
                  <span className="font-mono-tech text-[11px] text-[#92949B]">
                    0{catIdx + 1}
                  </span>
                </div>

                <ul className="space-y-3.5">
                  {category.items.map((item, itemIdx) => (
                    <motion.li
                      key={item}
                      initial={reducedMotion ? { opacity: 1, x: 0 } : { opacity: 0, x: -12 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: false, amount: 0.15 }}
                      transition={{
                        duration: 0.48,
                        delay: 0.055 * itemIdx,
                        ease: SCROLL_EASE,
                      }}
                      data-agent-target="skill"
                      className="group flex items-center justify-between border-b border-white/[0.04] pb-3 text-[15px] text-[#C8CAD0] transition-colors duration-200 last:border-b-0 last:pb-0 hover:text-[#F5F5F5]"
                    >
                      <span className="flex items-center gap-3.5">
                        <span
                          aria-hidden="true"
                          className="h-[1px] w-3 bg-white/20 transition-all duration-200 group-hover:w-5 group-hover:bg-[#8B9CFF]"
                        />
                        <span>{item}</span>
                      </span>
                    </motion.li>
                  ))}
                </ul>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
