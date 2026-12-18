import React, { useEffect, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Briefcase,
  FolderGit2,
  Home,
  Layers,
  Linkedin,
  Mail,
  Moon,
  Search,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { PROFILE } from '../data/portfolioData';
import {
  playDockHoverSound,
  playDockTouchSound,
  suppressScrollSound,
} from '../utils/soundEffects';

interface MagnifyingDockProps {
  theme: 'light' | 'dark';
  soundEnabled: boolean;
  onToggleTheme: (e?: React.MouseEvent<HTMLElement>) => void;
  onToggleSound: () => void;
  onOpenSearch: () => void;
  onOpenContact: () => void;
}

interface DockItemConfig {
  id: string;
  label: string;
  icon: React.ReactNode;
  href?: string;
  external?: boolean;
  desktopOnly?: boolean;
  dividerBefore?: boolean;
  onClick?: (e?: React.MouseEvent<HTMLElement>) => void;
}

export const MagnifyingDock: React.FC<MagnifyingDockProps> = ({
  theme,
  soundEnabled,
  onToggleTheme,
  onToggleSound,
  onOpenSearch,
  onOpenContact,
}) => {
  const dockRef = useRef<HTMLDivElement | null>(null);
  const buttonRefs = useRef<(HTMLElement | null)[]>([]);
  const mouseXRef = useRef<number | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const lastSoundIdRef = useRef<string | null>(null);

  const items: DockItemConfig[] = [
    {
      id: 'home',
      label: 'Home',
      href: '#top',
      icon: <Home className="h-4 w-4" />,
    },
    {
      id: 'projects',
      label: 'Projects',
      href: '#projects',
      icon: <FolderGit2 className="h-4 w-4" />,
    },
    {
      id: 'experience',
      label: 'Experience',
      href: '#experience',
      icon: <Briefcase className="h-4 w-4" />,
    },
    {
      id: 'stack',
      label: 'Stack',
      href: '#stack',
      icon: <Layers className="h-4 w-4" />,
    },
    {
      id: 'notes',
      label: 'Notes',
      href: '#notes',
      icon: <BookOpen className="h-4 w-4" />,
    },
    {
      id: 'credentials',
      label: 'Credentials',
      href: '#credentials',
      desktopOnly: true,
      icon: <Award className="h-4 w-4" />,
    },
    {
      id: 'search',
      label: 'Search (Ctrl K)',
      desktopOnly: true,
      dividerBefore: true,
      onClick: onOpenSearch,
      icon: <Search className="h-4 w-4" />,
    },
    {
      id: 'linkedin',
      label: 'LinkedIn',
      href: PROFILE.linkedin,
      external: true,
      desktopOnly: true,
      icon: <Linkedin className="h-4 w-4" />,
    },
    {
      id: 'contact',
      label: 'Email',
      dividerBefore: true,
      onClick: onOpenContact,
      icon: <Mail className="h-4 w-4" />,
    },
    {
      id: 'sound',
      label: soundEnabled ? 'Mute Sound' : 'Unmute Sound',
      onClick: onToggleSound,
      icon: soundEnabled ? (
        <Volume2 className="h-4 w-4" />
      ) : (
        <VolumeX className="h-4 w-4" />
      ),
    },
    {
      id: 'theme',
      label: theme === 'dark' ? 'Light Mode' : 'Dark Mode',
      onClick: (e) => onToggleTheme(e),
      icon: theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />,
    },
  ];

  // Spring physics magnification loop synced to display refresh rate (up to 480fps)
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isFinePointer =
      typeof window !== 'undefined' && window.matchMedia('(pointer: fine)').matches;

    if (prefersReduced || !isFinePointer) return;

    const count = items.length;
    const currentScales = new Float32Array(count).fill(1);
    const velocities = new Float32Array(count).fill(0);
    let lastTime = performance.now();
    let animId = 0;

    const stiffness = 320;
    const damping = 24;
    const maxScale = 1.48;
    const influenceRadius = 112;

    const tick = (now: number) => {
      const dt = Math.min(Math.max((now - lastTime) / 1000, 0.0005), 0.033);
      lastTime = now;

      const mouseX = mouseXRef.current;

      for (let i = 0; i < count; i++) {
        const el = buttonRefs.current[i];
        if (!el) continue;

        let targetScale = 1;
        if (mouseX !== null) {
          const rect = el.getBoundingClientRect();
          const centerX = rect.left + rect.width * 0.5;
          const dist = Math.abs(mouseX - centerX);
          if (dist < influenceRadius) {
            const norm = 1 - dist / influenceRadius;
            // Smooth cosine bell curve matching macOS / vector9 dock physics
            const bell = 0.5 * (1 - Math.cos(norm * Math.PI));
            targetScale = 1 + (maxScale - 1) * bell;
          }
        }

        // Damped spring integration
        const force = (targetScale - currentScales[i]) * stiffness;
        velocities[i] = (velocities[i] + force * dt) * Math.exp(-damping * dt);
        currentScales[i] += velocities[i] * dt;

        const s = currentScales[i];
        const liftY = -(s - 1) * 18;
        const marginX = (s - 1) * 11;

        el.style.transform = `translate3d(0, ${liftY.toFixed(2)}px, 0) scale(${s.toFixed(3)})`;
        el.style.marginLeft = `${marginX.toFixed(2)}px`;
        el.style.marginRight = `${marginX.toFixed(2)}px`;
      }

      animId = window.requestAnimationFrame(tick);
    };

    animId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(animId);
    };
  }, [items.length]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    mouseXRef.current = e.clientX;
  };

  const handleMouseLeave = () => {
    mouseXRef.current = null;
    setHoveredId(null);
    lastSoundIdRef.current = null;
  };

  const handleItemEnter = (id: string, idx: number) => {
    setHoveredId(id);
    if (lastSoundIdRef.current !== id) {
      lastSoundIdRef.current = id;
      playDockHoverSound(idx);
    }
  };

  return (
    <>
      {/* Gentle bottom shelf gradient so scrolling content fades cleanly instead of fighting dock icons */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-40 h-20 bg-gradient-to-t from-white via-white/80 to-transparent dark:from-[#09090B] dark:via-[#09090B]/80"
      />

      <div className="pointer-events-none fixed inset-x-0 bottom-3.5 z-50 flex justify-center px-3 sm:bottom-5">
        <nav
          ref={dockRef}
          aria-label="Floating navigation dock"
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          className="pointer-events-auto flex items-end gap-1 rounded-2xl border border-zinc-950/85 bg-white/95 px-2 py-1.5 shadow-[0_12px_36px_-10px_rgba(15,23,42,0.22)] backdrop-blur-xl sm:gap-1.5 sm:px-2.5 sm:py-2 dark:border-white/80 dark:bg-zinc-950/90 dark:shadow-[0_14px_40px_-10px_rgba(0,0,0,0.85)]"
        >
          {items.map((item, idx) => {
            const isHovered = hoveredId === item.id;
            const showDividerMobile = item.id === 'contact';
            const showDividerDesktop = item.id === 'search';

            const commonClass =
              'relative flex h-9 w-9 items-center justify-center rounded-xl border border-transparent text-zinc-700 transition-colors hover:border-zinc-950/20 hover:bg-zinc-100/90 hover:text-zinc-950 focus-visible:outline-2 focus-visible:outline-blue-600 sm:h-10 sm:w-10 dark:text-zinc-300 dark:hover:border-white/25 dark:hover:bg-zinc-800/80 dark:hover:text-white';

            const tooltip = isHovered ? (
              <span
                role="tooltip"
                className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md border border-zinc-950/85 bg-white px-2 py-0.5 text-[11px] font-medium text-zinc-950 shadow-sm dark:border-white/80 dark:bg-zinc-900 dark:text-zinc-50"
              >
                {item.label}
              </span>
            ) : null;

            return (
              <React.Fragment key={item.id}>
                {showDividerMobile && (
                  <span
                    aria-hidden="true"
                    className="mx-0.5 mb-2 h-5 w-px bg-zinc-200 sm:hidden dark:bg-zinc-800"
                  />
                )}
                {showDividerDesktop && (
                  <span
                    aria-hidden="true"
                    className="mx-0.5 mb-2 hidden h-5 w-px bg-zinc-200 sm:inline-block dark:bg-zinc-800"
                  />
                )}

                <div className={item.desktopOnly ? 'hidden sm:block' : 'block'}>
                  {item.href ? (
                    <a
                      ref={(el) => {
                        buttonRefs.current[idx] = el;
                      }}
                      href={item.href}
                      target={item.external ? '_blank' : undefined}
                      rel={item.external ? 'noopener noreferrer' : undefined}
                      aria-label={item.label}
                      data-sound-custom="true"
                      onMouseEnter={() => handleItemEnter(item.id, idx)}
                      onPointerDown={() => {
                        suppressScrollSound(1150);
                        playDockTouchSound(idx);
                      }}
                      onClick={() => suppressScrollSound(1150)}
                      onFocus={() => setHoveredId(item.id)}
                      onBlur={() => setHoveredId(null)}
                      className={commonClass}
                    >
                      {tooltip}
                      {item.icon}
                    </a>
                  ) : (
                    <button
                      ref={(el) => {
                        buttonRefs.current[idx] = el;
                      }}
                      type="button"
                      aria-label={item.label}
                      data-sound-custom="true"
                      onMouseEnter={() => handleItemEnter(item.id, idx)}
                      onPointerDown={() => {
                        if (item.id !== 'sound' && item.id !== 'theme') {
                          playDockTouchSound(idx);
                        }
                      }}
                      onFocus={() => setHoveredId(item.id)}
                      onBlur={() => setHoveredId(null)}
                      onClick={(e) => item.onClick?.(e)}
                      className={commonClass}
                    >
                      {tooltip}
                      {item.icon}
                    </button>
                  )}
                </div>
              </React.Fragment>
            );
          })}
        </nav>
      </div>
    </>
  );
};
