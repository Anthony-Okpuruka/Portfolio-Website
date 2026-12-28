import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { NAV_ITEMS, PROFILE } from '../../lib/portfolioData';
import { useActiveSection } from '../../hooks/useActiveSection';
import { BrandLogo } from '../ui/BrandLogo';

const SECTION_IDS = NAV_ITEMS.map((item) => item.id);

export function Navbar() {
  const activeSection = useActiveSection(SECTION_IDS);
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${
          scrolled
            ? 'border-b border-white/[0.08] bg-[#050505]/92'
            : 'border-b border-transparent bg-transparent'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-[1360px] items-center justify-between gap-8 px-5 sm:px-8 lg:px-12">
          {/* Zone 1: Clean single-element logo mark */}
          <a
            href="#top"
            data-cursor="link"
            className="inline-flex shrink-0 items-center transition-opacity duration-200 hover:opacity-80"
            aria-label="Anthony Okpuruka — Back to top"
          >
            <BrandLogo size="md" />
          </a>

          {/* Zone 2: Clean single-line navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-8 md:flex"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={item.href}
                  data-cursor="link"
                  className={`group relative shrink-0 whitespace-nowrap py-1 text-[13px] font-medium tracking-[0.02em] transition-colors duration-200 ${
                    isActive ? 'text-[#F5F5F5]' : 'text-[#92949B] hover:text-[#F5F5F5]'
                  }`}
                >
                  {item.label}
                  <span
                    className={`absolute inset-x-0 -bottom-0.5 h-[1px] origin-left bg-[#8B9CFF] transition-transform duration-300 ease-out ${
                      isActive ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                    }`}
                  />
                </a>
              );
            })}
          </nav>

          {/* Zone 3: Single primary header action + mobile menu button */}
          <div className="flex shrink-0 items-center gap-3">
            <a
              href={PROFILE.cvPath}
              download={PROFILE.cvDownloadName}
              data-cursor="button"
              className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap border border-white/[0.12] px-3.5 py-1.5 font-mono-tech text-[11px] uppercase tracking-[0.14em] text-[#F5F5F5] transition-colors duration-200 hover:border-[#8B9CFF]/60 hover:text-[#8B9CFF] md:inline-flex"
            >
              Resume
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex h-10 w-10 items-center justify-center border border-white/[0.1] text-[#F5F5F5] transition-colors hover:border-white/25 md:hidden"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile navigation overlay */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            id="mobile-nav-drawer"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 z-40 flex flex-col justify-between bg-[#050505] px-6 pb-10 pt-24 md:hidden"
          >
            <nav aria-label="Mobile navigation" className="flex flex-col border-t border-white/[0.08]">
              {NAV_ITEMS.map((item, idx) => (
                <motion.a
                  key={item.id}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.04 * idx, duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                  className="flex items-baseline justify-between border-b border-white/[0.08] py-5 font-display text-2xl font-medium tracking-tight text-[#F5F5F5]"
                >
                  <span>{item.label}</span>
                  <span className="font-mono-tech text-xs text-[#92949B]">
                    0{idx + 1}
                  </span>
                </motion.a>
              ))}
            </nav>

            <div className="flex flex-col gap-4 border-t border-white/[0.08] pt-6">
              <a
                href={PROFILE.cvPath}
                download={PROFILE.cvDownloadName}
                onClick={() => setMobileOpen(false)}
                className="inline-flex h-12 items-center justify-between border border-white/[0.14] px-4 font-mono-tech text-xs uppercase tracking-[0.14em] text-[#F5F5F5]"
              >
                <span>Download CV</span>
                <ArrowUpRight className="h-4 w-4 text-[#8B9CFF]" />
              </a>
              <a
                href={`mailto:${PROFILE.email}`}
                className="font-mono-tech text-xs text-[#92949B]"
              >
                {PROFILE.email}
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
