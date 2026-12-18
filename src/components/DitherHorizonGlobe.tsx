import React, { useEffect, useRef } from 'react';

interface DitherHorizonGlobeProps {
  theme: 'light' | 'dark';
}

// Simplified real-world continent polygons [lonDeg, latDeg]
const CONTINENT_POLYGONS: [number, number][][] = [
  // North America + Central America
  [
    [-168, 66], [-156, 71], [-134, 69], [-112, 70], [-94, 71], [-80, 63],
    [-64, 60], [-53, 47], [-66, 44], [-75, 36], [-81, 25], [-89, 21],
    [-84, 10], [-78, 8], [-85, 11], [-94, 16], [-105, 20], [-113, 30],
    [-124, 41], [-125, 49], [-137, 58], [-152, 60], [-164, 55],
  ],
  // Greenland
  [
    [-52, 60], [-42, 60], [-22, 70], [-18, 81], [-45, 83], [-68, 77], [-56, 68],
  ],
  // South America
  [
    [-78, 9], [-71, 12], [-61, 10], [-50, 1], [-35, -6], [-39, -18],
    [-48, -28], [-58, -38], [-66, -50], [-70, -55], [-75, -48], [-71, -30],
    [-70, -18], [-81, -5], [-78, 4],
  ],
  // Africa
  [
    [-17, 15], [-13, 28], [-6, 36], [10, 37], [25, 32], [33, 31], [43, 12],
    [51, 12], [41, -2], [40, -14], [35, -24], [28, -33], [18, -35],
    [14, -22], [11, -6], [8, 4], [-8, 5],
  ],
  // Madagascar
  [
    [44, -25], [47, -25], [50, -13], [48, -13],
  ],
  // Europe
  [
    [-9, 37], [-9, 43], [-2, 44], [-5, 49], [2, 51], [8, 55], [5, 61],
    [18, 70], [32, 70], [44, 67], [60, 68], [58, 52], [44, 44], [29, 41],
    [22, 37], [15, 38], [8, 44], [3, 42], [-5, 36],
  ],
  // UK & Ireland
  [
    [-10, 51], [-10, 55], [-6, 58], [-2, 58], [1, 53], [1, 51], [-5, 50],
  ],
  // Asia + India + SE Asia
  [
    [28, 41], [42, 42], [54, 40], [60, 52], [60, 68], [76, 73], [105, 76],
    [140, 72], [176, 66], [162, 59], [142, 54], [134, 43], [129, 35],
    [122, 40], [121, 31], [114, 22], [108, 16], [104, 2], [98, 15],
    [91, 22], [81, 14], [77, 8], [72, 20], [66, 25], [56, 26], [48, 30],
    [36, 30], [35, 36],
  ],
  // Japan
  [
    [130, 32], [136, 34], [141, 41], [145, 44], [140, 44], [138, 38], [132, 34],
  ],
  // Indonesia / Borneo / Sumatra
  [
    [96, 5], [105, -6], [115, -8], [118, 4], [109, 2], [102, 1],
  ],
  // Australia
  [
    [114, -22], [123, -16], [131, -12], [137, -14], [142, -11], [149, -20],
    [153, -28], [150, -37], [139, -36], [129, -32], [115, -34], [113, -27],
  ],
  // New Zealand
  [
    [167, -46], [172, -43], [178, -37], [175, -35], [172, -41],
  ],
];

const ARID_ZONES: [number, number, number, number][] = [
  [12, 23, 28, 12],
  [46, 24, 14, 10],
  [65, 41, 22, 10],
  [98, 41, 18, 7],
  [132, -24, 14, 8],
  [-111, 32, 10, 7],
];

function pointInPolygon(lon: number, lat: number, poly: [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    const intersect =
      yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

const TEX_W = 720;
const TEX_H = 360;
const EARTH_TEX_DATA = new Uint8Array(TEX_W * TEX_H * 4);

(() => {
  const landRaw = new Float32Array(TEX_W * TEX_H);
  const polyBounds = CONTINENT_POLYGONS.map((poly) => {
    let minX = 999, maxX = -999, minY = 999, maxY = -999;
    for (const [px, py] of poly) {
      if (px < minX) minX = px;
      if (px > maxX) maxX = px;
      if (py < minY) minY = py;
      if (py > maxY) maxY = py;
    }
    return { poly, minX, maxX, minY, maxY };
  });

  for (let y = 0; y < TEX_H; y++) {
    const lat = 89.75 - y * 0.5;
    for (let x = 0; x < TEX_W; x++) {
      const lon = -179.75 + x * 0.5;
      let isLand = false;
      for (let p = 0; p < polyBounds.length; p++) {
        const b = polyBounds[p];
        if (lon >= b.minX && lon <= b.maxX && lat >= b.minY && lat <= b.maxY) {
          if (pointInPolygon(lon, lat, b.poly)) {
            isLand = true;
            break;
          }
        }
      }
      landRaw[y * TEX_W + x] = isLand ? 1 : 0;
    }
  }

  const blurH = new Float32Array(TEX_W * TEX_H);
  const blurV = new Float32Array(TEX_W * TEX_H);
  const rad = 5;
  const inv = 1 / (rad * 2 + 1);

  for (let y = 0; y < TEX_H; y++) {
    const rowOff = y * TEX_W;
    for (let x = 0; x < TEX_W; x++) {
      let sum = 0;
      for (let k = -rad; k <= rad; k++) {
        const sx = (x + k + TEX_W) % TEX_W;
        sum += landRaw[rowOff + sx];
      }
      blurH[rowOff + x] = sum * inv;
    }
  }

  for (let y = 0; y < TEX_H; y++) {
    for (let x = 0; x < TEX_W; x++) {
      let sum = 0;
      for (let k = -rad; k <= rad; k++) {
        const sy = Math.max(0, Math.min(TEX_H - 1, y + k));
        sum += blurH[sy * TEX_W + x];
      }
      blurV[y * TEX_W + x] = sum * inv;
    }
  }

  for (let y = 0; y < TEX_H; y++) {
    const lat = 89.75 - y * 0.5;
    for (let x = 0; x < TEX_W; x++) {
      const lon = -179.75 + x * 0.5;
      const idx = y * TEX_W + x;
      const land = landRaw[idx];
      const shelf = blurV[idx];

      let arid = 0;
      if (land > 0.5) {
        for (let a = 0; a < ARID_ZONES.length; a++) {
          const [ax, ay, rx, ry] = ARID_ZONES[a];
          const dx = (lon - ax) / rx;
          const dy = (lat - ay) / ry;
          const d2 = dx * dx + dy * dy;
          if (d2 < 1.0) {
            arid = Math.max(arid, Math.pow(1.0 - d2, 1.35));
          }
        }
      }

      const o = idx * 4;
      EARTH_TEX_DATA[o] = Math.round(land * 255);
      EARTH_TEX_DATA[o + 1] = Math.round(shelf * 255);
      EARTH_TEX_DATA[o + 2] = Math.round(arid * 255);
      EARTH_TEX_DATA[o + 3] = 255;
    }
  }
})();

const VERTEX_SHADER = `#version 300 es
precision highp float;
layout(location = 0) in vec2 a_pos;
void main() {
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

// Fine, Clean 4K Colorful Bayer 4x4 Pixel-Dithered Earth Shader
const FRAGMENT_SHADER = `#version 300 es
precision highp float;

uniform vec2 u_resolution;
uniform vec2 u_center;
uniform float u_radius;
uniform float u_dpr;
uniform float u_rotY;
uniform float u_cloudRot;
uniform float u_time;
uniform float u_isLight;
uniform sampler2D u_earthTex;

out vec4 outColor;

float hash31(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}

float noise3(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);

  float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
  float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
  float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
  float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
  float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
  float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
  float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
  float n111 = hash31(i + vec3(1.0, 1.0, 1.0));

  return mix(
    mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y),
    mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y),
    f.z
  );
}

float fbm(vec3 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise3(p);
    p = p * 2.07 + vec3(13.1, 7.7, 5.3);
    a *= 0.5;
  }
  return v;
}

float bayer4x4(vec2 cell) {
  int x = int(mod(cell.x, 4.0));
  int y = int(mod(cell.y, 4.0));
  int a = x ^ y;
  int idx = ((a & 1) << 3) | ((y & 1) << 2) | (((a >> 1) & 1) << 1) | ((y >> 1) & 1);
  return (float(idx) + 0.5) / 16.0;
}

vec3 ditherQuantize(vec3 col, float levels, float dither) {
  return floor(clamp(col, 0.0, 1.0) * levels + dither) / levels;
}

void main() {
  // Fine, clean editorial micro-pixel grid (~2.5 CSS px dots)
  float pitch = max(2.2, 2.5 * u_dpr);
  vec2 cell = floor(gl_FragCoord.xy / pitch);
  vec2 cellUV = fract(gl_FragCoord.xy / pitch);

  float gap = 0.14;
  float pixelDot = step(gap, cellUV.x) * step(cellUV.x, 1.0 - gap) *
                   step(gap, cellUV.y) * step(cellUV.y, 1.0 - gap);
  if (pixelDot < 0.5) {
    outColor = vec4(0.0);
    return;
  }

  float bayer = bayer4x4(cell);
  vec2 samplePos = (cell + 0.5) * pitch;
  vec2 p = (samplePos - u_center) / u_radius;
  float r2 = dot(p, p);

  vec3 sunDir = normalize(vec3(-0.62, 0.52, 0.58));

  // Subtle Bayer-Dithered Atmospheric Halo fading softly into the card background
  if (r2 >= 1.0) {
    float r = sqrt(r2);
    if (r > 1.18) {
      outColor = vec4(0.0);
      return;
    }
    float dist = (r - 1.0) / 0.18;
    float haloProb = exp(-dist * 4.6) * mix(0.75, 0.45, u_isLight);
    if (haloProb < bayer) {
      outColor = vec4(0.0);
      return;
    }

    vec3 haloCol = mix(vec3(0.22, 0.62, 0.98), vec3(0.56, 0.86, 1.0), 1.0 - dist);
    float alpha = mix(0.75, 0.62, u_isLight) * (1.0 - dist * 0.4);
    outColor = vec4(haloCol * alpha, alpha);
    return;
  }

  float dz = sqrt(max(0.0, 1.0 - r2));
  vec3 nScreen = vec3(p.x, p.y, dz);

  // Earth axial tilt toward viewer
  float tilt = 0.25;
  float cosT = cos(tilt);
  float sinT = sin(tilt);
  float ty = p.y * cosT + dz * sinT;
  float tz = -p.y * sinT + dz * cosT;

  // Prograde rotation (West -> East)
  float cosR = cos(u_rotY);
  float sinR = sin(u_rotY);
  vec3 earthPos = vec3(
    p.x * cosR - tz * sinR,
    ty,
    p.x * sinR + tz * cosR
  );

  float lat = asin(clamp(earthPos.y, -1.0, 1.0));
  float lon = atan(earthPos.x, earthPos.z);

  vec2 uv = vec2(lon / 6.28318530718 + 0.5, 0.5 - lat / 3.14159265359);
  vec3 tex = texture(u_earthTex, uv).rgb;

  float detailN = fbm(earthPos * 5.2);
  float microN = fbm(earthPos * 14.0);
  float landMask = step(0.49, tex.r + (detailN - 0.5) * 0.14);
  float shelf = tex.g;
  float arid = tex.b;

  // Balanced, refined colorful Ocean & Biome tones
  float shallowFactor = smoothstep(0.08, 0.62, shelf) * (1.0 - landMask);
  vec3 deepOcean = mix(vec3(0.06, 0.18, 0.48), vec3(0.14, 0.32, 0.72), u_isLight);
  vec3 midOcean = vec3(0.12, 0.44, 0.86);
  vec3 shallowReef = vec3(0.10, 0.74, 0.84);
  vec3 oceanCol = mix(deepOcean, midOcean, 0.45 + 0.55 * detailN);
  oceanCol = mix(oceanCol, shallowReef, pow(shallowFactor, 1.15) * 0.82);

  float absLat = abs(earthPos.y);
  vec3 rainforest = vec3(0.10, 0.56, 0.30);
  vec3 temperate = vec3(0.24, 0.66, 0.34);
  vec3 desert = vec3(0.90, 0.70, 0.38);
  vec3 polarIce = vec3(0.95, 0.98, 1.0);

  vec3 landCol = mix(rainforest, temperate, smoothstep(0.15, 0.55, absLat));
  landCol = mix(landCol, desert, clamp(arid * (0.75 + 0.35 * microN), 0.0, 0.90));
  float snowMask = step(0.80, absLat + (detailN - 0.5) * 0.12);
  landCol = mix(landCol, polarIce, snowMask);

  vec3 surfaceCol = mix(oceanCol, landCol, landMask);

  float sunDotRaw = dot(nScreen, sunDir);
  float diff = clamp(sunDotRaw + (microN - 0.5) * 0.18 * landMask, 0.0, 1.0);
  float terminator = smoothstep(-0.20, 0.24, sunDotRaw);

  // Subtle drifting clouds
  float cosC = cos(u_cloudRot);
  float sinC = sin(u_cloudRot);
  vec3 cloudPos = vec3(
    p.x * cosC - tz * sinC,
    ty,
    p.x * sinC + tz * cosC
  );
  float clouds = step(0.58, fbm(cloudPos * 3.5 + vec3(u_time * 0.03, 0.0, 0.0)) + (bayer - 0.5) * 0.22);

  float ambient = mix(0.30, 0.56, u_isLight);
  vec3 litSurface = surfaceCol * (ambient + 0.85 * diff);
  litSurface = mix(litSurface, vec3(0.98, 0.99, 1.0), clouds * (0.38 + 0.42 * terminator));

  // Subtle golden city lights on night landmasses
  float nightMask = smoothstep(0.12, -0.24, sunDotRaw);
  float cityNoise = noise3(earthPos * 36.0);
  float cityGlow = step(0.79, cityNoise) * step(0.45, detailN) * landMask * (1.0 - snowMask) * (1.0 - arid * 0.7) * nightMask * (1.0 - clouds);
  litSurface += vec3(1.0, 0.78, 0.28) * cityGlow * mix(1.1, 0.35, u_isLight);

  // Atmospheric Fresnel rim
  float fresnel = pow(1.0 - dz, 2.8);
  vec3 atmoRim = mix(vec3(0.26, 0.68, 1.0), vec3(0.62, 0.90, 1.0), fresnel);
  litSurface = mix(litSurface, atmoRim, fresnel * (0.45 + 0.38 * terminator));

  // Ordered Bayer halftone fade on shadow side for clean vector50-inspired simplicity
  float keepProb = clamp(0.28 + terminator * 0.72 + landMask * 0.45 + fresnel * 0.65 + cityGlow, 0.0, 1.0);
  if (keepProb < bayer) {
    outColor = vec4(0.0);
    return;
  }

  vec3 finalPixel = ditherQuantize(litSurface, 8.0, bayer);
  outColor = vec4(finalPixel, 1.0);
}
`;

function compileShader(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader | null {
  const sh = gl.createShader(type);
  if (!sh) return null;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    gl.deleteShader(sh);
    return null;
  }
  return sh;
}

interface Star {
  xFrac: number;
  yFrac: number;
  phase: number;
  speed: number;
  color: string;
}

export const DitherHorizonGlobe: React.FC<DitherHorizonGlobeProps> = ({ theme }) => {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const backCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const glCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const frontCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const backCanvas = backCanvasRef.current;
    const glCanvas = glCanvasRef.current;
    const frontCanvas = frontCanvasRef.current;
    if (!wrap || !backCanvas || !glCanvas || !frontCanvas) return;

    const backCtx = backCanvas.getContext('2d');
    const frontCtx = frontCanvas.getContext('2d');
    if (!backCtx || !frontCtx) return;

    const gl = glCanvas.getContext('webgl2', {
      alpha: true,
      antialias: false,
      premultipliedAlpha: true,
      powerPreference: 'high-performance',
    });

    const isLight = theme === 'light';
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let program: WebGLProgram | null = null;
    let vao: WebGLVertexArrayObject | null = null;
    let tex: WebGLTexture | null = null;
    let uRes: WebGLUniformLocation | null = null;
    let uCenter: WebGLUniformLocation | null = null;
    let uRadius: WebGLUniformLocation | null = null;
    let uDpr: WebGLUniformLocation | null = null;
    let uRotY: WebGLUniformLocation | null = null;
    let uCloudRot: WebGLUniformLocation | null = null;
    let uTime: WebGLUniformLocation | null = null;
    let uIsLight: WebGLUniformLocation | null = null;

    if (gl) {
      const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
      const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
      if (vs && fs) {
        program = gl.createProgram();
        if (program) {
          gl.attachShader(program, vs);
          gl.attachShader(program, fs);
          gl.linkProgram(program);
          if (gl.getProgramParameter(program, gl.LINK_STATUS)) {
            uRes = gl.getUniformLocation(program, 'u_resolution');
            uCenter = gl.getUniformLocation(program, 'u_center');
            uRadius = gl.getUniformLocation(program, 'u_radius');
            uDpr = gl.getUniformLocation(program, 'u_dpr');
            uRotY = gl.getUniformLocation(program, 'u_rotY');
            uCloudRot = gl.getUniformLocation(program, 'u_cloudRot');
            uTime = gl.getUniformLocation(program, 'u_time');
            uIsLight = gl.getUniformLocation(program, 'u_isLight');

            vao = gl.createVertexArray();
            gl.bindVertexArray(vao);
            const buf = gl.createBuffer();
            gl.bindBuffer(gl.ARRAY_BUFFER, buf);
            gl.bufferData(
              gl.ARRAY_BUFFER,
              new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
              gl.STATIC_DRAW
            );
            gl.enableVertexAttribArray(0);
            gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

            tex = gl.createTexture();
            gl.bindTexture(gl.TEXTURE_2D, tex);
            gl.texImage2D(
              gl.TEXTURE_2D,
              0,
              gl.RGBA,
              TEX_W,
              TEX_H,
              0,
              gl.RGBA,
              gl.UNSIGNED_BYTE,
              EARTH_TEX_DATA
            );
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          }
        }
      }
    }

    // Minimalist quiet pinpoint stars for dark mode only
    const starPalette = ['#FFFFFF', '#BAE6FD', '#FDE68A'];
    const stars: Star[] = Array.from({ length: 28 }, (_, i) => ({
      xFrac: ((i * 79 + 17) % 1000) / 1000,
      yFrac: ((i * 193 + 37) % 860) / 1000,
      phase: (i * 1.41) % (Math.PI * 2),
      speed: 1.2 + ((i * 13) % 8) * 0.25,
      color: starPalette[i % starPalette.length],
    }));

    let width = 0;
    let height = 0;
    let pw = 1;
    let ph = 1;
    let dpr = 1;

    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 3);
      width = rect.width;
      height = rect.height;

      pw = Math.max(1, Math.floor(width * dpr));
      ph = Math.max(1, Math.floor(height * dpr));

      for (const c of [backCanvas, glCanvas, frontCanvas]) {
        c.width = pw;
        c.height = ph;
      }

      backCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      frontCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      backCtx.imageSmoothingEnabled = false;
      frontCtx.imageSmoothingEnabled = false;
      if (gl) {
        gl.viewport(0, 0, pw, ph);
      }
    };

    resize();
    window.addEventListener('resize', resize);

    // Compact, clean, jewel-like minimalist satellite (~26px wide)
    const drawCleanSatellite = (
      ctx: CanvasRenderingContext2D,
      sx: number,
      sy: number,
      nadirAngle: number,
      scale: number,
      alpha: number,
      elapsed: number
    ) => {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(nadirAngle - Math.PI / 2);
      ctx.scale(scale, scale);
      ctx.globalAlpha = alpha;

      // Subtle atmospheric glow
      const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, 14);
      glow.addColorStop(
        0,
        isLight ? 'rgba(37, 99, 235, 0.22)' : 'rgba(56, 189, 248, 0.34)'
      );
      glow.addColorStop(1, 'rgba(37, 99, 235, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();

      // Thin truss crossbar
      ctx.strokeStyle = isLight ? '#18181B' : '#CBD5E1';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-12.5, 0);
      ctx.lineTo(12.5, 0);
      ctx.stroke();

      // Crisp left & right sapphire solar wings (pixel-clean rectangles)
      const wingFill = isLight ? '#1D4ED8' : '#3B82F6';
      const wingStroke = isLight ? '#0F172A' : '#E0F2FE';
      ctx.fillStyle = wingFill;
      ctx.strokeStyle = wingStroke;
      ctx.lineWidth = 0.75;

      ctx.fillRect(-13.5, -2.5, 8.2, 5);
      ctx.strokeRect(-13.5, -2.5, 8.2, 5);
      ctx.fillRect(5.3, -2.5, 8.2, 5);
      ctx.strokeRect(5.3, -2.5, 8.2, 5);

      // Fine solar cell dividers
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.lineWidth = 0.55;
      for (const gx of [-9.4, 9.4]) {
        ctx.beginPath();
        ctx.moveTo(gx, -2.4);
        ctx.lineTo(gx, 2.4);
        ctx.stroke();
      }

      // Compact metallic gold spacecraft bus
      ctx.fillStyle = '#F59E0B';
      ctx.strokeStyle = isLight ? '#09090B' : '#FEF3C7';
      ctx.lineWidth = 0.8;
      ctx.fillRect(-3.1, -3.1, 6.2, 6.2);
      ctx.strokeRect(-3.1, -3.1, 6.2, 6.2);

      // Tiny dish facing Earth nadir
      ctx.strokeStyle = isLight ? '#2563EB' : '#93C5FD';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(0, 5.2, 2.6, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();

      // Tiny blinking beacon
      const blink = 0.45 + 0.55 * Math.sin(elapsed * 6.0);
      ctx.fillStyle = isLight
        ? `rgba(34, 211, 238, ${blink})`
        : `rgba(253, 224, 71, ${blink})`;
      ctx.fillRect(-0.8, -0.8, 1.6, 1.6);

      ctx.restore();
    };

    let lastTime = performance.now();
    let rotY = -1.25;
    let cloudRot = -0.9;
    let orbitTheta = 0.68;
    let elapsed = 0;
    let animId = 0;

    const renderFrame = () => {
      if (width <= 0 || height <= 0) return;

      const radius = Math.min(width * 0.34, height * 0.90);
      const cx = width * 0.5;
      const cy = height + radius * 0.25;

      const orbitA = radius * 1.24;
      const orbitB = radius * 0.22;
      const orbitCenterY = cy - radius * 0.78;
      const orbitTilt = -0.24;
      const cosOT = Math.cos(orbitTilt);
      const sinOT = Math.sin(orbitTilt);

      const getOrbitPoint = (ang: number) => {
        const ox = Math.cos(ang) * orbitA;
        const oy = Math.sin(ang) * orbitB;
        const rx = ox * cosOT - oy * sinOT;
        const ry2 = ox * sinOT + oy * cosOT;
        const z = Math.sin(ang);
        return { x: cx + rx, y: orbitCenterY + ry2, z };
      };

      const satNow = getOrbitPoint(orbitTheta);
      const satNadir = Math.atan2(cy - satNow.y, cx - satNow.x);

      // --- LAYER 1: Quiet Starfield (dark mode) & Back Orbital Ring ---
      backCtx.clearRect(0, 0, width, height);

      if (!isLight) {
        for (let i = 0; i < stars.length; i++) {
          const s = stars[i];
          const tw = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(elapsed * s.speed + s.phase));
          backCtx.globalAlpha = tw * 0.75;
          backCtx.fillStyle = s.color;
          backCtx.fillRect(Math.round(s.xFrac * width), Math.round(s.yFrac * height), 1.6, 1.6);
        }
        backCtx.globalAlpha = 1;
      }

      // Subtle dashed back orbit
      backCtx.save();
      backCtx.strokeStyle = isLight
        ? 'rgba(24, 24, 27, 0.14)'
        : 'rgba(148, 163, 184, 0.18)';
      backCtx.lineWidth = 1;
      backCtx.setLineDash([3, 5]);
      backCtx.beginPath();
      for (let i = 0; i <= 42; i++) {
        const a = Math.PI + (i / 42) * Math.PI;
        const pt = getOrbitPoint(a);
        if (i === 0) backCtx.moveTo(pt.x, pt.y);
        else backCtx.lineTo(pt.x, pt.y);
      }
      backCtx.stroke();
      backCtx.restore();

      if (satNow.z < 0) {
        const backScale = 0.94 + (1 + satNow.z) * 0.14;
        drawCleanSatellite(backCtx, satNow.x, satNow.y, satNadir, backScale, 0.72, elapsed);
      }

      // --- LAYER 2: Fine 4K Colorful Pixel-Dithered Earth Sphere ---
      if (gl && program && vao && tex) {
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(program);
        gl.bindVertexArray(vao);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, tex);

        gl.uniform2f(uRes, pw, ph);
        gl.uniform2f(uCenter, cx * dpr, ph - cy * dpr);
        gl.uniform1f(uRadius, radius * dpr);
        gl.uniform1f(uDpr, dpr);
        gl.uniform1f(uRotY, rotY);
        gl.uniform1f(uCloudRot, cloudRot);
        gl.uniform1f(uTime, elapsed);
        gl.uniform1f(uIsLight, isLight ? 1.0 : 0.0);

        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }

      // --- LAYER 3: Front Orbital Ring, Graceful Tail & Compact Satellite ---
      frontCtx.clearRect(0, 0, width, height);

      frontCtx.save();
      frontCtx.strokeStyle = isLight
        ? 'rgba(37, 99, 235, 0.28)'
        : 'rgba(96, 165, 250, 0.36)';
      frontCtx.lineWidth = 1;
      frontCtx.setLineDash([3, 4]);
      frontCtx.beginPath();
      for (let i = 0; i <= 48; i++) {
        const a = (i / 48) * Math.PI;
        const pt = getOrbitPoint(a);
        if (i === 0) frontCtx.moveTo(pt.x, pt.y);
        else frontCtx.lineTo(pt.x, pt.y);
      }
      frontCtx.stroke();
      frontCtx.setLineDash([]);

      // Clean short fading orbital trail behind satellite
      const trailPoints: { x: number; y: number }[] = [];
      for (let i = 0; i <= 14; i++) {
        const a = orbitTheta - (i / 14) * 0.34;
        const pt = getOrbitPoint(a);
        if (pt.z < -0.02) {
          const dEarth = Math.hypot(pt.x - cx, pt.y - cy);
          if (dEarth < radius) break;
        }
        trailPoints.push({ x: pt.x, y: pt.y });
      }
      if (trailPoints.length > 1) {
        for (let i = 0; i < trailPoints.length - 1; i++) {
          const fade = 1 - i / (trailPoints.length - 1);
          frontCtx.strokeStyle = isLight
            ? `rgba(37, 99, 235, ${fade * 0.55})`
            : `rgba(56, 189, 248, ${fade * 0.72})`;
          frontCtx.lineWidth = 1.4 * fade + 0.4;
          frontCtx.beginPath();
          frontCtx.moveTo(trailPoints[i].x, trailPoints[i].y);
          frontCtx.lineTo(trailPoints[i + 1].x, trailPoints[i + 1].y);
          frontCtx.stroke();
        }
      }
      frontCtx.restore();

      if (satNow.z >= 0) {
        const frontScale = 1.15 + satNow.z * 0.22;
        drawCleanSatellite(frontCtx, satNow.x, satNow.y, satNadir, frontScale, 1, elapsed);
      }
    };

    if (prefersReducedMotion) {
      renderFrame();
    } else {
      const tick = (now: number) => {
        const dt = Math.min(Math.max((now - lastTime) / 1000, 0.0005), 0.05);
        lastTime = now;
        elapsed += dt;
        rotY += dt * 0.14;
        cloudRot += dt * 0.19;
        orbitTheta = (orbitTheta + dt * 0.40) % (Math.PI * 2);
        renderFrame();
        animId = window.requestAnimationFrame(tick);
      };
      animId = window.requestAnimationFrame(tick);
    }

    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
      if (gl) {
        if (tex) gl.deleteTexture(tex);
        if (vao) gl.deleteVertexArray(vao);
        if (program) gl.deleteProgram(program);
      }
    };
  }, [theme]);

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-0 h-52 w-full sm:h-64"
    >
      <canvas ref={backCanvasRef} className="absolute inset-0 h-full w-full" />
      <canvas ref={glCanvasRef} className="absolute inset-0 h-full w-full" />
      <canvas ref={frontCanvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
};
