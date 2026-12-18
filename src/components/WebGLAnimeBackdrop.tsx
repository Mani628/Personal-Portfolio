import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';

interface WebGLAnimeBackdropProps {
  lightImageSrc: string;
  darkImageSrc: string;
  theme: 'light' | 'dark';
}

const VERTEX_SHADER = `#version 300 es
in vec2 a_position;
out vec2 v_uv;
void main() {
  v_uv = vec2(a_position.x * 0.5 + 0.5, 0.5 - a_position.y * 0.5);
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;

uniform sampler2D u_tex;
uniform float u_time;
uniform float u_isLight;
uniform vec2 u_resolution;

in vec2 v_uv;
out vec4 outColor;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p *= 2.03;
    a *= 0.5;
  }
  return v;
}

float boxMask(vec2 uv, vec2 bmin, vec2 bmax, float feather) {
  vec2 d1 = smoothstep(bmin - feather, bmin + feather, uv);
  vec2 d2 = 1.0 - smoothstep(bmax - feather, bmax + feather, uv);
  return d1.x * d1.y * d2.x * d2.y;
}

void main() {
  // Strictly fixed cover-fit UV coordinates (16:9 artwork, zero camera or mountain movement)
  float texAspect = 16.0 / 9.0;
  float viewAspect = max(u_resolution.x, 1.0) / max(u_resolution.y, 1.0);
  vec2 uv = v_uv;
  if (viewAspect > texAspect) {
    float scale = texAspect / viewAspect;
    uv.y = (uv.y - 0.5) * scale + 0.5;
  } else {
    float scale = viewAspect / texAspect;
    uv.x = (uv.x - 0.5) * scale + 0.5;
  }

  float t = u_time;

  // Original unwarped sample keeps mountains, pier, pavilion & stones 100% rigid
  vec3 origColor = texture(u_tex, clamp(uv, 0.002, 0.998)).rgb;
  float origLuma = dot(origColor, vec3(0.299, 0.587, 0.114));

  if (u_isLight > 0.5) {
    // --- LIGHT MODE: SUNLIT CELESTIAL LAKESIDE PAVILION & GARDEN ---
    float inLakeBounds = boxMask(uv, vec2(0.02, 0.455), vec2(0.98, 0.870), 0.025);
    float pierSlopeY = 0.725 - 0.180 * clamp((uv.x - 0.19) / 0.52, 0.0, 1.0);
    float pierMask = boxMask(uv, vec2(0.180, pierSlopeY - 0.055), vec2(0.710, pierSlopeY + 0.068), 0.015);
    float pavilionMask = boxMask(uv, vec2(0.525, 0.285), vec2(0.835, 0.600), 0.018);

    float shoreMask = (1.0 - smoothstep(0.76, 0.86, uv.y)) *
                      (1.0 - (1.0 - smoothstep(0.18, 0.30, uv.x)) * smoothstep(0.60, 0.74, uv.y)) *
                      (1.0 - smoothstep(0.56, 0.68, uv.x) * smoothstep(0.66, 0.78, uv.y));

    float waterColorGate = smoothstep(0.01, 0.10, origColor.b - origColor.r * 0.82) *
                           smoothstep(0.01, 0.09, origColor.g - origColor.r * 0.78);
    float lakeMask = clamp(inLakeBounds * (1.0 - pierMask) * (1.0 - pavilionMask) * shoreMask, 0.0, 1.0) * waterColorGate;

    // Outer cherry blossom trees & foreground flower garden
    float leftTree = (1.0 - smoothstep(0.18, 0.28, uv.x)) * (1.0 - smoothstep(0.46, 0.58, uv.y));
    float rightTree = smoothstep(0.72, 0.84, uv.x) * (1.0 - smoothstep(0.52, 0.64, uv.y));
    float treeMask = clamp(leftTree + rightTree, 0.0, 1.0);

    float leftFlower = (1.0 - smoothstep(0.18, 0.28, uv.x)) * smoothstep(0.64, 0.76, uv.y);
    float rightFlower = smoothstep(0.56, 0.68, uv.x) * smoothstep(0.68, 0.78, uv.y);
    float flowerMask = clamp((leftFlower + rightFlower) * (1.0 - lakeMask), 0.0, 1.0);

    // Smooth glistening turquoise lake wavelets
    float lWave1 = sin(uv.y * 135.0 - t * 1.9 + noise(uv * 16.0) * 3.0);
    float lWave2 = cos(uv.x * 54.0 + uv.y * 85.0 + t * 1.4);
    vec2 lakeUv = uv + vec2(lWave2 * 0.0012, lWave1 * 0.0010) * lakeMask;
    vec3 rawLake = texture(u_tex, clamp(lakeUv, 0.002, 0.998)).rgb;
    float srcWaterGate = smoothstep(0.0, 0.08, rawLake.b - rawLake.r * 0.82);
    vec3 lakeColor = mix(origColor, rawLake, srcWaterGate);

    // Gentle morning breeze in cherry blossom canopies & foreground flowers
    float treeFlutter = sin(t * 2.2 + uv.x * 32.0 + uv.y * 26.0) * 0.0011 + sin(t * 1.05 + uv.y * 9.0) * 0.0010;
    vec2 treeOffset = vec2(treeFlutter, sin(t * 1.5 + uv.x * 16.0) * 0.0006) * treeMask;
    float flowerWave = sin(t * 1.6 + uv.x * 24.0 + uv.y * 10.0) * 0.0015;
    vec2 flowerOffset = vec2(flowerWave, abs(flowerWave) * 0.25) * flowerMask * smoothstep(0.99, 0.70, uv.y);

    vec3 baseColor = texture(u_tex, clamp(uv + treeOffset + flowerOffset, 0.002, 0.998)).rgb;
    vec3 color = mix(baseColor, lakeColor, lakeMask * 0.90);

    // Crisp sunlight diamond caustics across turquoise lake
    float caustic = smoothstep(0.72, 0.97, lWave1 * 0.5 + 0.5) *
                    smoothstep(0.45, 0.84, noise(vec2(uv.x * 38.0, uv.y * 28.0 - t * 1.1)));
    color += vec3(0.92, 0.99, 1.0) * caustic * lakeMask * 0.24;

    // Volumetric golden morning sunbeams radiating smoothly from top-left sky
    float beamAngle = (uv.x * 0.82 + uv.y * 0.56);
    float rays = pow(max(0.0, sin(beamAngle * 15.0 - t * 0.32) * 0.5 + 0.5), 3.0);
    float rayMask = (1.0 - smoothstep(0.18, 0.82, uv.y)) * (1.0 - smoothstep(0.15, 0.92, uv.x));
    color += vec3(1.0, 0.95, 0.82) * rays * rayMask * 0.09;

    // Soft glass observatory golden sunlight shimmer
    float glassWarmth = boxMask(uv, vec2(0.56, 0.36), vec2(0.74, 0.52), 0.04) *
                        smoothstep(0.65, 0.92, origLuma);
    color += vec3(1.0, 0.92, 0.70) * glassWarmth * (0.06 + 0.04 * sin(t * 1.4));

    outColor = vec4(color, 1.0);
  } else {
    // --- DARK MODE: VIBRANT TWILIGHT SAKURA & LANTERN LAKE + ETHEREAL AURORA ---
    float inLakeBounds = boxMask(uv, vec2(0.08, 0.485), vec2(0.93, 0.910), 0.025);
    float pierSlopeY = 0.725 - 0.195 * clamp((uv.x - 0.18) / 0.56, 0.0, 1.0);
    float pierMask = boxMask(uv, vec2(0.175, pierSlopeY - 0.048), vec2(0.755, pierSlopeY + 0.068), 0.015);
    float pavilionMask = boxMask(uv, vec2(0.585, 0.375), vec2(0.765, 0.585), 0.018);

    float shoreMask = (1.0 - smoothstep(0.78, 0.87, uv.y)) *
                      (1.0 - (1.0 - smoothstep(0.18, 0.28, uv.x)) * smoothstep(0.60, 0.72, uv.y)) *
                      (1.0 - smoothstep(0.80, 0.88, uv.x) * smoothstep(0.58, 0.70, uv.y));

    float waterColorGate = smoothstep(-0.02, 0.07, origColor.b - origColor.r * 0.65) *
                           smoothstep(0.18, 0.36, origLuma);
    float lakeMask = clamp(inLakeBounds * (1.0 - pierMask) * (1.0 - pavilionMask) * shoreMask, 0.0, 1.0) * waterColorGate;

    float leftTree = (1.0 - smoothstep(0.15, 0.25, uv.x)) * (1.0 - smoothstep(0.42, 0.54, uv.y));
    float rightTree = smoothstep(0.75, 0.86, uv.x) * (1.0 - smoothstep(0.44, 0.56, uv.y));
    float treeMask = clamp(leftTree + rightTree, 0.0, 1.0);

    float leftFlower = (1.0 - smoothstep(0.15, 0.25, uv.x)) * smoothstep(0.66, 0.76, uv.y);
    float rightFlower = smoothstep(0.79, 0.88, uv.x) * smoothstep(0.64, 0.74, uv.y);
    float flowerMask = clamp(leftFlower + rightFlower, 0.0, 1.0);

    // Serene glassy mirror-lake horizontal wavelets
    float lWave1 = sin(uv.y * 140.0 - t * 1.6 + noise(uv * 16.0) * 2.8);
    float lWave2 = sin(uv.x * 48.0 + uv.y * 90.0 + t * 1.15);
    vec2 lakeUv = uv + vec2(lWave2 * 0.0011, lWave1 * 0.0009) * lakeMask;
    vec3 lakeColor = texture(u_tex, clamp(lakeUv, 0.002, 0.998)).rgb;

    float treeFlutter = sin(t * 2.1 + uv.x * 30.0 + uv.y * 26.0) * 0.0009 + sin(t * 1.0 + uv.y * 9.0) * 0.0008;
    vec2 treeOffset = vec2(treeFlutter, sin(t * 1.4 + uv.x * 14.0) * 0.0005) * treeMask;
    float flowerWave = sin(t * 1.5 + uv.x * 26.0 + uv.y * 12.0) * 0.0013;
    vec2 flowerOffset = vec2(flowerWave, abs(flowerWave) * 0.22) * flowerMask * smoothstep(0.99, 0.68, uv.y);

    vec3 baseColor = texture(u_tex, clamp(uv + treeOffset + flowerOffset, 0.002, 0.998)).rgb;
    vec3 color = mix(baseColor, lakeColor, lakeMask * 0.88);

    // Ethereal translucent twilight aurora silk ribbon drifting smoothly high in upper sky (above mountains)
    float skyOnly = (1.0 - smoothstep(0.18, 0.34, uv.y)) *
                    smoothstep(0.16, 0.28, uv.x) * (1.0 - smoothstep(0.72, 0.84, uv.x));
    float auroraWave = fbm(vec2(uv.x * 4.5 - t * 0.08, uv.y * 8.0 + sin(uv.x * 6.0 + t * 0.25) * 0.4));
    float auroraBand = smoothstep(0.45, 0.82, auroraWave) * skyOnly;
    vec3 auroraHue = mix(vec3(0.35, 0.78, 0.96), vec3(0.86, 0.48, 0.92), 0.5 + 0.5 * sin(uv.x * 4.0 + t * 0.35));
    color += auroraHue * auroraBand * 0.14;

    // Shimmering twilight & lantern reflections on calm lake
    float lakeSparkle = smoothstep(0.72, 0.97, lWave1 * 0.5 + 0.5) *
                        smoothstep(0.45, 0.84, noise(vec2(uv.x * 36.0, uv.y * 28.0 - t * 0.9)));
    float warmReflect = boxMask(uv, vec2(0.44, 0.55), vec2(0.75, 0.78), 0.08);
    vec3 glintColor = mix(vec3(0.72, 0.88, 1.0), vec3(1.0, 0.84, 0.48), warmReflect);
    color += glintColor * lakeSparkle * lakeMask * 0.20;

    // Radiant breathing crescent moon halo around (0.588, 0.125)
    float moonDist = length((uv - vec2(0.588, 0.125)) * vec2(1.77, 1.0));
    float moonPulse = 0.93 + 0.07 * sin(t * 1.1);
    color += vec3(0.74, 0.88, 1.0) * exp(-moonDist * 4.8) * 0.11 * moonPulse;

    outColor = vec4(color, 1.0);
  }
}
`;

export const WebGLAnimeBackdrop: React.FC<WebGLAnimeBackdropProps> = ({
  lightImageSrc,
  darkImageSrc,
  theme,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const themeRef = useRef<'light' | 'dark'>(theme);
  const lightReadyRef = useRef(false);
  const darkReadyRef = useRef(false);
  const drawFrameRef = useRef<((now?: number) => void) | null>(null);
  const [webglReady, setWebglReady] = useState(false);

  themeRef.current = theme;

  useEffect(() => {
    setWebglReady(false);
    lightReadyRef.current = false;
    darkReadyRef.current = false;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    if (!gl) return;

    const compileShader = (type: number, source: string) => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    };

    const vs = compileShader(gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;

    gl.useProgram(program);

    const posBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const posLoc = gl.getAttribLocation(program, 'a_position');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const createConfiguredTexture = () => {
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      return texture;
    };

    const texLight = createConfiguredTexture();
    const texDark = createConfiguredTexture();

    const uTex = gl.getUniformLocation(program, 'u_tex');
    const uTime = gl.getUniformLocation(program, 'u_time');
    const uIsLight = gl.getUniformLocation(program, 'u_isLight');
    const uRes = gl.getUniformLocation(program, 'u_resolution');

    let disposed = false;
    let animId = 0;
    const startTime = performance.now();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      const w = Math.max(1, Math.floor(rect.width * dpr));
      const h = Math.max(1, Math.floor(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
    };

    const drawFrame = (now = performance.now()) => {
      if (disposed) return;
      const isLight = themeRef.current === 'light';
      const activeReady = isLight ? lightReadyRef.current : darkReadyRef.current;
      if (!activeReady) return;

      resize();
      const elapsed = (now - startTime) / 1000;
      gl.useProgram(program);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, isLight ? texLight : texDark);
      gl.uniform1i(uTex, 0);
      gl.uniform1f(uTime, elapsed);
      gl.uniform1f(uIsLight, isLight ? 1.0 : 0.0);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };

    drawFrameRef.current = drawFrame;

    const syncReadyFlag = () => {
      if (disposed) return;
      const activeReady =
        themeRef.current === 'light' ? lightReadyRef.current : darkReadyRef.current;
      setWebglReady(activeReady);
    };

    const loadIntoTexture = (
      src: string,
      targetTexture: WebGLTexture | null,
      markReady: () => void
    ) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (disposed || !targetTexture) return;
        gl.bindTexture(gl.TEXTURE_2D, targetTexture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        gl.generateMipmap(gl.TEXTURE_2D);
        markReady();
        syncReadyFlag();
        drawFrame();
      };
      img.src = src;
    };

    loadIntoTexture(lightImageSrc, texLight, () => {
      lightReadyRef.current = true;
    });
    loadIntoTexture(darkImageSrc, texDark, () => {
      darkReadyRef.current = true;
    });

    resize();
    window.addEventListener('resize', resize);

    const loop = (now: number) => {
      if (disposed) return;
      drawFrame(now);
      animId = window.requestAnimationFrame(loop);
    };
    animId = window.requestAnimationFrame(loop);

    return () => {
      disposed = true;
      drawFrameRef.current = null;
      window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
      gl.deleteTexture(texLight);
      gl.deleteTexture(texDark);
      gl.deleteBuffer(posBuffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [lightImageSrc, darkImageSrc]);

  // Synchronously paint the newly selected light/dark texture before ViewTransition captures the frame
  useLayoutEffect(() => {
    themeRef.current = theme;
    const activeReady =
      theme === 'light' ? lightReadyRef.current : darkReadyRef.current;
    setWebglReady(activeReady);
    if (activeReady) {
      drawFrameRef.current?.();
    }
  }, [theme]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${
        webglReady ? 'opacity-100' : 'opacity-0'
      }`}
    />
  );
};
