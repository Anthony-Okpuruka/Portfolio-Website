import { useCallback, useEffect, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { Navbar } from './components/navigation/Navbar';
import { HeroContent } from './components/hero/HeroContent';
import { AutonomousCursor } from './components/cursor/AutonomousCursor';
import { AboutSection } from './components/about/AboutSection';
import { ProjectsSection } from './components/projects/ProjectsSection';
import { SkillsSection } from './components/skills/SkillsSection';
import { ExperienceSection } from './components/experience/ExperienceSection';
import { ContactSection } from './components/contact/ContactSection';
import { InitialLoader } from './components/ui/InitialLoader';
import { useReducedMotion } from './hooks/useReducedMotion';

export default function App() {
  const reducedMotion = useReducedMotion();
  const [sceneReady, setSceneReady] = useState(false);
  const [loaderVisible, setLoaderVisible] = useState(() => !reducedMotion);
  const [formationActive, setFormationActive] = useState(() => reducedMotion);
  const [isOverParticleHead, setIsOverParticleHead] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleHeadReady = useCallback(() => {
    setSceneReady(true);
  }, []);

  const handleHeadHoverChange = useCallback((hovering: boolean) => {
    setIsOverParticleHead(hovering);
  }, []);

  const handleModalStateChange = useCallback((open: boolean) => {
    setIsModalOpen(open);
  }, []);

  // Coordinate loader exit cleanly with 3D particle head formation
  useEffect(() => {
    if (reducedMotion) {
      setLoaderVisible(false);
      setFormationActive(true);
      return;
    }

    if (!sceneReady) {
      const safety = window.setTimeout(() => {
        setLoaderVisible(false);
        setFormationActive(true);
      }, 1500);
      return () => window.clearTimeout(safety);
    }

    const t = window.setTimeout(() => {
      setLoaderVisible(false);
      setFormationActive(true);
    }, 520);

    return () => window.clearTimeout(t);
  }, [sceneReady, reducedMotion]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#050505] text-[#F5F5F5]">
        <a
          href="#about"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[120] focus:bg-[#F5F5F5] focus:px-4 focus:py-2 focus:font-mono-tech focus:text-xs focus:uppercase focus:tracking-widest focus:text-[#050505]"
        >
          Skip to main content
        </a>

        <InitialLoader visible={loaderVisible} />
        <AutonomousCursor
          isOverParticleHead={isOverParticleHead}
          isModalOpen={isModalOpen || loaderVisible}
          inactivityDelayMs={7000}
        />
        <Navbar />

        <main>
          <HeroContent
            formationActive={formationActive}
            onHeadReady={handleHeadReady}
            onHeadHoverChange={handleHeadHoverChange}
          />
          <AboutSection />
          <ProjectsSection onModalStateChange={handleModalStateChange} />
          <SkillsSection />
          <ExperienceSection />
          <ContactSection />
        </main>
      </div>
    </MotionConfig>
  );
}
