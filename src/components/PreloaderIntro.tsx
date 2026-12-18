import React, { useEffect, useState } from 'react';
import { EncryptedText } from './EncryptedText';
import {
  playPreloaderCurtainSound,
  playPreloaderStepSound,
  unlockAudio,
} from '../utils/soundEffects';

interface PreloaderIntroProps {
  theme: 'light' | 'dark';
  onComplete: () => void;
}

const INTRO_WORDS = [
  { text: 'Vanakkam', italic: true },
  { text: 'Namaskara', italic: true },
  { text: 'Architect', italic: true },
  { text: 'Retrieve', italic: true },
  { text: 'Orchestrate', italic: true },
  { text: 'K Mani Balan', italic: false },
];

export const PreloaderIntro: React.FC<PreloaderIntroProps> = ({
  theme,
  onComplete,
}) => {
  // Brief blank canvas start (-1) before Vanakkam appears
  const [wordIndex, setWordIndex] = useState<number>(-1);
  const [progress, setProgress] = useState<number>(0);
  const [exiting, setExiting] = useState<boolean>(false);
  const [mounted, setMounted] = useState<boolean>(true);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setMounted(false);
      onComplete();
      return;
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleUnlock = () => {
      void unlockAudio();
    };
    window.addEventListener('pointerdown', handleUnlock, { once: true, passive: true });
    window.addEventListener('keydown', handleUnlock, { once: true, passive: true });

    const startTime = performance.now();
    // Crisp, short observable cadence (~2.35s hold + ~0.64s curved curtain lift)
    const holdDuration = 2350;
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / holdDuration);
      const eased = 1 - Math.pow(1 - t, 1.85);
      setProgress(eased * 100);
      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };
    rafId = window.requestAnimationFrame(tick);

    // 160ms blank start -> short ~270ms per word -> crisp settle on K Mani Balan
    const schedule = [160, 440, 710, 980, 1250, 1520];
    const stepTimers = schedule.map((ms, idx) =>
      window.setTimeout(() => {
        setWordIndex(idx);
        playPreloaderStepSound(idx, idx === INTRO_WORDS.length - 1);
      }, ms)
    );

    const exitTimer = window.setTimeout(() => {
      setExiting(true);
      playPreloaderCurtainSound();
      document.body.style.overflow = prevOverflow;
    }, holdDuration + 60);

    const doneTimer = window.setTimeout(() => {
      setMounted(false);
      onComplete();
    }, holdDuration + 720);

    return () => {
      window.removeEventListener('pointerdown', handleUnlock);
      window.removeEventListener('keydown', handleUnlock);
      window.cancelAnimationFrame(rafId);
      stepTimers.forEach((id) => window.clearTimeout(id));
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
      document.body.style.overflow = prevOverflow;
    };
  }, [onComplete]);

  if (!mounted) return null;

  const isBlank = wordIndex < 0;
  const current = !isBlank ? INTRO_WORDS[wordIndex] : null;
  const isFinal = wordIndex === INTRO_WORDS.length - 1;
  const isLight = theme === 'light';

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[120] flex flex-col items-center justify-center transition-transform duration-[640ms] ease-[cubic-bezier(0.76,0,0.24,1)] will-change-transform ${
        exiting ? '-translate-y-[115%]' : 'translate-y-0'
      } ${isLight ? 'bg-white text-zinc-950' : 'bg-[#09090B] text-zinc-50'}`}
    >
      {/* Curved liquid-edge tail along the bottom of the curtain as it lifts */}
      <svg
        viewBox="0 0 1440 120"
        preserveAspectRatio="none"
        className={`pointer-events-none absolute -bottom-[118px] left-0 h-[120px] w-full transition-transform duration-[640ms] ease-[cubic-bezier(0.76,0,0.24,1)] ${
          exiting ? 'scale-y-100' : 'scale-y-0'
        } origin-top`}
      >
        <path
          d="M0,0 L1440,0 L1440,18 Q720,130 0,18 Z"
          fill={isLight ? '#FFFFFF' : '#09090B'}
        />
      </svg>

      {/* Pure centered single-word stage with blank start, micro-animations & extra K Mani Balan decrypt */}
      <div
        className={`relative flex flex-col items-center px-6 text-center transition-opacity duration-250 ${
          isBlank ? 'opacity-0' : 'opacity-100'
        }`}
      >
        {!isBlank && (
          <div
            key={`halo-${wordIndex}`}
            className={`pointer-events-none absolute top-1/2 left-1/2 -z-10 h-40 w-40 -translate-x-1/2 -translate-y-1/2 rounded-full border animate-[preloaderHaloPulse_700ms_ease-out_forwards] ${
              isFinal
                ? 'border-blue-500/45 bg-blue-500/10'
                : 'border-zinc-400/25 bg-zinc-400/5 dark:border-zinc-500/25'
            }`}
          />
        )}

        <div className="flex items-center gap-4">
          {/* Animated 3x3 micro-pixel emblem */}
          <div className="grid grid-cols-3 gap-[3px]">
            {Array.from({ length: 9 }, (_, idx) => {
              const activeCell =
                isFinal || idx === (wordIndex * 3 + idx) % 9 || idx === wordIndex % 9;
              return (
                <span
                  key={idx}
                  className={`h-[3.5px] w-[3.5px] rounded-[0.5px] transition-all duration-300 ${
                    isFinal
                      ? 'scale-110 bg-blue-600 shadow-[0_0_6px_rgba(37,99,235,0.65)] dark:bg-blue-400 dark:shadow-[0_0_6px_rgba(96,165,250,0.75)]'
                      : activeCell
                        ? 'scale-110 bg-zinc-950 dark:bg-zinc-100'
                        : 'scale-75 bg-zinc-300 dark:bg-zinc-700'
                  }`}
                />
              );
            })}
          </div>

          <div className="overflow-hidden py-1.5">
            {current &&
              (isFinal ? (
                <EncryptedText
                  text={current.text}
                  revealDelayMs={50}
                  className="inline-block animate-[fadeWordIn_300ms_cubic-bezier(0.22,1,0.36,1)] font-display text-3xl font-semibold tracking-tight sm:text-5xl"
                  encryptedClassName="font-mono text-2xl text-blue-500/85 sm:text-4xl dark:text-blue-400/85"
                  revealedClassName="text-zinc-950 dark:text-zinc-50"
                />
              ) : (
                <span
                  key={current.text}
                  className="inline-block animate-[fadeWordIn_260ms_cubic-bezier(0.22,1,0.36,1)] font-editorial text-4xl italic tracking-tight sm:text-6xl"
                >
                  {current.text}
                </span>
              ))}
          </div>
        </div>

        <div className="relative mt-8 h-[1.5px] w-36 overflow-hidden rounded-full bg-zinc-200/80 sm:w-44 dark:bg-zinc-800/80">
          <div
            style={{ width: `${progress}%` }}
            className={`relative h-full transition-colors duration-300 ${
              isFinal ? 'bg-blue-600 dark:bg-blue-400' : 'bg-zinc-950 dark:bg-zinc-200'
            }`}
          >
            <span className="absolute top-1/2 right-0 h-1.5 w-3.5 -translate-y-1/2 rounded-full bg-sky-400 blur-[1.5px]" />
          </div>
        </div>
      </div>
    </div>
  );
};
