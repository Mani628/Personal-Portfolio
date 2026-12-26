import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ChevronDown, ChevronUp, Moon, Sparkles, Sun } from 'lucide-react';

interface ThreeDLabPreviewProps {
  theme: 'light' | 'dark';
  onToggleTheme: (e?: React.MouseEvent<HTMLElement>) => void;
}

type ShaderSceneId = 'eclipse' | 'obsidian' | 'aurora' | 'caustics';

const SHADER_SCENES: ReadonlyArray<{ id: ShaderSceneId; label: string; title: string }> = [
  { id: 'eclipse', label: 'Solar Eclipse', title: 'Volumetric Gravitational Eclipse' },
  { id: 'obsidian', label: 'Liquid Obsidian', title: 'Sculpted Liquid Obsidian & Gold Waves' },
  { id: 'aurora', label: 'Silk Aurora', title: 'Raymarched Silk Aurora Curtain' },
  { id: 'caustics', label: 'Glass Caustics', title: 'Optical Prism Light Caustics' },
];

const VS_SOURCE = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FS_SOURCE = `#version 300 es
precision highp float;

uniform float uTime;
uniform float uPulse;
uniform vec2 uResolution;
uniform vec2 uMouse;
uniform float uIsDark;
uniform int uMode;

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
  mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p = m * p * 2.03 + vec2(2.3, 4.1);
    a *= 0.5;
  }
  return v;
}

vec3 aces(vec3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}

void main() {
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 uv = (vUv - 0.5) * vec2(aspect, 1.0) - uMouse * 0.08;
  float t = uTime;
  vec3 col = vec3(0.0);

  if (uMode == 0) {
    // 0: Volumetric Gravitational Eclipse
    float d = length(uv);
    float a = atan(uv.y, uv.x);
    float sw = fbm(vec2(a * 2.4 - t * 0.08, d * 4.5 - t * 0.16));
    float r = 0.24 + uPulse * 0.04;
    float edge = smoothstep(r - 0.008, r + 0.01, d);
    float corona = exp(-max(0.0, d - r) * (3.6 - sw * 1.4)) * (0.4 + sw * 0.9) * edge;
    float rim = exp(-abs(d - r) * 58.0) * (1.0 + uPulse * 1.2);
    float flare = exp(-abs(uv.y - r * 0.35) * 60.0) * exp(-abs(uv.x) * 1.25) * (0.9 + uPulse * 1.4);
    col = vec3(0.015, 0.018, 0.03) + mix(vec3(1.0, 0.72, 0.35), vec3(0.32, 0.68, 1.0), 0.45 + 0.35 * sin(a - t * 0.12)) * corona * 1.15;
    col += vec3(0.95, 0.96, 1.0) * rim * 1.15;
    col += vec3(0.45, 0.78, 1.0) * flare * 0.85;
    col = mix(vec3(0.006, 0.008, 0.014), col, edge) + vec3(0.8, 0.9, 1.0) * flare * 0.35;
    col = aces(col * 1.25);
  } else if (uMode == 1) {
    // 1: Liquid Obsidian & Molten Gold Waves
    vec2 p = uv * 2.1;
    float w1 = fbm(p + vec2(t * 0.12, -t * 0.08));
    float w2 = fbm(p * 1.5 - vec2(t * 0.09, t * 0.11) + w1 * (1.35 + uPulse * 0.8));
    float e = 0.015;
    float h0 = w2;
    float hx = fbm((p + vec2(e, 0.0)) * 1.5 - vec2(t * 0.09, t * 0.11) + w1 * 1.35);
    float hy = fbm((p + vec2(0.0, e)) * 1.5 - vec2(t * 0.09, t * 0.11) + w1 * 1.35);
    vec3 n = normalize(vec3((h0 - hx) * 14.0, (h0 - hy) * 14.0, 1.0));
    vec3 lightDir = normalize(vec3(sin(t * 0.35) * 0.65, 0.45, 0.8));
    float spec = pow(max(dot(reflect(-lightDir, n), vec3(0.0, 0.0, 1.0)), 1e-4), 34.0);
    float fres = pow(max(1.0 - max(n.z, 0.0), 1e-4), 3.0);
    vec3 gold = vec3(1.0, 0.76, 0.38);
    vec3 blue = vec3(0.32, 0.65, 0.98);
    col = mix(vec3(0.015, 0.018, 0.025), vec3(0.06, 0.08, 0.13), h0);
    col += mix(gold, blue, 0.5 + 0.5 * sin(w1 * 5.0)) * fres * (0.95 + uPulse * 0.9);
    col += vec3(1.0, 0.94, 0.84) * spec * 1.45;
    col = aces(col * 1.2);
  } else if (uMode == 2) {
    // 2: Raymarched Silk Aurora Curtain
    vec2 p = uv * vec2(1.4, 1.8);
    float n1 = fbm(vec2(p.x * 2.2 + t * 0.1, p.y * 0.9 - t * 0.05));
    float ribbon = exp(-abs(p.y + sin(p.x * 2.5 + n1 * 3.0 + t * 0.25) * 0.35) * (4.2 - uPulse * 1.6));
    float ribbon2 = exp(-abs(p.y - 0.18 + cos(p.x * 3.1 - n1 * 2.4 + t * 0.18) * 0.28) * 5.5);
    vec3 c1 = vec3(0.18, 0.86, 0.74);
    vec3 c2 = vec3(0.32, 0.52, 1.0);
    vec3 c3 = vec3(0.84, 0.42, 0.92);
    vec3 base = vec3(0.012, 0.016, 0.032);
    col = base + mix(c1, c2, 0.5 + 0.5 * sin(p.x * 2.0 + t * 0.2)) * ribbon * (1.2 + uPulse);
    col += mix(c2, c3, 0.5 + 0.5 * cos(p.x * 2.4 - t * 0.15)) * ribbon2 * 0.95;
    col = aces(col * 1.15);
  } else {
    // 3: Optical Prism Light Caustics
    vec2 p = uv * 2.4;
    float r = fbm(p + vec2(t * 0.14, 0.02 + uPulse * 0.18));
    float g = fbm(p + vec2(t * 0.14, 0.0));
    float b = fbm(p + vec2(t * 0.14, -0.02 - uPulse * 0.18));
    float cr = pow(max(1e-4, 1.0 - abs(sin(r * 10.5 - t * 0.4))), 5.0);
    float cg = pow(max(1e-4, 1.0 - abs(sin(g * 10.5 - t * 0.4))), 5.0);
    float cb = pow(max(1e-4, 1.0 - abs(sin(b * 10.5 - t * 0.4))), 5.0);
    col = vec3(0.02, 0.028, 0.045) + vec3(cr * 1.05, cg * 0.98, cb * 1.2) * (1.1 + uPulse * 0.9);
    col = aces(col * 1.3);
  }

  // Light theme adaptation: invert gracefully into frosted alabaster gallery glass
  if (uIsDark < 0.5) {
    col = mix(vec3(0.95, 0.96, 0.98), col, 0.88);
  }

  float vig = smoothstep(1.4, 0.35, length((vUv - 0.5) * vec2(1.15, 1.05)));
  col *= mix(0.68, 1.0, vig);
  float grain = (hash21(vUv * uResolution + fract(t * 17.3) * 53.0) - 0.5) * 0.032;
  fragColor = vec4(clamp(col + grain, 0.0, 1.0), 1.0);
}
`;

export const ThreeDLabPreview: React.FC<ThreeDLabPreviewProps> = ({
  theme,
  onToggleTheme,
}) => {
  const [activeId, setActiveId] = useState<ShaderSceneId>('eclipse');
  const [dockOpen, setDockOpen] = useState<boolean>(true);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const modeRef = useRef<number>(0);
  const pulseRef = useRef<number>(0);
  const themeRef = useRef<'light' | 'dark'>(theme);

  const activeMeta = SHADER_SCENES.find((s) => s.id === activeId) ?? SHADER_SCENES[0];

  useEffect(() => {
    modeRef.current = SHADER_SCENES.findIndex((s) => s.id === activeId);
    pulseRef.current = 0.85;
  }, [activeId]);

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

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
        console.error('Shader lab compile error:', gl.getShaderInfoLog(sh));
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, VS_SOURCE);
    const fs = compile(gl.FRAGMENT_SHADER, FS_SOURCE);
    const prog = gl.createProgram();
    if (!vs || !fs || !prog) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      if (prog) gl.deleteProgram(prog);
      if (canvas.parentNode === container) container.removeChild(canvas);
      return;
    }
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.error('Shader lab link error:', gl.getProgramInfoLog(prog));
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      if (canvas.parentNode === container) container.removeChild(canvas);
      return;
    }
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const uTime = gl.getUniformLocation(prog, 'uTime');
    const uPulse = gl.getUniformLocation(prog, 'uPulse');
    const uRes = gl.getUniformLocation(prog, 'uResolution');
    const uMouse = gl.getUniformLocation(prog, 'uMouse');
    const uIsDark = gl.getUniformLocation(prog, 'uIsDark');
    const uMode = gl.getUniformLocation(prog, 'uMode');

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(container.clientWidth * dpr));
      canvas.height = Math.max(1, Math.floor(container.clientHeight * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();
    window.addEventListener('resize', resize);

    let mx = 0;
    let my = 0;
    let smx = 0;
    let smy = 0;
    const onMove = (e: PointerEvent) => {
      mx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      my = -((e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1);
    };
    const onDown = () => {
      pulseRef.current = 1.2;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    canvas.addEventListener('pointerdown', onDown);

    let elapsed = 0;
    let lastTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const dt = Math.min(Math.max((now - lastTime) / 1000, 0.001), 0.05);
      lastTime = now;
      elapsed += dt;
      pulseRef.current *= Math.exp(-2.2 * dt);
      smx += (mx - smx) * Math.min(1, dt * 3);
      smy += (my - smy) * Math.min(1, dt * 3);

      gl.uniform1f(uTime, elapsed);
      gl.uniform1f(uPulse, pulseRef.current);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform2f(uMouse, smx, smy);
      gl.uniform1f(uIsDark, themeRef.current === 'dark' ? 1.0 : 0.0);
      gl.uniform1i(uMode, modeRef.current);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerdown', onDown);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      if (canvas.parentNode === container) container.removeChild(canvas);
    };
  }, []);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#06080f] text-white">
      <div ref={mountRef} className="h-full w-full cursor-pointer" />

      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-between px-5 py-4 sm:px-8 sm:py-6">
        <div className="pointer-events-auto flex items-center gap-3">
          <a
            href="./"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/25 bg-black/50 px-3 text-xs font-medium text-zinc-100 backdrop-blur-md transition-colors hover:bg-white/15"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Portfolio</span>
          </a>
          <div className="hidden sm:block">
            <h1 className="font-display text-sm font-semibold tracking-tight text-white">
              {activeMeta.title}
            </h1>
            <p className="text-[11px] text-zinc-300/80">
              Move cursor to shift light · Click anywhere to pulse
            </p>
          </div>
        </div>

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

      <div className="pointer-events-none fixed inset-x-0 bottom-5 z-20 flex flex-col items-center px-4">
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
            aria-label="Cinema shader selector"
            className="pointer-events-auto flex max-w-[min(900px,94vw)] flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-white/25 bg-black/65 p-1.5 backdrop-blur-xl"
          >
            {SHADER_SCENES.map((item) => {
              const selected = item.id === activeId;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveId(item.id)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                    selected
                      ? 'bg-white text-zinc-950'
                      : 'text-zinc-200 hover:bg-white/15 hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => {
                pulseRef.current = 1.25;
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-3 py-1.5 text-xs font-medium text-zinc-950 whitespace-nowrap transition-colors hover:bg-sky-400"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Pulse</span>
            </button>
          </nav>
        )}
      </div>
    </div>
  );
};
