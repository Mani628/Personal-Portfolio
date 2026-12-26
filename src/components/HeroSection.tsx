import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowUpRight,
  Check,
  Copy,
  FileText,
  Mail,
  Moon,
  Search,
  Sun,
  Zap,
} from 'lucide-react';
import { PROFILE } from '../data/portfolioData';
import { ArchitecturalFrame } from './ArchitecturalFrame';
import { LiveAnimeWaterfall } from './LiveAnimeWaterfall';
import { WebGLAnimeBackdrop } from './WebGLAnimeBackdrop';
import { EncryptedText } from './EncryptedText';
import { RubiksCube3D } from './RubiksCube3D';
import { playLightningSwitchSound } from '../utils/soundEffects';
import lightBannerImg from '../assets/images/anime_sunlit_pavilion_garden_light_1797491382793.jpg';
import darkBannerImg from '../assets/images/anime_twilight_lantern_lake_dark_1797490745942.jpg';

interface HeroSectionProps {
  theme: 'light' | 'dark';
  introDone?: boolean;
  onToggleTheme: (e?: React.MouseEvent<HTMLElement>) => void;
  onOpenCommand: () => void;
  onOpenResume: () => void;
  onOpenContact: () => void;
}

interface PortraitVariant {
  id: string;
  src: string;
  alt: string;
  cropClass?: string;
}

const ANIME_PRIMARY_PORTRAIT: PortraitVariant = {
  id: 'anime-headphones',
  src: `${import.meta.env.BASE_URL}assets/aistudio/image_b90eacde.png`,
  alt: `${PROFILE.name} anime portrait`,
  cropClass: 'object-center scale-[1.04]',
};

const REAL_ORIGINAL_PORTRAIT: PortraitVariant = {
  id: 'real-portrait',
  src: `${import.meta.env.BASE_URL}assets/aistudio/portrait-sandstone-courtyard_7c29b7a0.jpg`,
  alt: `${PROFILE.name} original portrait`,
  cropClass: 'object-[50%_42%]',
};

const PORTRAIT_ORBIT_MS = 1650;

export const HeroSection: React.FC<HeroSectionProps> = ({
  theme,
  introDone = true,
  onToggleTheme,
  onOpenCommand,
  onOpenResume,
  onOpenContact,
}) => {
  const [roleIndex, setRoleIndex] = useState(0);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [showingOriginal, setShowingOriginal] = useState<boolean>(false);
  const [orbitRunKey, setOrbitRunKey] = useState<number>(0);
  const revertTimerRef = useRef<number | null>(null);

  useEffect(() => {
    [ANIME_PRIMARY_PORTRAIT, REAL_ORIGINAL_PORTRAIT].forEach((variant) => {
      const img = new Image();
      img.src = variant.src;
    });
    return () => {
      if (revertTimerRef.current !== null) {
        window.clearTimeout(revertTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setRoleIndex((prev) => (prev + 1) % PROFILE.headlineRoles.length);
    }, 3400);
    return () => window.clearInterval(interval);
  }, []);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(PROFILE.email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 1800);
    } catch {
      onOpenContact();
    }
  };

  const handleLightningTrigger = () => {
    setShowingOriginal(true);
    setOrbitRunKey((k) => k + 1);
    playLightningSwitchSound(1);

    if (revertTimerRef.current !== null) {
      window.clearTimeout(revertTimerRef.current);
    }
    revertTimerRef.current = window.setTimeout(() => {
      setShowingOriginal(false);
    }, PORTRAIT_ORBIT_MS);
  };

  const activePortrait = showingOriginal ? REAL_ORIGINAL_PORTRAIT : ANIME_PRIMARY_PORTRAIT;

  return (
    <ArchitecturalFrame id="top" className="pt-4 pb-12 sm:pt-6 sm:pb-16">
      {/* Crisp 4K Live Anime World Banner Frame (Horizontal 16:9 on mobile, wide panoramic on desktop) */}
      <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-zinc-950/90 shadow-sm sm:aspect-auto sm:h-84 md:h-[420px] dark:border-white/80">
        {/* Dual pre-decoded fallback images so light <-> dark banner switches synchronously */}
        <img
          src={lightBannerImg}
          alt="Sunlit anime lakeside glass pavilion surrounded by cherry blossoms, colorful flowers, and crystal turquoise water"
          decoding="sync"
          referrerPolicy="no-referrer"
          className={`absolute inset-0 block h-full w-full object-cover object-center ${
            theme === 'light' ? 'opacity-100' : 'opacity-0'
          }`}
        />
        <img
          src={darkBannerImg}
          alt="Vibrant twilight anime cherry blossom sanctuary beside a glowing lantern lake, sky lanterns, and crescent moon"
          decoding="sync"
          referrerPolicy="no-referrer"
          className={`absolute inset-0 block h-full w-full object-cover object-center ${
            theme === 'dark' ? 'opacity-100' : 'opacity-0'
          }`}
        />

        {/* Real-time GPU WebGL2 shader with preloaded light & dark textures */}
        <WebGLAnimeBackdrop
          lightImageSrc={lightBannerImg}
          darkImageSrc={darkBannerImg}
          theme={theme}
        />

        {/* Live 4K-DPR atmospheric particle layer: floating sky lanterns, lake sparkles, stars, fireflies & sakura petals */}
        <LiveAnimeWaterfall theme={theme} />

        {/* Top-right Search & Theme controls */}
        <div className="absolute top-2.5 right-2.5 z-10 flex items-center gap-1.5 sm:top-4 sm:right-4 sm:gap-2">
          <button
            type="button"
            onClick={onOpenCommand}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-950/85 bg-white/90 px-2.5 text-xs font-medium text-zinc-900 whitespace-nowrap shrink-0 backdrop-blur-md transition-colors hover:bg-white sm:h-9 sm:gap-2 sm:px-3 dark:border-white/80 dark:bg-zinc-950/80 dark:text-zinc-100 dark:hover:bg-zinc-900"
          >
            <Search className="h-3.5 w-3.5" />
            <span>Search</span>
            <kbd className="hidden rounded bg-zinc-100/90 px-1.5 py-0.5 font-mono text-[10px] text-zinc-600 sm:inline-block dark:bg-zinc-800 dark:text-zinc-300">
              Ctrl K
            </kbd>
          </button>

          <button
            type="button"
            data-sound-custom="true"
            onClick={(e) => onToggleTheme(e)}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-950/85 bg-white/90 text-zinc-900 backdrop-blur-md transition-colors hover:bg-white sm:h-9 sm:w-9 dark:border-white/80 dark:bg-zinc-950/80 dark:text-zinc-100 dark:hover:bg-zinc-900"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* Borderless Seamless Round Portrait: Half over Live Scenic World, Half over White / Dark Background */}
      <div className="relative z-20 -mt-14 flex flex-col items-center sm:-mt-[72px] md:-mt-20">
        <div
          className={`relative rounded-full bg-white ring-[6px] ring-white shadow-[0_14px_34px_-10px_rgba(15,23,42,0.22)] transition-transform duration-300 dark:bg-[#09090B] dark:ring-[#09090B] dark:shadow-[0_16px_38px_-10px_rgba(0,0,0,0.85)] ${
            showingOriginal ? 'scale-[1.025]' : 'scale-100'
          }`}
        >
          <div className="relative h-28 w-28 overflow-hidden rounded-full bg-white sm:h-36 sm:w-36 md:h-40 md:w-40 dark:bg-zinc-950">
            <img
              key={activePortrait.id}
              src={activePortrait.src}
              alt={activePortrait.alt}
              referrerPolicy="no-referrer"
              className={`h-full w-full object-cover transition-opacity duration-300 ${
                activePortrait.cropClass ?? 'object-center'
              }`}
            />
          </div>

          {/* Small glowing light travelling smoothly around the circular portrait perimeter */}
          {showingOriginal && (
            <svg
              key={`orbit-${orbitRunKey}`}
              viewBox="0 0 100 100"
              aria-hidden="true"
              className="pointer-events-none absolute -inset-[4px] z-30 h-[calc(100%+8px)] w-[calc(100%+8px)] animate-[circleLightSpin_1650ms_cubic-bezier(0.35,0.05,0.25,1)_forwards]"
            >
              <defs>
                <linearGradient id="orbitTailGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={theme === 'dark' ? '#38BDF8' : '#2563EB'} stopOpacity="0" />
                  <stop offset="60%" stopColor={theme === 'dark' ? '#7DD3FC' : '#3B82F6'} stopOpacity="0.72" />
                  <stop offset="100%" stopColor="#FFFFFF" stopOpacity="1" />
                </linearGradient>
                <filter id="orbitDotGlow" x="-60%" y="-60%" width="220%" height="220%">
                  <feGaussianBlur stdDeviation="1.4" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>
              {/* Short luminous trail along circle circumference */}
              <path
                d="M 56.6 3.0 A 47.5 47.5 0 0 1 97.5 50"
                fill="none"
                stroke="url(#orbitTailGrad)"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              {/* Small bright travelling head point */}
              <circle
                cx="97.5"
                cy="50"
                r="2.4"
                fill={theme === 'dark' ? '#E0F2FE' : '#EFF6FF'}
                filter="url(#orbitDotGlow)"
              />
              <circle cx="97.5" cy="50" r="1.35" fill="#FFFFFF" />
            </svg>
          )}
        </div>

        {/* Single Icon-Only Lightning Button */}
        <div className="mt-3.5 flex items-center justify-center">
          <button
            type="button"
            data-sound-custom="true"
            onClick={handleLightningTrigger}
            aria-label="Reveal original portrait photo"
            title="Flash original portrait"
            className={`inline-flex h-8 w-8 items-center justify-center rounded-full border border-zinc-950/85 bg-white shadow-2xs transition-all duration-200 hover:bg-blue-50 active:scale-90 dark:border-white/80 dark:bg-zinc-900 dark:hover:bg-blue-950/60 ${
              showingOriginal
                ? 'text-sky-500 dark:text-sky-400'
                : 'text-zinc-800 hover:text-blue-700 dark:text-zinc-100 dark:hover:text-blue-300'
            }`}
          >
            <Zap
              className={`h-3.5 w-3.5 transition-transform duration-200 ${
                showingOriginal ? 'scale-115 fill-current' : 'scale-100'
              }`}
            />
          </button>
        </div>
      </div>

      {/* mohanx.in-Inspired Centered Editorial Identity Immediately After Round Image */}
      <div className="mx-auto mt-5 max-w-3xl text-center">
        <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-500 dark:text-zinc-400">
          {PROFILE.location}
        </div>

        <div className="mt-2 inline-flex items-center justify-center gap-2 sm:gap-3">
          <h1 className="font-display text-4xl font-semibold tracking-tight text-zinc-950 sm:text-5xl lg:text-[56px] lg:leading-[1.04] dark:text-zinc-50 text-balance">
            {PROFILE.name}
          </h1>
          <RubiksCube3D
            theme={theme}
            className="h-14 w-14 sm:h-16 sm:w-16 lg:h-[72px] lg:w-[72px]"
          />
        </div>

        <p className="mt-2 font-editorial text-2xl italic tracking-normal text-blue-600 sm:text-[28px] dark:text-blue-400">
          <EncryptedText
            text={PROFILE.headlineRoles[roleIndex]}
            active={introDone}
            replayOnHover
            revealDelayMs={28}
            encryptedClassName="font-mono text-base not-italic tracking-wider text-blue-400/70 sm:text-lg dark:text-blue-300/60"
            revealedClassName="font-editorial italic text-blue-600 dark:text-blue-400"
          />
        </p>

        <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-zinc-600 sm:text-[17px] dark:text-zinc-300">
          {PROFILE.summary}
        </p>

        {/* Primary CTAs — single Inspect Resume button at start */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
          <button
            type="button"
            onClick={onOpenContact}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-blue-500 dark:hover:bg-blue-600"
          >
            <Mail className="h-4 w-4" />
            <span>Send an Email</span>
          </button>

          <button
            type="button"
            onClick={onOpenResume}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-zinc-950/85 bg-white px-5 py-2.5 text-sm font-medium text-zinc-900 whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-zinc-50 dark:border-white/80 dark:bg-zinc-900/60 dark:text-zinc-100 dark:hover:bg-zinc-900"
          >
            <FileText className="h-4 w-4" />
            <span>Inspect Resume</span>
          </button>
        </div>

        {/* Clean Unboxed Contact Strip */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-zinc-500 dark:text-zinc-400">
          <a
            href={PROFILE.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-zinc-700 transition-colors hover:text-blue-600 dark:text-zinc-300 dark:hover:text-blue-400"
          >
            <span>LinkedIn</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={handleCopyEmail}
            className="inline-flex items-center gap-1.5 font-mono text-zinc-700 transition-colors hover:text-blue-600 dark:text-zinc-300 dark:hover:text-blue-400"
          >
            {copiedEmail ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                <span className="text-emerald-600 dark:text-emerald-400">
                  Copied {PROFILE.email}
                </span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>{PROFILE.email}</span>
              </>
            )}
          </button>
          <span aria-hidden="true">·</span>
          <a
            href={`tel:${PROFILE.phoneRaw}`}
            className="font-mono text-zinc-600 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 tabular-nums"
          >
            {PROFILE.phone}
          </a>
          <span aria-hidden="true">·</span>
          <span>{PROFILE.location}</span>
        </div>
      </div>

      {/* Spacious 4-Column Verifiable Metrics Strip */}
      <div className="mt-14 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {PROFILE.metrics.map((metric) => (
          <div
            key={metric.label}
            className="rounded-xl border border-zinc-950/85 bg-white p-5 sm:p-6 dark:border-white/80 dark:bg-zinc-900/35"
          >
            <div className="font-display text-2xl font-semibold tracking-tight text-zinc-950 sm:text-3xl dark:text-zinc-50 tabular-nums">
              {metric.value}
            </div>
            <div className="mt-1.5 text-xs font-medium text-zinc-800 dark:text-zinc-200">
              {metric.label}
            </div>
            <div className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
              {metric.context}
            </div>
          </div>
        ))}
      </div>
    </ArchitecturalFrame>
  );
};
