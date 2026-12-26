import { COURSEWORK, INTERESTS, PROFILE } from '../../lib/portfolioData';
import { InteractiveText } from '../ui/InteractiveText';
import { ScrollReveal } from '../ui/ScrollReveal';

function ParticleLatticeMotif() {
  const points: Array<{ x: number; y: number; r: number; o: number; accent: boolean }> = [];
  const cols = 15;
  const rows = 8;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const nx = c / (cols - 1);
      const ny = r / (rows - 1);
      const dist = Math.hypot(nx - 0.5, ny - 0.5);
      const wave = Math.sin(nx * Math.PI * 2.2 + ny * 1.4) * 0.5 + 0.5;
      points.push({
        x: 12 + nx * 276,
        y: 12 + ny * 108,
        r: 0.9 + (1 - Math.min(dist * 1.35, 1)) * 0.9,
        o: 0.14 + (1 - Math.min(dist * 1.35, 0.92)) * 0.58 * (0.55 + 0.45 * wave),
        accent: dist < 0.24 && (c + r) % 3 === 0,
      });
    }
  }

  return (
    <svg viewBox="0 0 300 132" className="w-full" aria-hidden="true">
      {points.map((pt, idx) => (
        <circle
          key={idx}
          cx={pt.x}
          cy={pt.y}
          r={pt.r}
          fill={pt.accent ? '#8B9CFF' : '#F5F5F5'}
          fillOpacity={pt.o}
        />
      ))}
    </svg>
  );
}

export function AboutSection() {
  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="relative border-t border-white/[0.08] bg-[#050505] py-24 sm:py-32 lg:py-40"
    >
      <div className="mx-auto max-w-[1360px] px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 gap-14 lg:grid-cols-12 lg:gap-16">
          {/* Left column: Section heading & structured academic anchor */}
          <div className="flex flex-col justify-between gap-10 lg:col-span-5">
            <ScrollReveal y={24} duration={0.68}>
              <p className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#92949B]">
                01 · About
              </p>
              <InteractiveText
                as="h2"
                id="about-heading"
                text="Beyond the code."
                className="font-display mt-4 text-balance text-[clamp(2rem,3.4vw,3.15rem)] font-medium leading-[1.08] tracking-[-0.03em] text-[#F5F5F5]"
              />
            </ScrollReveal>

            <ScrollReveal y={30} delay={0.1} duration={0.72}>
              <div
                data-agent-target="card"
                className="border border-white/[0.08] bg-[#0A0B0E] p-6 sm:p-7"
              >
                <div className="mb-6 border-b border-white/[0.08] pb-5">
                  <ParticleLatticeMotif />
                </div>

                <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <dt className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#92949B]">
                      Institution
                    </dt>
                    <dd className="mt-1 text-sm font-medium text-[#F5F5F5]">
                      {PROFILE.university}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#92949B]">
                      Degree
                    </dt>
                    <dd className="mt-1 text-sm font-medium text-[#F5F5F5]">
                      {PROFILE.degree}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#92949B]">
                      Location
                    </dt>
                    <dd className="mt-1 text-sm text-[#92949B]">{PROFILE.location}</dd>
                  </div>
                  <div>
                    <dt className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#92949B]">
                      Graduation
                    </dt>
                    <dd className="font-mono-tech mt-1 text-sm text-[#F5F5F5]">
                      {PROFILE.graduation}
                    </dd>
                  </div>
                </dl>
              </div>
            </ScrollReveal>
          </div>

          {/* Right column: Editorial prose & focus areas */}
          <div className="flex flex-col justify-between gap-12 lg:col-span-7 lg:pt-8">
            <div className="space-y-6 text-[16px] leading-[1.75] text-[#C8CAD0] sm:text-[17px]">
              <ScrollReveal y={24} delay={0.05} duration={0.7}>
                <p className="text-[19px] leading-[1.6] text-[#F5F5F5] sm:text-[21px]">
                  I&apos;m Anthony Okpuruka, a Software Engineering student at Pan-Atlantic
                  University in Lagos, Nigeria, focused on building clear, well-structured software
                  that people actually enjoy using.
                </p>
              </ScrollReveal>

              <ScrollReveal y={24} delay={0.12} duration={0.7}>
                <p className="text-[#92949B]">
                  My work sits at the intersection of full-stack web engineering and thoughtful
                  system design. Across academic prototypes, team web platforms, and hands-on
                  internships in web development and telecommunications infrastructure, I&apos;ve
                  learned that dependable software depends as much on architectural clarity and
                  underlying infrastructure as it does on the interface someone touches.
                </p>
              </ScrollReveal>

              <ScrollReveal y={24} delay={0.18} duration={0.7}>
                <p className="text-[#92949B]">
                  Whether modelling object-oriented state transitions, crafting modular frontend
                  components in React and Next.js, or exploring interactive digital experiences, I
                  approach engineering with curiosity, attention to detail, and a preference for
                  clean, maintainable solutions over unnecessary complexity.
                </p>
              </ScrollReveal>
            </div>

            {/* Clean hairline-divided lists with subtle staggered bidirectional reveals */}
            <div className="grid grid-cols-1 gap-10 border-t border-white/[0.08] pt-10 sm:grid-cols-2">
              <ScrollReveal y={24} delay={0.08} duration={0.68}>
                <h3 className="font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[#92949B]">
                  Focus Areas
                </h3>
                <ul className="mt-4 space-y-2.5">
                  {INTERESTS.map((interest, idx) => (
                    <li key={interest}>
                      <ScrollReveal
                        y={14}
                        delay={0.05 * idx}
                        duration={0.5}
                        amount={0.1}
                        className="flex items-baseline gap-3 text-sm text-[#F5F5F5]/90"
                      >
                        <span
                          aria-hidden="true"
                          className="h-[1px] w-2.5 shrink-0 bg-[#8B9CFF]/70"
                        />
                        <span>{interest}</span>
                      </ScrollReveal>
                    </li>
                  ))}
                </ul>
              </ScrollReveal>

              <ScrollReveal y={24} delay={0.14} duration={0.68}>
                <h3 className="font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[#92949B]">
                  Core Coursework
                </h3>
                <ul className="mt-4 space-y-2.5">
                  {COURSEWORK.map((course, idx) => (
                    <li key={course}>
                      <ScrollReveal
                        y={14}
                        delay={0.05 * idx}
                        duration={0.5}
                        amount={0.1}
                        className="flex items-baseline gap-3 text-sm text-[#92949B]"
                      >
                        <span
                          aria-hidden="true"
                          className="h-[1px] w-2.5 shrink-0 bg-white/20"
                        />
                        <span>{course}</span>
                      </ScrollReveal>
                    </li>
                  ))}
                </ul>
              </ScrollReveal>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
