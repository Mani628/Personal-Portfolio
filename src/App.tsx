import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { EngineeringNote, ProjectItem } from './data/portfolioData';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { ProjectsSection } from './components/ProjectsSection';
import { ProjectModal } from './components/ProjectModal';
import { ExperienceSection } from './components/ExperienceSection';
import { StackSection } from './components/StackSection';
import { NotesSection } from './components/NotesSection';
import { CredentialsSection } from './components/CredentialsSection';
import { Footer } from './components/Footer';
import { CommandPalette } from './components/CommandPalette';
import { ContactModal } from './components/ContactModal';
import { ResumeModal } from './components/ResumeModal';
import { MagnifyingDock } from './components/MagnifyingDock';
import { PreloaderIntro } from './components/PreloaderIntro';
import { ThreeDLabPreview } from './components/ThreeDLabPreview';
import { CinematicChessIntro } from './components/CinematicChessIntro';
import {
  getSoundEnabled,
  playScrollTick,
  playThemeTransitionSound,
  playTouchSound,
  setSoundEnabled,
} from './utils/soundEffects';
import lightBannerImg from './assets/images/anime_sunlit_pavilion_garden_light_1797491382793.jpg';
import darkBannerImg from './assets/images/anime_twilight_lantern_lake_dark_1797490745942.jpg';

interface ViewTransitionLike {
  ready: Promise<void>;
  finished: Promise<void>;
}

// Build smoothly winding liquid river clip-path keyframes:
// - 'expand' (Light -> Dark): surges outward from click origin (x, y) across to far edges
// - 'recede' (Dark -> Light): dark layer pulls back from far edges in the opposite direction into (x, y)
function buildRiverClipKeyframes(
  x: number,
  y: number,
  width: number,
  height: number,
  direction: 'expand' | 'recede'
): Keyframe[] {
  const maxR = Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
  const flowAngle = Math.atan2(height * 0.5 - y, width * 0.5 - x);
  const steps = 36;
  const pointCount = 48;
  const frames: Keyframe[] = [];

  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    const u = direction === 'expand' ? t : 1 - t;
    const rawR = u * maxR * 1.04;
    const baseR = direction === 'expand' ? Math.max(2, rawR) : rawR;
    const bell = Math.sin(t * Math.PI);
    const coords: string[] = [];

    for (let i = 0; i < pointCount; i++) {
      const a = (i / pointCount) * Math.PI * 2;
      const align = Math.cos(a - flowAngle);
      const meander =
        Math.sin(a * 3 + u * 8.5) * 0.14 +
        Math.cos(a * 5 - u * 6.0) * 0.08 +
        Math.sin(a * 2 + u * 4.2) * 0.10;
      const directionalBias = direction === 'expand' ? 0.16 * align : -0.16 * align;
      const r = Math.max(direction === 'expand' ? 2 : 0, baseR * (1 + bell * (meander + directionalBias)));
      const px = (x + Math.cos(a) * r).toFixed(1);
      const py = (y + Math.sin(a) * r).toFixed(1);
      coords.push(`${px}px ${py}px`);
    }

    frames.push({
      clipPath: `polygon(${coords.join(', ')})`,
      offset: t,
    });
  }

  return frames;
}

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof document !== 'undefined') {
      return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
    }
    return 'light';
  });

  const [soundEnabled, setSoundEnabledState] = useState<boolean>(getSoundEnabled);
  const [introDone, setIntroDone] = useState<boolean>(false);
  const [introKey, setIntroKey] = useState<number>(0);
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [selectedNote, setSelectedNote] = useState<EngineeringNote | null>(null);
  const [commandOpen, setCommandOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [resumeOpen, setResumeOpen] = useState(false);
  const [originRipple, setOriginRipple] = useState<{
    x: number;
    y: number;
    toTheme: 'light' | 'dark';
    key: number;
  } | null>(null);

  const lastScrollYRef = useRef<number>(typeof window !== 'undefined' ? window.scrollY : 0);
  const lastScrollTickTimeRef = useRef<number>(0);
  const riverTimerRef = useRef<number | null>(null);
  const rippleCleanupRef = useRef<number | null>(null);
  const isTransitioningRef = useRef<boolean>(false);

  // Preload scenic anime backdrops and hero portrait variants so transitions never flash blank
  useEffect(() => {
    const base = import.meta.env.BASE_URL;
    const preloadUrls = [
      lightBannerImg,
      darkBannerImg,
      `${base}assets/aistudio/portrait-sandstone-courtyard_7c29b7a0.jpg`,
      `${base}assets/aistudio/image_b90eacde.png`,
    ];
    preloadUrls.forEach((url) => {
      const img = new Image();
      img.src = url;
    });

    return () => {
      if (riverTimerRef.current !== null) window.clearTimeout(riverTimerRef.current);
      if (rippleCleanupRef.current !== null) window.clearTimeout(rippleCleanupRef.current);
    };
  }, []);

  const applyThemeDom = (next: 'light' | 'dark') => {
    if (next === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    try {
      localStorage.setItem('portfolio-theme-v2', next);
    } catch {
      // Ignore storage restrictions
    }
    setTheme(next);
  };

  const toggleTheme = (origin?: { clientX?: number; clientY?: number }) => {
    if (isTransitioningRef.current) return;

    const next: 'light' | 'dark' = theme === 'dark' ? 'light' : 'dark';
    playThemeTransitionSound(next);

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const docWithVT = document as Document & {
      startViewTransition?: (cb: () => void) => ViewTransitionLike;
    };

    if (prefersReduced || typeof docWithVT.startViewTransition !== 'function') {
      applyThemeDom(next);
      return;
    }

    const x =
      origin && typeof origin.clientX === 'number' && origin.clientX > 0
        ? origin.clientX
        : window.innerWidth * 0.5;
    const y =
      origin && typeof origin.clientY === 'number' && origin.clientY > 0
        ? origin.clientY
        : window.innerHeight * 0.25;

    isTransitioningRef.current = true;
    setOriginRipple({ x, y, toTheme: next, key: Date.now() });

    if (rippleCleanupRef.current !== null) window.clearTimeout(rippleCleanupRef.current);
    rippleCleanupRef.current = window.setTimeout(() => {
      setOriginRipple(null);
    }, 460);

    // Small serene anticipation gap (~240ms) before the river wave spreads or recedes across the viewport
    if (riverTimerRef.current !== null) window.clearTimeout(riverTimerRef.current);
    riverTimerRef.current = window.setTimeout(() => {
      const rootEl = document.documentElement;
      rootEl.style.setProperty('--vt-x', `${x}px`);
      rootEl.style.setProperty('--vt-y', `${y}px`);
      rootEl.classList.remove('theme-to-light', 'theme-to-dark');
      rootEl.classList.add(next === 'dark' ? 'theme-to-dark' : 'theme-to-light');

      const transition = docWithVT.startViewTransition!(() => {
        flushSync(() => {
          applyThemeDom(next);
        });
      });

      const safetyReset = window.setTimeout(() => {
        rootEl.classList.remove('theme-to-light', 'theme-to-dark');
        rootEl.style.removeProperty('--vt-x');
        rootEl.style.removeProperty('--vt-y');
        isTransitioningRef.current = false;
      }, 2200);

      transition.ready
        .then(() => {
          const direction = next === 'dark' ? 'expand' : 'recede';
          const targetPseudo =
            next === 'dark' ? '::view-transition-new(root)' : '::view-transition-old(root)';
          const keyframes = buildRiverClipKeyframes(
            x,
            y,
            window.innerWidth,
            window.innerHeight,
            direction
          );
          document.documentElement.animate(keyframes, {
            duration: 1800,
            easing: 'cubic-bezier(0.32, 0.06, 0.24, 1)',
            fill: 'forwards',
            pseudoElement: targetPseudo,
          });
        })
        .catch(() => {
          // Silently ignore aborted view transitions
        });

      Promise.resolve(transition.finished).finally(() => {
        window.clearTimeout(safetyReset);
        rootEl.classList.remove('theme-to-light', 'theme-to-dark');
        rootEl.style.removeProperty('--vt-x');
        rootEl.style.removeProperty('--vt-y');
        isTransitioningRef.current = false;
      });
    }, 240);
  };

  const toggleSound = () => {
    setSoundEnabledState((prev) => {
      const next = !prev;
      setSoundEnabled(next);
      return next;
    });
  };

  // Global keyboard shortcut (Cmd/Ctrl+K)
  useEffect(() => {
    const handleGlobalKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, []);

  // Subtle global touch/tap sound on interactive controls & distance-throttled scroll sound
  useEffect(() => {
    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target || target.closest('[data-sound-custom="true"]')) return;
      const interactive = target.closest(
        'button, a, [role="button"], summary, input[type="file"]'
      );
      if (interactive) {
        playTouchSound('tap');
      }
    };

    const handleScroll = () => {
      const now = performance.now();
      const currY = window.scrollY;
      const delta = currY - lastScrollYRef.current;
      if (Math.abs(delta) >= 90 && now - lastScrollTickTimeRef.current >= 95) {
        lastScrollYRef.current = currY;
        lastScrollTickTimeRef.current = now;
        playScrollTick(delta >= 0 ? 'down' : 'up');
      }
    };

    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  const handlePreloaderComplete = useRef(() => {
    setIntroDone(true);
  }).current;

  const handleReplayIntro = () => {
    setIntroDone(false);
    setIntroKey((k) => k + 1);
  };

  const previewMode =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('preview')
      : null;

  if (previewMode === '3d') {
    return (
      <ThreeDLabPreview
        theme={theme}
        onToggleTheme={toggleTheme}
      />
    );
  }

  if (previewMode === 'intro' || previewMode === 'chess') {
    return (
      <CinematicChessIntro
        theme={theme}
        onToggleTheme={toggleTheme}
      />
    );
  }

  return (
    <div className="relative min-h-screen bg-white text-zinc-900 dark:bg-[#09090B] dark:text-zinc-100">
      <PreloaderIntro
        key={introKey}
        theme={theme}
        onComplete={handlePreloaderComplete}
      />

      {/* Subtle ethereal top atmospheric glow */}
      <div
        aria-hidden="true"
        className="ethereal-glow pointer-events-none fixed inset-x-0 top-0 z-0 h-[520px]"
      />

      {/* Anticipation water-drop ripple at click origin during the 240ms gap */}
      {originRipple && (
        <div
          key={originRipple.key}
          aria-hidden="true"
          style={{ left: originRipple.x, top: originRipple.y }}
          className={`theme-origin-ripple pointer-events-none fixed z-[100] h-16 w-16 rounded-full border-2 ${
            originRipple.toTheme === 'light'
              ? 'border-sky-400/80 bg-sky-300/20 shadow-[0_0_24px_rgba(56,189,248,0.45)]'
              : 'border-indigo-400/80 bg-indigo-500/20 shadow-[0_0_24px_rgba(99,102,241,0.45)]'
          }`}
        />
      )}

      <Navbar
        soundEnabled={soundEnabled}
        onToggleSound={toggleSound}
        onOpenContact={() => setContactOpen(true)}
        onReplayIntro={handleReplayIntro}
      />

      <main className="relative z-10 space-y-4 sm:space-y-6">
        <HeroSection
          theme={theme}
          introDone={introDone}
          onToggleTheme={toggleTheme}
          onOpenCommand={() => setCommandOpen(true)}
          onOpenResume={() => setResumeOpen(true)}
          onOpenContact={() => setContactOpen(true)}
        />

        <ProjectsSection onSelectProject={setSelectedProject} />

        <ExperienceSection />

        <StackSection />

        <NotesSection
          selectedNote={selectedNote}
          onSelectNote={setSelectedNote}
        />

        <CredentialsSection />

        <Footer theme={theme} onOpenContact={() => setContactOpen(true)} />
      </main>

      {/* Persistent separate bottom Magnifying Dock (vector9) */}
      <MagnifyingDock
        theme={theme}
        soundEnabled={soundEnabled}
        onToggleTheme={toggleTheme}
        onToggleSound={toggleSound}
        onOpenSearch={() => setCommandOpen(true)}
        onOpenContact={() => setContactOpen(true)}
      />

      <ProjectModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
      />

      <CommandPalette
        isOpen={commandOpen}
        theme={theme}
        onClose={() => setCommandOpen(false)}
        onToggleTheme={() => toggleTheme()}
        onSelectProject={setSelectedProject}
        onSelectNote={setSelectedNote}
        onOpenResume={() => setResumeOpen(true)}
        onOpenContact={() => setContactOpen(true)}
      />

      <ContactModal
        isOpen={contactOpen}
        onClose={() => setContactOpen(false)}
      />

      <ResumeModal
        isOpen={resumeOpen}
        onClose={() => setResumeOpen(false)}
      />
    </div>
  );
}
