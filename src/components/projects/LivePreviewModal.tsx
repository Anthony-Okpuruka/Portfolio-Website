import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Globe, RotateCw, X } from 'lucide-react';
import type { ProjectItem } from '../../lib/portfolioData';
import { ProjectPreview } from './ProjectPreview';

interface LivePreviewModalProps {
  project: ProjectItem | null;
  onClose: () => void;
}

const EASE = [0.16, 1, 0.3, 1] as const;

export function LivePreviewModal({ project, onClose }: LivePreviewModalProps) {
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const [embedUnavailable, setEmbedUnavailable] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);

  // Reset loading state whenever project or reloadNonce changes
  useEffect(() => {
    if (!project) return;
    setIframeLoaded(false);
    setEmbedUnavailable(false);

    // Graceful timeout fallback in case network or frame policy blocks loading
    const timer = window.setTimeout(() => {
      setIframeLoaded((loaded) => {
        if (!loaded) setEmbedUnavailable(true);
        return loaded;
      });
    }, 9500);

    return () => window.clearTimeout(timer);
  }, [project, reloadNonce]);

  useEffect(() => {
    if (!project) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [project, onClose]);

  const handleReload = () => {
    setReloadNonce((n) => n + 1);
  };

  return (
    <AnimatePresence>
      {project && project.liveUrl && (
        <motion.div
          key="live-preview-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25, ease: EASE }}
          onClick={onClose}
          className="fixed inset-0 z-[85] flex items-center justify-center bg-[#050505]/88 p-3 sm:p-6 lg:p-8"
          role="dialog"
          aria-modal="true"
          aria-labelledby="live-preview-title"
        >
          <motion.div
            key="live-preview-shell"
            initial={{ opacity: 0, y: 20, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.985 }}
            transition={{ duration: 0.34, ease: EASE }}
            onClick={(e) => e.stopPropagation()}
            className="flex h-[90dvh] w-full max-w-[1360px] flex-col overflow-hidden border border-white/[0.12] bg-[#0A0B0E] shadow-2xl"
          >
            {/* Minimal browser-style header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-[#111318] px-4 py-3 sm:px-6">
              <div className="flex min-w-0 items-center gap-3">
                <span className="font-mono-tech shrink-0 text-[11px] uppercase tracking-[0.16em] text-[#8B9CFF]">
                  {project.index}
                </span>
                <h3
                  id="live-preview-title"
                  className="font-display shrink-0 whitespace-nowrap text-sm font-medium tracking-tight text-[#F5F5F5] sm:text-base"
                >
                  {project.title}
                </h3>
                <span aria-hidden="true" className="hidden text-white/20 sm:inline">
                  /
                </span>
                <div className="hidden min-w-0 items-center gap-2 border border-white/[0.08] bg-[#050505]/80 px-3 py-1 sm:flex">
                  <Globe className="h-3 w-3 shrink-0 text-[#92949B]" aria-hidden="true" />
                  <span className="font-mono-tech truncate text-[11px] text-[#92949B]">
                    {project.liveUrl}
                  </span>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
                <button
                  type="button"
                  onClick={handleReload}
                  aria-label="Reload preview"
                  data-cursor="button"
                  className="inline-flex h-9 w-9 items-center justify-center border border-white/[0.1] text-[#92949B] transition-colors hover:border-white/25 hover:text-[#F5F5F5]"
                >
                  <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                </button>

                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-cursor="button"
                  className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap border border-white/[0.14] bg-[#F5F5F5] px-3.5 font-mono-tech text-[11px] font-medium uppercase tracking-[0.14em] text-[#050505] transition-colors hover:bg-white"
                >
                  <span>Open Live Site</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close live preview"
                  data-cursor="button"
                  className="inline-flex h-9 w-9 items-center justify-center border border-white/[0.12] text-[#92949B] transition-colors hover:border-white/30 hover:text-[#F5F5F5]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Embedded preview stage */}
            <div className="relative flex-1 overflow-hidden bg-[#050505]">
              {/* Loading skeleton overlay */}
              <AnimatePresence>
                {!iframeLoaded && !embedUnavailable && (
                  <motion.div
                    key="preview-skeleton"
                    initial={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.35 }}
                    className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between bg-[#0A0B0E] p-8 sm:p-12"
                  >
                    <div className="space-y-4">
                      <div className="h-3 w-32 bg-white/[0.07]" />
                      <div className="h-9 w-2/3 max-w-md bg-white/[0.06]" />
                      <div className="h-4 w-1/2 max-w-sm bg-white/[0.04]" />
                    </div>

                    <div className="flex flex-col items-center gap-4 py-8">
                      <div className="relative h-[1px] w-48 overflow-hidden bg-white/10">
                        <motion.div
                          initial={{ x: '-100%' }}
                          animate={{ x: '100%' }}
                          transition={{
                            repeat: Infinity,
                            duration: 1.2,
                            ease: [0.4, 0, 0.2, 1],
                          }}
                          className="h-full w-1/2 bg-gradient-to-r from-transparent via-[#8B9CFF] to-transparent"
                        />
                      </div>
                      <p className="font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[#92949B]">
                        Loading deployed preview
                      </p>
                    </div>

                    <div className="grid grid-cols-3 gap-4 opacity-50">
                      <div className="h-24 bg-white/[0.04]" />
                      <div className="h-24 bg-white/[0.04]" />
                      <div className="h-24 bg-white/[0.04]" />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Graceful fallback if embedding is blocked or times out */}
              {embedUnavailable ? (
                <div className="relative flex h-full w-full flex-col items-center justify-center p-6 text-center sm:p-12">
                  <div className="pointer-events-none absolute inset-0 opacity-20">
                    <ProjectPreview type={project.visualType} />
                  </div>
                  <div className="relative z-10 max-w-md border border-white/[0.12] bg-[#111318]/95 p-8">
                    <p className="font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[#8B9CFF]">
                      External Launch Required
                    </p>
                    <h4 className="font-display mt-3 text-xl font-medium text-[#F5F5F5]">
                      Open {project.title} in a new tab
                    </h4>
                    <p className="mt-3 text-sm leading-[1.65] text-[#92949B]">
                      This deployed site did not load inside the embedded frame. Open it directly
                      to explore the full application.
                    </p>
                    <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                      <a
                        href={project.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-cursor="button"
                        className="inline-flex h-11 items-center gap-2 bg-[#F5F5F5] px-6 font-mono-tech text-[11px] font-medium uppercase tracking-[0.15em] text-[#050505] transition-colors hover:bg-white"
                      >
                        <span>Open Live Website</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                      <button
                        type="button"
                        onClick={handleReload}
                        data-cursor="button"
                        className="inline-flex h-11 items-center gap-2 border border-white/[0.14] px-5 font-mono-tech text-[11px] uppercase tracking-[0.15em] text-[#F5F5F5] transition-colors hover:border-[#8B9CFF] hover:text-[#8B9CFF]"
                      >
                        Retry Embed
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <iframe
                  key={`${project.id}-${reloadNonce}`}
                  src={project.liveUrl}
                  title={`${project.title} live website preview`}
                  onLoad={() => setIframeLoaded(true)}
                  onError={() => setEmbedUnavailable(true)}
                  referrerPolicy="no-referrer"
                  className="h-full w-full border-0 bg-white"
                />
              )}
            </div>

            {/* Subtle footer escape hatch so visitors can always open externally */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] bg-[#0A0B0E] px-4 py-2.5 sm:px-6">
              <p className="font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[#92949B]">
                Embedded deployment · {project.subtitle}
              </p>
              <button
                type="button"
                onClick={() => setEmbedUnavailable((prev) => !prev)}
                data-cursor="link"
                className="font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[#92949B] transition-colors hover:text-[#F5F5F5]"
              >
                {embedUnavailable ? 'Return to embedded frame' : 'Having trouble viewing?'}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
