import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValue, useSpring } from 'framer-motion';
import { ArrowUpRight, Layers, MonitorPlay, X } from 'lucide-react';
import { PROJECTS, type ProjectItem } from '../../lib/portfolioData';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { InteractiveText } from '../ui/InteractiveText';
import { SCROLL_EASE, ScrollReveal } from '../ui/ScrollReveal';
import { ProjectPreview } from './ProjectPreview';
import { LivePreviewModal } from './LivePreviewModal';

interface ProjectsSectionProps {
  onModalStateChange?: (isOpen: boolean) => void;
}

interface ProjectCardProps {
  project: ProjectItem;
  index: number;
  onOpenLivePreview: (project: ProjectItem) => void;
  onInspectConcept: (project: ProjectItem) => void;
}

function ProjectCard({
  project,
  index,
  onOpenLivePreview,
  onInspectConcept,
}: ProjectCardProps) {
  const reducedMotion = useReducedMotion();
  const cardRef = useRef<HTMLElement | null>(null);

  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);
  const rotateX = useSpring(rawRotateX, { stiffness: 220, damping: 24 });
  const rotateY = useSpring(rawRotateY, { stiffness: 220, damping: 24 });

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (reducedMotion || e.pointerType !== 'mouse') return;
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    rawRotateX.set(-ny * 3.0);
    rawRotateY.set(nx * 3.0);
  };

  const handlePointerLeave = () => {
    rawRotateX.set(0);
    rawRotateY.set(0);
  };

  // Alternating visual composition for a balanced multi-project showcase
  const previewOnRight = index % 2 === 1;

  return (
    <motion.article
      ref={cardRef}
      initial={reducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 34 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: false, amount: 0.14 }}
      transition={{ duration: 0.72, delay: Math.min(index * 0.08, 0.2), ease: SCROLL_EASE }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={
        reducedMotion
          ? undefined
          : {
              rotateX,
              rotateY,
              transformPerspective: 1200,
            }
      }
      data-cursor="project"
      data-agent-target="card"
      className="group grid grid-cols-1 overflow-hidden border border-white/[0.08] bg-[#111318] transition-colors duration-300 hover:border-white/[0.18] lg:grid-cols-12"
    >
      {/* Large architectural visual preview */}
      <div
        className={`relative aspect-[16/10] w-full border-b border-white/[0.08] lg:col-span-6 lg:aspect-auto lg:min-h-[350px] lg:border-b-0 ${
          previewOnRight ? 'lg:order-2 lg:border-l' : 'lg:order-1 lg:border-r'
        }`}
      >
        <div className="h-full w-full transition-transform duration-500 ease-out group-hover:scale-[1.015]">
          <ProjectPreview type={project.visualType} />
        </div>
      </div>

      {/* Editorial project details */}
      <div
        className={`flex flex-col justify-between gap-8 p-6 sm:p-8 lg:col-span-6 lg:p-10 ${
          previewOnRight ? 'lg:order-1' : 'lg:order-2'
        }`}
      >
        <div>
          {/* Clean unboxed metadata kicker */}
          <div className="flex flex-wrap items-center gap-2 font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[#92949B]">
            <span className="text-[#8B9CFF]">{project.index}</span>
            <span aria-hidden="true">·</span>
            <span>{project.category}</span>
            {project.year !== project.category && (
              <>
                <span aria-hidden="true">·</span>
                <span>{project.year}</span>
              </>
            )}
          </div>

          <InteractiveText
            as="h3"
            text={project.title}
            className="font-display mt-4 text-2xl font-medium tracking-[-0.02em] text-[#F5F5F5] sm:text-[1.75rem]"
          />
          <p className="mt-1 text-sm font-medium text-[#92949B]">{project.subtitle}</p>

          <p className="mt-5 text-[15px] leading-[1.68] text-[#C8CAD0]">
            {project.description}
          </p>

          {project.contribution && (
            <div className="mt-5 border-t border-white/[0.08] pt-4">
              <p className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#92949B]">
                My Contribution
              </p>
              <p className="mt-1.5 text-sm leading-[1.6] text-[#F5F5F5]/90">
                {project.contribution}
              </p>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-6 border-t border-white/[0.08] pt-6">
          {/* Staggered unboxed technology labels */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono-tech text-[11px] leading-relaxed tracking-[0.06em] text-[#92949B]">
            {project.technologies.map((tech, tIdx) => (
              <motion.span
                key={tech}
                initial={reducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: false, amount: 0.2 }}
                transition={{
                  duration: 0.45,
                  delay: 0.06 * tIdx,
                  ease: SCROLL_EASE,
                }}
                className="inline-flex items-center gap-2"
              >
                {tIdx > 0 && <span aria-hidden="true">·</span>}
                <span>{tech}</span>
              </motion.span>
            ))}
          </div>

          {/* Interactive actions */}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            {project.hasLivePreview && project.liveUrl && (
              <button
                type="button"
                onClick={() => onOpenLivePreview(project)}
                data-cursor="button"
                data-agent-target="button"
                className="group/preview inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap bg-[#F5F5F5] px-4 font-mono-tech text-[11px] font-medium uppercase tracking-[0.15em] text-[#050505] transition-colors duration-200 hover:bg-white"
              >
                <MonitorPlay className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Live Preview</span>
              </button>
            )}

            {project.liveUrl && (
              <a
                href={project.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-cursor="button"
                className="group/link inline-flex items-center gap-1.5 whitespace-nowrap font-mono-tech text-xs uppercase tracking-[0.15em] text-[#F5F5F5] transition-colors hover:text-[#8B9CFF]"
              >
                <span>Open Live Site</span>
                <ArrowUpRight
                  className="h-3.5 w-3.5 transition-transform duration-200 group-hover/link:-translate-y-0.5 group-hover/link:translate-x-0.5"
                  aria-hidden="true"
                />
              </a>
            )}

            {project.repoUrl && (
              <a
                href={project.repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-cursor="button"
                className="group/link inline-flex items-center gap-1.5 whitespace-nowrap font-mono-tech text-xs uppercase tracking-[0.15em] text-[#92949B] transition-colors hover:text-[#F5F5F5]"
              >
                <span>View Repository</span>
                <ArrowUpRight
                  className="h-3.5 w-3.5 transition-transform duration-200 group-hover/link:-translate-y-0.5 group-hover/link:translate-x-0.5"
                  aria-hidden="true"
                />
              </a>
            )}

            {project.isConcept && project.conceptDetails && (
              <button
                type="button"
                onClick={() => onInspectConcept(project)}
                data-cursor="button"
                className="inline-flex items-center gap-1.5 whitespace-nowrap font-mono-tech text-xs uppercase tracking-[0.15em] text-[#92949B] transition-colors hover:text-[#8B9CFF]"
              >
                <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                <span>System Scope</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </motion.article>
  );
}

export function ProjectsSection({ onModalStateChange }: ProjectsSectionProps) {
  const [previewProject, setPreviewProject] = useState<ProjectItem | null>(null);
  const [selectedConcept, setSelectedConcept] = useState<ProjectItem | null>(null);

  useEffect(() => {
    onModalStateChange?.(Boolean(previewProject || selectedConcept));
  }, [previewProject, selectedConcept, onModalStateChange]);

  useEffect(() => {
    if (!selectedConcept) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedConcept(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedConcept]);

  return (
    <section
      id="projects"
      aria-labelledby="projects-heading"
      className="relative border-t border-white/[0.08] bg-[#050505] py-24 sm:py-32 lg:py-40"
    >
      <div className="mx-auto max-w-[1360px] px-5 sm:px-8 lg:px-12">
        <div className="mb-14 flex flex-col justify-between gap-6 lg:mb-20 lg:flex-row lg:items-end">
          <ScrollReveal y={24} duration={0.68}>
            <p className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#92949B]">
              02 · Selected Work
            </p>
            <InteractiveText
              as="h2"
              id="projects-heading"
              text="Engineering projects."
              className="font-display mt-4 text-balance text-[clamp(2rem,3.4vw,3.15rem)] font-medium leading-[1.08] tracking-[-0.03em] text-[#F5F5F5]"
            />
          </ScrollReveal>

          <ScrollReveal y={24} delay={0.1} duration={0.68}>
            <p className="max-w-[44ch] text-[15px] leading-[1.65] text-[#92949B]">
              Team software, client web platforms, academic prototypes, and live university
              concepts—preview deployed builds directly or inspect their repositories.
            </p>
          </ScrollReveal>
        </div>

        <div className="flex flex-col gap-8 lg:gap-10">
          {PROJECTS.map((project, idx) => (
            <ProjectCard
              key={project.id}
              project={project}
              index={idx}
              onOpenLivePreview={setPreviewProject}
              onInspectConcept={setSelectedConcept}
            />
          ))}
        </div>
      </div>

      {/* Embedded Live Project Preview Modal (HireLink & PAU RoomSync) */}
      <LivePreviewModal
        project={previewProject}
        onClose={() => setPreviewProject(null)}
      />

      {/* Concept Scope Modal (PAU RoomSync) */}
      <AnimatePresence>
        {selectedConcept && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setSelectedConcept(null)}
            className="fixed inset-0 z-[85] flex items-center justify-center bg-[#050505]/85 p-5"
            role="dialog"
            aria-modal="true"
            aria-labelledby="concept-modal-title"
          >
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ duration: 0.28, ease: SCROLL_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl border border-white/[0.12] bg-[#111318] p-7 sm:p-9"
            >
              <div className="flex items-start justify-between gap-6 border-b border-white/[0.08] pb-5">
                <div>
                  <p className="font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[#8B9CFF]">
                    System Scope
                  </p>
                  <h3
                    id="concept-modal-title"
                    className="font-display mt-2 text-2xl font-medium tracking-tight text-[#F5F5F5]"
                  >
                    {selectedConcept.title}
                  </h3>
                  <p className="mt-1 text-sm text-[#92949B]">{selectedConcept.subtitle}</p>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedConcept(null)}
                  aria-label="Close system scope"
                  data-cursor="button"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center border border-white/[0.12] text-[#92949B] transition-colors hover:border-white/30 hover:text-[#F5F5F5]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="mt-5 text-[15px] leading-[1.68] text-[#C8CAD0]">
                {selectedConcept.description}
              </p>

              {selectedConcept.conceptDetails && (
                <div className="mt-6 border-t border-white/[0.08] pt-5">
                  <p className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#92949B]">
                    Core System Capabilities
                  </p>
                  <ul className="mt-4 space-y-2.5">
                    {selectedConcept.conceptDetails.map((item) => (
                      <li
                        key={item}
                        className="flex items-baseline gap-3 text-sm text-[#F5F5F5]/90"
                      >
                        <span
                          aria-hidden="true"
                          className="h-[1px] w-2.5 shrink-0 bg-[#8B9CFF]"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-5">
                {selectedConcept.liveUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = selectedConcept;
                      setSelectedConcept(null);
                      setPreviewProject(target);
                    }}
                    data-cursor="button"
                    className="inline-flex items-center gap-2 bg-[#F5F5F5] px-4 py-2 font-mono-tech text-[11px] font-medium uppercase tracking-[0.15em] text-[#050505] transition-colors hover:bg-white"
                  >
                    <MonitorPlay className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Open Live Preview</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setSelectedConcept(null)}
                  data-cursor="button"
                  className="border border-white/[0.16] px-4 py-2 font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[#F5F5F5] transition-colors hover:border-[#8B9CFF] hover:text-[#8B9CFF]"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
