import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUp, ArrowUpRight, Check, Copy, Download, Mail } from 'lucide-react';
import { PROFILE } from '../../lib/portfolioData';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { MagneticButton } from '../ui/MagneticButton';
import { InteractiveText } from '../ui/InteractiveText';
import { SCROLL_EASE, ScrollReveal } from '../ui/ScrollReveal';
import { BrandLogo } from '../ui/BrandLogo';

const CHANNELS = [
  {
    label: 'Email',
    value: PROFILE.email,
    href: `mailto:${PROFILE.email}`,
    external: false,
    mono: false,
    breakAll: true,
  },
  {
    label: 'Phone',
    value: PROFILE.phoneDisplay,
    href: `tel:${PROFILE.phoneHref}`,
    external: false,
    mono: true,
    breakAll: false,
  },
  {
    label: 'LinkedIn',
    value: '/in/anthony-okpuruka',
    href: PROFILE.linkedin,
    external: true,
    mono: false,
    breakAll: false,
  },
  {
    label: 'GitHub',
    value: '@Anthony-Okpuruka',
    href: PROFILE.github,
    external: true,
    mono: false,
    breakAll: false,
  },
] as const;

export function ContactSection() {
  const reducedMotion = useReducedMotion();
  const [copied, setCopied] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(PROFILE.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = PROFILE.email;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="relative border-t border-white/[0.08] bg-[#0A0B0E] pt-24 sm:pt-32 lg:pt-40"
    >
      <div className="mx-auto max-w-[1360px] px-5 sm:px-8 lg:px-12">
        <div className="max-w-3xl">
          <ScrollReveal y={24} duration={0.68}>
            <p className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#92949B]">
              05 · Contact
            </p>
            <InteractiveText
              as="h2"
              id="contact-heading"
              text="Have something worth building?"
              className="font-display mt-4 text-balance text-[clamp(2.25rem,4.4vw,4rem)] font-medium leading-[1.04] tracking-[-0.035em] text-[#F5F5F5]"
            />
          </ScrollReveal>

          <ScrollReveal y={24} delay={0.1} duration={0.68}>
            <p className="mt-6 max-w-[52ch] text-[16px] leading-[1.7] text-[#92949B] sm:text-[17px]">
              I&apos;m always interested in meaningful projects, new challenges and opportunities
              to create useful technology.
            </p>
          </ScrollReveal>

          {/* Primary magnetic actions */}
          <ScrollReveal y={22} delay={0.16} duration={0.68}>
            <div className="mt-10 flex flex-wrap items-center gap-3.5">
              <div data-agent-target="button">
                <MagneticButton
                  href={`mailto:${PROFILE.email}`}
                  className="h-12 bg-[#F5F5F5] px-7 font-mono-tech text-[11px] font-medium uppercase tracking-[0.16em] text-[#050505] hover:bg-white"
                >
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Send an Email</span>
                </MagneticButton>
              </div>

              <div data-agent-target="button">
                <MagneticButton
                  href={PROFILE.cvPath}
                  download={PROFILE.cvDownloadName}
                  className="h-12 border border-white/[0.16] bg-[#111318] px-7 font-mono-tech text-[11px] font-medium uppercase tracking-[0.16em] text-[#F5F5F5] hover:border-[#8B9CFF]/70 hover:text-[#8B9CFF]"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Download CV</span>
                </MagneticButton>
              </div>

              <button
                type="button"
                onClick={handleCopyEmail}
                data-cursor="button"
                data-agent-target="button"
                className="inline-flex h-12 items-center gap-2 border border-white/[0.1] px-5 font-mono-tech text-[11px] uppercase tracking-[0.15em] text-[#92949B] transition-colors hover:border-white/25 hover:text-[#F5F5F5]"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#8B9CFF]" aria-hidden="true" />
                    <span className="text-[#8B9CFF]">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copy Email</span>
                  </>
                )}
              </button>
            </div>
          </ScrollReveal>
        </div>

        {/* Direct contact channels ledger with staggered bidirectional reveals */}
        <div
          data-agent-target="card"
          className="mt-20 grid grid-cols-1 gap-px border border-white/[0.08] bg-white/[0.08] sm:grid-cols-2 lg:grid-cols-4"
        >
          {CHANNELS.map((ch, idx) => (
            <motion.a
              key={ch.label}
              href={ch.href}
              target={ch.external ? '_blank' : undefined}
              rel={ch.external ? 'noopener noreferrer' : undefined}
              data-cursor="link"
              initial={reducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: false, amount: 0.15 }}
              transition={{ duration: 0.55, delay: 0.08 * idx, ease: SCROLL_EASE }}
              className="group flex flex-col justify-between gap-5 bg-[#0A0B0E] p-6 transition-colors hover:bg-[#111318]"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#92949B]">
                  {ch.label}
                </span>
                <ArrowUpRight
                  className="h-3.5 w-3.5 text-[#92949B] transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#8B9CFF]"
                  aria-hidden="true"
                />
              </div>
              <span
                className={`text-sm font-medium text-[#F5F5F5] transition-colors group-hover:text-[#8B9CFF] ${
                  ch.mono ? 'font-mono-tech' : ''
                } ${ch.breakAll ? 'break-all' : ''}`}
              >
                {ch.value}
              </span>
            </motion.a>
          ))}
        </div>

        {/* Quiet minimal footer */}
        <ScrollReveal y={14} duration={0.55} amount={0.1}>
          <footer className="mt-20 flex flex-col items-start justify-between gap-4 border-t border-white/[0.08] py-8 sm:flex-row sm:items-center">
            <div className="flex items-center gap-4">
              <a
                href="#top"
                data-cursor="link"
                aria-label="Anthony Okpuruka — Back to top"
                className="inline-flex items-center transition-opacity duration-200 hover:opacity-80"
              >
                <BrandLogo size="sm" />
              </a>
              <span aria-hidden="true" className="h-3.5 w-[1px] bg-white/[0.12]" />
              <p className="font-mono-tech text-[11px] tracking-[0.12em] text-[#92949B]">
                © 2026 {PROFILE.name} · {PROFILE.location}
              </p>
            </div>

            <a
              href="#top"
              data-cursor="link"
              className="group inline-flex items-center gap-2 font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[#92949B] transition-colors hover:text-[#F5F5F5]"
            >
              <span>Back to top</span>
              <ArrowUp
                className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </a>
          </footer>
        </ScrollReveal>
      </div>
    </section>
  );
}
