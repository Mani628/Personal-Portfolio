import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  FastForward,
  Moon,
  RotateCcw,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { PROFILE } from '../data/portfolioData';
import {
  getSoundEnabled,
  playPreloaderCurtainSound,
  playPreloaderStepSound,
  setSoundEnabled,
} from '../utils/soundEffects';

interface Cinematic3DIntroPreviewProps {
  theme: 'light' | 'dark';
  onToggleTheme: (e?: React.MouseEvent<HTMLElement>) => void;
}

const VS_SOURCE = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

// Film-grade volumetric eclipse, anamorphic lens flare, liquid-obsidian light caustics, and 35mm grain
const FS_SOURCE = `#version 300 es
precision highp float;

uniform float uTime;
uniform float uTimeline;
uniform vec2 uResolution;
uniform vec2 uMouse;
uniform float uIsDark;

in vec2 vUv;
out vec4 fragColor;

float hash21(vec2 p) {
  p = fract(p * vec2(234.34, 435.345));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p = rot * p * 2.04 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}

vec3 acesFilm(vec3 x) {
  const float a = 2.51;
  const float b = 0.03;
  const float c = 2.43;
  const float d = 0.59;
  const float e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

void main() {
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 uv = (vUv - 0.5) * vec2(aspect, 1.0);

  // Ultra-subtle parallax drift following pointer like a cinema steadicam
  vec2 camShift = uMouse * 0.065;
  uv -= camShift;

  // Cinematic timeline beats
  float wake = smoothstep(0.0, 1.9, uTimeline);
  float bloom = smoothstep(0.6, 3.2, uTimeline);
  float calm = 0.5 + 0.5 * sin(uTime * 0.35);

  // Subtle dolly-in scale
  float dolly = mix(1.38, 1.0, smoothstep(0.0, 4.2, uTimeline));
  vec2 p = uv * dolly;

  // Tilted monumental eclipse / accretion horizon slightly above center
  vec2 center = vec2(0.0, 0.045);
  vec2 q = p - center;
  float dist = length(q);
  float ang = atan(q.y, q.x);

  // Sculpted volumetric corona haze swirling organically around the eclipse
  float swirl = fbm(vec2(ang * 2.2 - uTime * 0.06, dist * 4.2 - uTime * 0.12));
  float mist = fbm(p * vec2(1.6, 2.4) + vec2(uTime * 0.04, -uTime * 0.025));
  float outerNebula = fbm(p * 1.15 - vec2(uTime * 0.02, uTime * 0.015));

  // Razor-crisp dark obsidian eclipse disc (grows subtly with wake)
  float radius = mix(0.18, 0.255, smoothstep(0.0, 3.0, uTimeline));
  float discEdge = smoothstep(radius - 0.008, radius + 0.009, dist);

  // Gravitational-lensed blazing corona rim (stronger at top-right & bottom-left crest)
  float rimWidth = mix(0.006, 0.032, bloom);
  float rimCore = exp(-pow(max(abs(dist - radius) / max(rimWidth, 0.004), 1e-4), 1.35));
  float upperCrest = smoothstep(-0.3, 0.9, sin(ang + 0.55 + uTime * 0.12));
  float corona = exp(-max(0.0, dist - radius) * (4.2 - 1.4 * swirl)) * discEdge;
  corona *= (0.42 + 0.85 * swirl) * bloom;

  // Curved gravitational accretion arc sweeping cleanly across the middle
  vec2 aq = vec2(q.x, q.y * 5.2 + sin(q.x * 1.6) * 0.06);
  float arcDist = length(aq);
  float arcBand = exp(-abs(arcDist - radius * 1.65) * 26.0) * smoothstep(0.04, 0.35, abs(q.x) + step(0.0, q.y));
  float arcBehindMask = mix(1.0, discEdge, smoothstep(-0.02, 0.04, q.y));
  float accretion = arcBand * (0.45 + 0.65 * swirl) * arcBehindMask * bloom;

  // Horizontal Panavision anamorphic lens flare streaking from the eclipse crest
  float flareY = abs(q.y - radius * 0.38);
  float flareCore = exp(-flareY * 72.0) * exp(-abs(q.x) * 1.35) * wake;
  float flareWide = exp(-flareY * 18.0) * exp(-abs(q.x) * 0.72) * bloom * 0.48;
  float anamorphicFlare = (flareCore + flareWide) * (0.75 + 0.25 * sin(uTime * 1.2 + q.x * 4.0));

  // Soft liquid horizon reflection plane far below eclipse
  float horizonMask = smoothstep(-0.05, -0.52, p.y);
  float waterRip = fbm(vec2(p.x * 6.5, (p.y + 0.08) * 24.0 + uTime * 0.22));
  float floorGlint = horizonMask * exp(-abs(p.x) * (1.8 - waterRip * 0.65)) *
                     smoothstep(0.32, 0.78, waterRip) * bloom * 0.42;

  // Chromatic dispersion glint along tight rim edge
  float rimR = exp(-pow(max(abs(dist - (radius + 0.004)) / 0.014, 1e-4), 1.4)) * discEdge * bloom;
  float rimB = exp(-pow(max(abs(dist - (radius - 0.002)) / 0.014, 1e-4), 1.4)) * discEdge * bloom;

  vec3 col;
  if (uIsDark > 0.5) {
    // DEEP CINEMA OBSIDIAN + WARM AMBER/PLATINUM ECLIPSE + ICE-BLUE ANAMORPHIC FLARE
    vec3 voidCol = vec3(0.014, 0.017, 0.028);
    vec3 deepMist = vec3(0.04, 0.065, 0.12) * outerNebula * 0.9;
    vec3 amberGold = vec3(1.0, 0.72, 0.38);
    vec3 platinum = vec3(0.95, 0.96, 1.0);
    vec3 iceBlue = vec3(0.32, 0.68, 1.0);

    col = voidCol + deepMist * bloom;
    col += mix(amberGold, iceBlue, 0.45 + 0.3 * sin(ang - 0.6)) * corona * (0.85 + 0.35 * upperCrest);
    col += mix(amberGold, platinum, 0.5) * accretion * 1.15;
    col += vec3(rimR * 1.0, rimCore * 0.92, rimB * 1.15) * (0.95 + 0.75 * upperCrest) * wake;
    col += mix(iceBlue, platinum, 0.52) * anamorphicFlare * (0.65 + 0.55 * calm);
    col += mix(amberGold, iceBlue, 0.6) * floorGlint;

    // Subtle atmospheric volumetric light shaft cutting gently behind disc
    float shaftBase = q.x * 0.85 - q.y * 0.35;
    float ray = exp(-shaftBase * shaftBase * 8.0) * mist * bloom * 0.18 * discEdge;
    col += iceBlue * ray;

    // Pure deep shadow inside eclipse sphere with razor-thin inner bounce
    col = mix(vec3(0.008, 0.01, 0.016), col, discEdge);
    // Add thin luminous lens flare crossing in front of obsidian disc
    col += mix(iceBlue, platinum, 0.68) * flareCore * 0.55;
    col = acesFilm(col * 1.25);
  } else {
    // ALABASTER GALLERY FILM MODE: WARM PEARL + CHAMPAGNE GOLD + SLATE ECLIPSE
    vec3 ivoryBg = vec3(0.955, 0.962, 0.975);
    vec3 champagne = vec3(0.88, 0.68, 0.38);
    vec3 cobaltMist = vec3(0.24, 0.46, 0.82);

    col = ivoryBg;
    col -= vec3(0.08, 0.07, 0.05) * outerNebula * 0.35 * bloom;
    col = mix(col, vec3(0.09, 0.11, 0.16), (1.0 - discEdge) * wake * 0.94);
    col += champagne * corona * 0.65 * discEdge;
    col += mix(champagne, cobaltMist, 0.55) * accretion * 0.55;
    col += vec3(1.0, 0.97, 0.92) * rimCore * 0.85 * wake;
    col += cobaltMist * anamorphicFlare * 0.28;
    col -= cobaltMist * floorGlint * 0.16;
    col = clamp(col, 0.0, 1.0);
  }

  // Soft 35mm cinema vignette
  float vignette = smoothstep(1.38, 0.32, length((vUv - 0.5) * vec2(1.18, 1.06)));
  col *= mix(0.62, 1.0, vignette);

  // Subtle organic 35mm film grain (kills flat digital CGI feel immediately)
  float grain = (hash21(vUv * uResolution + fract(uTime * 13.37) * 91.7) - 0.5) * 0.038;
  col = clamp(col + grain, 0.0, 1.0);

  fragColor = vec4(col, 1.0);
}
`;

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeOutQuint(t: number): number {
  return 1 - Math.pow(1 - t, 5);
}

export const Cinematic3DIntroPreview: React.FC<Cinematic3DIntroPreviewProps> = ({
  theme,
  onToggleTheme,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [phase, setPhase] = useState<'playing' | 'revealed'>('playing');
  const [soundOn, setSoundOn] = useState<boolean>(getSoundEnabled);
  const [dockOpen, setDockOpen] = useState<boolean>(true);
  const [titleReveal, setTitleReveal] = useState<number>(0);
  const [barOpen, setBarOpen] = useState<number>(0);

  const themeRef = useRef<'light' | 'dark'>(theme);
  const soundRef = useRef<boolean>(soundOn);
  const replayRef = useRef<(() => void) | null>(null);
  const skipRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    soundRef.current = soundOn;
  }, [soundOn]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const canvas = document.createElement('canvas');
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    container.appendChild(canvas);

    const gl = canvas.getContext('webgl2', { antialias: true, powerPreference: 'high-performance' });
    if (!gl) return;

    const compile = (type: number, source: string) => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, source);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        console.error('Intro shader compile error:', gl.getShaderInfoLog(sh));
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, VS_SOURCE);
    const fs = compile(gl.FRAGMENT_SHADER, FS_SOURCE);
    const program = gl.createProgram();
    if (!vs || !fs || !program) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      if (program) gl.deleteProgram(program);
      if (canvas.parentNode === container) container.removeChild(canvas);
      return;
    }

    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error('Intro shader link error:', gl.getProgramInfoLog(program));
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      if (canvas.parentNode === container) container.removeChild(canvas);
      return;
    }
    gl.useProgram(program);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );
    const aPos = gl.getAttribLocation(program, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const uTime = gl.getUniformLocation(program, 'uTime');
    const uTimeline = gl.getUniformLocation(program, 'uTimeline');
    const uRes = gl.getUniformLocation(program, 'uResolution');
    const uMouse = gl.getUniformLocation(program, 'uMouse');
    const uIsDark = gl.getUniformLocation(program, 'uIsDark');

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.floor(container.clientWidth * dpr));
      const h = Math.max(1, Math.floor(container.clientHeight * dpr));
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    };
    resize();
    window.addEventListener('resize', resize);

    let mouseX = 0;
    let mouseY = 0;
    let smoothMX = 0;
    let smoothMY = 0;
    const onMove = (e: PointerEvent) => {
      mouseX = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      mouseY = -((e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1);
    };
    window.addEventListener('pointermove', onMove, { passive: true });

    let elapsed = 0;
    let timeline = 0;
    let lastTime = performance.now();
    let rafId = 0;
    let lastReveal = -1;
    let lastBar = -1;
    let playedCue1 = false;
    let playedCue2 = false;
    let currentPhase: 'playing' | 'revealed' = 'playing';

    replayRef.current = () => {
      timeline = 0;
      playedCue1 = false;
      playedCue2 = false;
      currentPhase = 'playing';
      setPhase('playing');
      setTitleReveal(0);
      setBarOpen(0);
    };

    skipRef.current = () => {
      timeline = 5.5;
      playedCue1 = true;
      playedCue2 = true;
      currentPhase = 'revealed';
      setPhase('revealed');
    };

    const tick = (now: number) => {
      const dt = Math.min(Math.max((now - lastTime) / 1000, 0.001), 0.05);
      lastTime = now;
      elapsed += dt;
      timeline += dt;

      smoothMX += (mouseX - smoothMX) * Math.min(1, dt * 2.5);
      smoothMY += (mouseY - smoothMY) * Math.min(1, dt * 2.5);

      const reveal = easeOutQuint(clamp01((timeline - 2.2) / 1.8));
      const bars = easeOutQuint(clamp01((timeline - 0.1) / 1.4));

      if (Math.abs(reveal - lastReveal) > 0.01) {
        lastReveal = reveal;
        setTitleReveal(reveal);
      }
      if (Math.abs(bars - lastBar) > 0.01) {
        lastBar = bars;
        setBarOpen(bars);
      }
      if (soundRef.current && !playedCue1 && timeline >= 1.1) {
        playedCue1 = true;
        playPreloaderStepSound(4, false);
      }
      if (soundRef.current && !playedCue2 && timeline >= 2.3) {
        playedCue2 = true;
        playPreloaderCurtainSound();
      }
      if (timeline >= 4.4 && currentPhase !== 'revealed') {
        currentPhase = 'revealed';
        setPhase('revealed');
      }

      gl.uniform1f(uTime, elapsed);
      gl.uniform1f(uTimeline, timeline);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform2f(uMouse, smoothMX, smoothMY);
      gl.uniform1f(uIsDark, themeRef.current === 'dark' ? 1.0 : 0.0);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);

    return () => {
      replayRef.current = null;
      skipRef.current = null;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      gl.deleteBuffer(buf);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      if (canvas.parentNode === container) container.removeChild(canvas);
    };
  }, []);

  const handleToggleSound = () => {
    setSoundOn((prev) => {
      const next = !prev;
      setSoundEnabled(next);
      return next;
    });
  };

  const letterSpacingEm = (0.42 - titleReveal * 0.24).toFixed(3);
  const barHeightVh = (10 * barOpen).toFixed(2);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#05060b] text-white">
      <div ref={mountRef} className="h-full w-full" />

      {/* Authentic 2.39:1 Cinemascope Letterbox Matte Bars */}
      <div
        aria-hidden="true"
        style={{ height: `${barHeightVh}vh` }}
        className="pointer-events-none fixed inset-x-0 top-0 z-10 bg-black/95 transition-[height] duration-300"
      />
      <div
        aria-hidden="true"
        style={{ height: `${barHeightVh}vh` }}
        className="pointer-events-none fixed inset-x-0 bottom-0 z-10 bg-black/95 transition-[height] duration-300"
      />

      {/* Minimal Top Bar */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-between px-5 py-3.5 sm:px-8">
        <a
          href="./"
          className="pointer-events-auto inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/25 bg-black/50 px-3 text-xs font-medium text-zinc-100 backdrop-blur-md transition-colors hover:bg-white/15"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Portfolio</span>
        </a>

        <button
          type="button"
          data-sound-custom="true"
          onClick={(e) => onToggleTheme(e)}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          className="pointer-events-auto inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/25 bg-black/50 text-zinc-100 backdrop-blur-md transition-colors hover:bg-white/15"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </header>

      {/* Pure Film Title Reveal emerging out of Eclipse Corona */}
      <div className="pointer-events-none fixed inset-0 z-10 flex flex-col items-center justify-center px-6 text-center">
        <h1
          style={{
            opacity: titleReveal,
            letterSpacing: `${letterSpacingEm}em`,
            transform: `scale(${(1.06 - titleReveal * 0.06).toFixed(3)})`,
            filter: `blur(${((1 - titleReveal) * 8).toFixed(1)}px)`,
          }}
          className={`font-display text-3xl font-semibold uppercase sm:text-5xl md:text-6xl ${
            theme === 'dark'
              ? 'text-white drop-shadow-[0_0_40px_rgba(125,211,252,0.45)]'
              : 'text-white drop-shadow-[0_4px_30px_rgba(15,23,42,0.65)]'
          }`}
        >
          {PROFILE.name}
        </h1>
        <p
          style={{
            opacity: Math.max(0, (titleReveal - 0.35) / 0.65),
            transform: `translateY(${((1 - titleReveal) * 14).toFixed(1)}px)`,
          }}
          className="mt-4 font-mono text-[11px] tracking-[0.38em] text-sky-200/90 uppercase sm:text-xs"
        >
          AI &amp; Backend Engineer
        </p>
      </div>

      {/* Collapsible Minimal Controls */}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-20 flex flex-col items-center px-4">
        <button
          type="button"
          onClick={() => setDockOpen((prev) => !prev)}
          className="pointer-events-auto mb-1.5 inline-flex items-center gap-1 rounded-full border border-white/25 bg-black/55 px-2.5 py-0.5 text-[11px] font-medium text-zinc-200 backdrop-blur-md hover:bg-white/15"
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
            aria-label="Cinematic intro controls"
            className="pointer-events-auto flex items-center gap-1.5 rounded-2xl border border-white/25 bg-black/65 p-1.5 backdrop-blur-xl"
          >
            <button
              type="button"
              onClick={() => replayRef.current?.()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-950 whitespace-nowrap transition-colors hover:bg-zinc-200"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Replay Film Intro</span>
            </button>

            {phase === 'playing' && (
              <button
                type="button"
                onClick={() => skipRef.current?.()}
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium text-zinc-200 whitespace-nowrap transition-colors hover:bg-white/15 hover:text-white"
              >
                <FastForward className="h-3.5 w-3.5" />
                <span>Skip</span>
              </button>
            )}

            <button
              type="button"
              data-sound-custom="true"
              onClick={handleToggleSound}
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
