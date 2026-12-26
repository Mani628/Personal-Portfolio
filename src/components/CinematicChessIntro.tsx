import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  FastForward,
  Moon,
  Repeat,
  RotateCcw,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { PROFILE } from '../data/portfolioData';
import {
  getSoundEnabled,
  playChessMoveSound,
  playKingToppleSound,
  playSwordDrawSound,
  playSwordSlashCleaveSound,
  playTitleSlashSound,
  setSoundEnabled,
} from '../utils/soundEffects';
import {
  CHESS_DRAW_SOUND_TIME,
  CHESS_IMPACT_TIME,
  CHESS_MOVE1_END,
  CHESS_MOVE2_END,
  CHESS_TIMELINE_END,
  CHESS_TITLE_START,
  CHESS_TOPPLE_END,
  createChessSceneController,
  MIDGAME_CAPTIONS,
} from './chessIntro/buildChessScene';
import { Cinematic3DIntroPreview } from './Cinematic3DIntroPreview';

interface CinematicChessIntroProps {
  theme: 'light' | 'dark';
  onToggleTheme: (e?: React.MouseEvent<HTMLElement>) => void;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeOutExpo(t: number): number {
  return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

export const CinematicChessIntro: React.FC<CinematicChessIntroProps> = ({
  theme,
  onToggleTheme,
}) => {
  const [introMode, setIntroMode] = useState<'chess' | 'eclipse'>('chess');
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [soundOn, setSoundOn] = useState<boolean>(getSoundEnabled);
  const [speed, setSpeed] = useState<1 | 0.6>(1);
  const [loopOn, setLoopOn] = useState<boolean>(false);
  const [dockOpen, setDockOpen] = useState<boolean>(true);
  const [caption, setCaption] = useState<{ notation: string; label: string } | null>(null);
  const [titleReveal, setTitleReveal] = useState<number>(0);
  const [slashFlash, setSlashFlash] = useState<number>(0);
  const [barOpen, setBarOpen] = useState<number>(0);
  const [phase, setPhase] = useState<'playing' | 'revealed'>('playing');
  const [exiting, setExiting] = useState<boolean>(false);
  const [contextLost, setContextLost] = useState<boolean>(false);

  const themeRef = useRef<'light' | 'dark'>(theme);
  const soundRef = useRef<boolean>(soundOn);
  const speedRef = useRef<number>(speed);
  const loopRef = useRef<boolean>(loopOn);
  const replayRef = useRef<(() => void) | null>(null);
  const skipRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    soundRef.current = soundOn;
  }, [soundOn]);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  useEffect(() => {
    loopRef.current = loopOn;
  }, [loopOn]);

  useEffect(() => {
    if (introMode !== 'chess') return;
    const container = mountRef.current;
    if (!container) return;

    const controller = createChessSceneController(container, themeRef.current === 'dark');
    if (!controller) return;

    const canvas = container.querySelector('canvas');
    const onLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onRestored = () => {
      setContextLost(false);
    };
    canvas?.addEventListener('webglcontextlost', onLost);
    canvas?.addEventListener('webglcontextrestored', onRestored);

    const onResize = () => {
      controller.resize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', onResize);

    let mx = 0;
    let my = 0;
    let smx = 0;
    let smy = 0;
    const onMove = (e: PointerEvent) => {
      mx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      my = -((e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1);
    };
    window.addEventListener('pointermove', onMove, { passive: true });

    let timeline = 0;
    let elapsed = 0;
    let lastNow = performance.now();
    let frameId = 0;
    let disposed = false;
    let lastReveal = -1;
    let lastFlash = -1;
    let lastBar = -1;
    let lastCapId = '';
    let currentPhase: 'playing' | 'revealed' = 'playing';

    let move1Sound = false;
    let move2Sound = false;
    let drawSound = false;
    let cleaveSound = false;
    let titleSound = false;
    let toppleSound = false;

    const resetSequence = () => {
      timeline = 0;
      move1Sound = false;
      move2Sound = false;
      drawSound = false;
      cleaveSound = false;
      titleSound = false;
      toppleSound = false;
      lastCapId = '';
      currentPhase = 'playing';
      setPhase('playing');
      setCaption(null);
      setTitleReveal(0);
      setSlashFlash(0);
    };

    replayRef.current = resetSequence;
    skipRef.current = () => {
      timeline = CHESS_TIMELINE_END;
      move1Sound = true;
      move2Sound = true;
      drawSound = true;
      cleaveSound = true;
      titleSound = true;
      toppleSound = true;
      currentPhase = 'revealed';
      setPhase('revealed');
      setCaption({ notation: '29. Qxf7#', label: 'Checkmate' });
      lastCapId = 'c3';
      setTitleReveal(1);
      lastReveal = 1;
      setSlashFlash(0);
      lastFlash = 0;
    };

    const queueNext = () => {
      if (disposed) return;
      if (controller.isSoftwareGl) {
        controller.afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const rawDt = (now - lastNow) / 1000;
      lastNow = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.055);
      elapsed += dt;

      // Brief cinematic 110ms hitstop right on sword cleave impact for visceral weight!
      const inHitstop = timeline >= CHESS_IMPACT_TIME - 0.015 && timeline <= CHESS_IMPACT_TIME + 0.04;
      const timeScale = inHitstop ? 0.22 : 1.0;
      timeline += dt * speedRef.current * timeScale;

      smx += (mx - smx) * Math.min(1, dt * 3.2);
      smy += (my - smy) * Math.min(1, dt * 3.2);

      // Synchronized sound cues for both quick continuous moves + sword strike + King topple
      if (timeline >= CHESS_MOVE1_END - 0.04 && !move1Sound) {
        move1Sound = true;
        if (soundRef.current) playChessMoveSound(false, 1);
      }
      if (timeline >= CHESS_MOVE2_END - 0.04 && !move2Sound) {
        move2Sound = true;
        if (soundRef.current) playChessMoveSound(false, 4);
      }
      if (timeline >= CHESS_DRAW_SOUND_TIME && !drawSound) {
        drawSound = true;
        if (soundRef.current) playSwordDrawSound();
      }
      if (timeline >= CHESS_IMPACT_TIME && !cleaveSound) {
        cleaveSound = true;
        if (soundRef.current) playSwordSlashCleaveSound();
      }
      if (timeline >= CHESS_TITLE_START && !titleSound) {
        titleSound = true;
        if (soundRef.current) playTitleSlashSound();
      }
      if (timeline >= CHESS_TOPPLE_END - 0.14 && !toppleSound) {
        toppleSound = true;
        if (soundRef.current) playKingToppleSound();
      }

      // Captions
      let activeCap: { id: string; notation: string; label: string } | null = null;
      for (let i = 0; i < MIDGAME_CAPTIONS.length; i++) {
        if (timeline >= MIDGAME_CAPTIONS[i].time) {
          activeCap = MIDGAME_CAPTIONS[i];
        }
      }
      const cid = activeCap ? activeCap.id : '';
      if (cid !== lastCapId) {
        lastCapId = cid;
        setCaption(activeCap ? { notation: activeCap.notation, label: activeCap.label } : null);
      }

      // Crisp brief impact flash + horizontal anamorphic slash flare right at t = CHESS_IMPACT_TIME
      const flash =
        timeline >= CHESS_IMPACT_TIME && timeline < CHESS_IMPACT_TIME + 0.34
          ? Math.pow(1 - (timeline - CHESS_IMPACT_TIME) / 0.34, 2.2)
          : 0;
      if (Math.abs(flash - lastFlash) > 0.025) {
        lastFlash = flash;
        setSlashFlash(flash);
      }

      // Quick snappy title lock-in right after sword strike (~2.02 -> 2.72s!)
      const reveal = easeOutExpo(clamp01((timeline - CHESS_TITLE_START) / 0.68));
      const bars = easeOutExpo(clamp01(timeline / 0.55));
      if (Math.abs(reveal - lastReveal) > 0.015) {
        lastReveal = reveal;
        setTitleReveal(reveal);
      }
      if (Math.abs(bars - lastBar) > 0.02) {
        lastBar = bars;
        setBarOpen(bars);
      }

      if (timeline >= CHESS_TIMELINE_END - 0.6 && currentPhase !== 'revealed') {
        currentPhase = 'revealed';
        setPhase('revealed');
      }

      if (loopRef.current && timeline >= CHESS_TIMELINE_END + 2.8) {
        resetSequence();
      }

      controller.update(timeline, elapsed, dt, themeRef.current === 'dark', smx, smy);
      queueNext();
    };

    tick();

    return () => {
      disposed = true;
      replayRef.current = null;
      skipRef.current = null;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onMove);
      canvas?.removeEventListener('webglcontextlost', onLost);
      canvas?.removeEventListener('webglcontextrestored', onRestored);
      controller.dispose();
    };
  }, [introMode]);

  const handleEnterPortfolio = () => {
    setExiting(true);
    window.setTimeout(() => {
      window.location.href = './';
    }, 520);
  };

  if (introMode === 'eclipse') {
    return (
      <div className="relative h-screen w-screen">
        <Cinematic3DIntroPreview theme={theme} onToggleTheme={onToggleTheme} />
        <button
          type="button"
          onClick={() => setIntroMode('chess')}
          className="fixed top-3.5 left-1/2 z-30 -translate-x-1/2 rounded-lg border border-white/25 bg-black/75 px-3 py-1.5 text-xs font-medium text-white whitespace-nowrap transition-colors hover:bg-white/20"
        >
          Switch to Chess Intro
        </button>
      </div>
    );
  }

  const barHeightVh = (9.5 * barOpen).toFixed(2);
  const letterSpacingEm = (0.34 - titleReveal * 0.2).toFixed(3);
  const lineScaleX = titleReveal.toFixed(3);
  const isDark = theme === 'dark';

  return (
    <div
      className={`relative h-screen w-screen overflow-hidden ${
        isDark ? 'bg-[#06080f] text-white' : 'bg-[#e6e1d7] text-zinc-900'
      }`}
    >
      <div ref={mountRef} className="h-full w-full" />

      {contextLost && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#06080f]/95 text-sm text-zinc-200">
          Restoring 3D scene...
        </div>
      )}

      {/* Dual-Tone Ice-Cyan & Molten-Gold Anamorphic Impact Flare */}
      {slashFlash > 0.01 && (
        <div
          aria-hidden="true"
          style={{ opacity: slashFlash }}
          className="pointer-events-none fixed inset-0 z-10 overflow-hidden"
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_56%_48%,rgba(255,248,225,0.92),rgba(255,186,82,0.34)_28%,rgba(90,185,255,0.18)_52%,transparent_76%)]" />
          <div className="absolute inset-x-0 top-[47%] h-[3px] bg-gradient-to-r from-sky-400/0 via-amber-100 to-sky-400/0 shadow-[0_0_32px_rgba(125,211,252,0.95)]" />
          <div className="absolute inset-x-0 top-[47.4%] h-[12px] bg-gradient-to-r from-transparent via-sky-300/35 to-transparent" />
        </div>
      )}

      {/* Smooth Cinematic Curtain Wipe when entering Portfolio */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-40 bg-black transition-opacity duration-500 ease-out ${
          exiting ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* 2.39:1 Widescreen Cinemascope Matte Bars */}
      <div
        aria-hidden="true"
        style={{ height: `${barHeightVh}vh` }}
        className="pointer-events-none fixed inset-x-0 top-0 z-10 bg-black/95"
      />
      <div
        aria-hidden="true"
        style={{ height: `${barHeightVh}vh` }}
        className="pointer-events-none fixed inset-x-0 bottom-0 z-10 bg-black/95"
      />

      {/* Minimal Top Bar */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-between px-5 py-3.5 sm:px-8">
        <a
          href="./"
          onClick={(e) => {
            e.preventDefault();
            handleEnterPortfolio();
          }}
          className="pointer-events-auto inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/25 bg-black/75 px-3 text-xs font-medium text-zinc-100 whitespace-nowrap transition-colors hover:bg-white/15"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Portfolio</span>
        </a>

        <button
          type="button"
          data-sound-custom="true"
          onClick={(e) => onToggleTheme(e)}
          aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
          className="pointer-events-auto inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/25 bg-black/75 text-zinc-100 transition-colors hover:bg-white/15"
        >
          {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </header>

      {/* Subtle Unboxed Move Caption during midgame setup */}
      {caption && titleReveal < 0.4 && (
        <div
          style={{ opacity: Math.max(0, 1 - titleReveal * 2.5) }}
          className="pointer-events-none fixed inset-x-0 bottom-[12.5vh] z-20 flex items-center justify-center gap-2.5 text-center"
        >
          <span className="font-mono text-xs font-semibold tracking-wider text-amber-300 tabular-nums sm:text-sm">
            {caption.notation}
          </span>
          <span aria-hidden="true" className="text-xs text-white/40">
            ·
          </span>
          <span className="text-xs font-medium tracking-wide text-zinc-100/90 sm:text-sm">
            {caption.label}
          </span>
        </div>
      )}

      {/* Fast Kinetic Sword-Slash Title Reveal */}
      <div
        className="pointer-events-none fixed inset-0 z-10 flex flex-col items-center justify-center px-6 text-center"
        style={{ opacity: titleReveal }}
      >
        <div
          style={{
            transform: `translateY(${((1 - titleReveal) * 14).toFixed(1)}px) scale(${(
              1.08 -
              titleReveal * 0.08
            ).toFixed(3)})`,
          }}
          className="flex flex-col items-center px-6 py-4"
        >
          <p className="mb-2 font-mono text-[11px] font-medium tracking-[0.36em] text-amber-300 uppercase drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)] sm:text-xs">
            Checkmate
          </p>
          <h1
            style={{ letterSpacing: `${letterSpacingEm}em` }}
            className="font-display text-3xl font-bold uppercase drop-shadow-[0_6px_32px_rgba(0,0,0,0.9)] bg-gradient-to-b from-white via-slate-100 to-sky-200 bg-clip-text text-transparent sm:text-6xl md:text-7xl"
          >
            {PROFILE.name}
          </h1>
          {/* Sharp gold-cyan blade slash divider expanding cleanly from center */}
          <div
            style={{ transform: `scaleX(${lineScaleX})` }}
            className="mt-3 h-[2px] w-48 bg-gradient-to-r from-sky-400/0 via-amber-200 to-sky-400/0 shadow-[0_0_20px_rgba(125,211,252,0.85)] sm:w-72"
          />
          <p className="mt-3 font-mono text-[11px] tracking-[0.34em] text-sky-100/95 uppercase drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)] sm:text-xs">
            AI &amp; Backend Engineer
          </p>
        </div>
      </div>

      {/* Collapsible Unified Bottom Control Dock */}
      <div className="pointer-events-none fixed inset-x-0 bottom-3.5 z-20 flex flex-col items-center px-4">
        <button
          type="button"
          onClick={() => setDockOpen((prev) => !prev)}
          className="pointer-events-auto mb-1.5 inline-flex items-center gap-1 rounded-full border border-white/25 bg-black/80 px-2.5 py-0.5 text-[11px] font-medium text-zinc-200 transition-colors hover:bg-zinc-800"
        >
          {dockOpen ? (
            <>
              <ChevronDown className="h-3 w-3" />
              <span>Hide Controls</span>
            </>
          ) : (
            <>
              <ChevronUp className="h-3 w-3" />
              <span>Show Controls</span>
            </>
          )}
        </button>

        {dockOpen && (
          <nav
            aria-label="Chess intro controls"
            className="pointer-events-auto flex max-w-[min(900px,94vw)] flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-white/25 bg-[#0a0c12]/92 p-1.5"
          >
            <button
              type="button"
              onClick={() => replayRef.current?.()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-300 px-3.5 py-1.5 text-xs font-semibold text-zinc-950 whitespace-nowrap transition-colors hover:bg-amber-200"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Replay Strike</span>
            </button>

            <button
              type="button"
              onClick={handleEnterPortfolio}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-semibold text-zinc-950 whitespace-nowrap transition-colors hover:bg-zinc-200"
            >
              <span>Enter Portfolio</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>

            {phase === 'playing' && (
              <button
                type="button"
                onClick={() => skipRef.current?.()}
                className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-zinc-100 whitespace-nowrap transition-colors hover:bg-white/15"
              >
                <FastForward className="h-3.5 w-3.5" />
                <span>Skip</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setSpeed((prev) => (prev === 1 ? 0.6 : 1))}
              className={`rounded-xl px-2.5 py-1.5 font-mono text-xs font-medium tabular-nums whitespace-nowrap transition-colors ${
                speed === 0.6
                  ? 'bg-white/20 text-amber-300'
                  : 'text-zinc-200 hover:bg-white/15'
              }`}
            >
              {speed === 1 ? '1x' : '0.6x'}
            </button>

            <button
              type="button"
              onClick={() => setLoopOn((prev) => !prev)}
              aria-label={loopOn ? 'Disable auto loop' : 'Enable auto loop'}
              className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                loopOn ? 'bg-white/20 text-amber-300' : 'text-zinc-200 hover:bg-white/15'
              }`}
            >
              <Repeat className="h-3.5 w-3.5" />
              <span>Loop</span>
            </button>

            <button
              type="button"
              onClick={() => setIntroMode('eclipse')}
              className="rounded-xl px-2.5 py-1.5 text-xs font-medium text-zinc-200 whitespace-nowrap transition-colors hover:bg-white/15"
            >
              Eclipse Intro
            </button>

            <button
              type="button"
              data-sound-custom="true"
              onClick={() => {
                setSoundOn((prev) => {
                  const next = !prev;
                  setSoundEnabled(next);
                  return next;
                });
              }}
              aria-label={soundOn ? 'Mute sound' : 'Enable sound'}
              className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-zinc-200 transition-colors hover:bg-white/15 hover:text-white"
            >
              {soundOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            </button>
          </nav>
        )}
      </div>
    </div>
  );
};
