import { AnimatePresence, motion } from 'framer-motion';
import { BrandLogo } from './BrandLogo';

interface InitialLoaderProps {
  visible: boolean;
}

export function InitialLoader({ visible }: InitialLoaderProps) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="initial-loader"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.65, ease: [0.16, 1, 0.3, 1] } }}
          className="fixed inset-0 z-[90] flex flex-col items-center justify-center bg-[#050505] px-6"
          aria-live="polite"
          aria-label="Loading portfolio experience"
        >
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col items-center gap-6"
          >
            {/* Architectural AO monogram logo */}
            <div className="flex items-center justify-center">
              <BrandLogo size="lg" />
            </div>

            {/* Minimal hairline sweep (no fake percentage counter) */}
            <div className="relative h-[1px] w-40 overflow-hidden bg-white/10">
              <motion.div
                initial={{ x: '-100%' }}
                animate={{ x: '100%' }}
                transition={{
                  repeat: Infinity,
                  duration: 1.15,
                  ease: [0.4, 0, 0.2, 1],
                }}
                className="h-full w-1/2 bg-gradient-to-r from-transparent via-[#8B9CFF] to-transparent"
              />
            </div>

            <p className="font-mono-tech text-[11px] uppercase tracking-[0.22em] text-[#92949B]">
              Initializing particle field
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
