import React, { useEffect, useRef } from 'react';

interface LiveAnimeWaterfallProps {
  theme: 'light' | 'dark';
}

interface LakeSparkle {
  imgX: number;
  imgY: number;
  size: number;
  speed: number;
  phase: number;
  isWarm: boolean;
}

interface LakeRippleRing {
  imgX: number;
  imgY: number;
  rx: number;
  maxRx: number;
  speed: number;
}

interface WindPetal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  angle: number;
  spin: number;
  tumblePhase: number;
  tumbleSpeed: number;
  color: string;
  alpha: number;
  wobblePhase: number;
}

interface LuminousMote {
  xFrac: number;
  yFrac: number;
  vx: number;
  vy: number;
  radius: number;
  phase: number;
  color: string;
}

interface FloatingSkyLantern {
  imgX: number;
  imgY: number;
  vy: number;
  swayAmp: number;
  swaySpeed: number;
  scale: number;
  phase: number;
}

const TEX_ASPECT = 16 / 9;

export const LiveAnimeWaterfall: React.FC<LiveAnimeWaterfallProps> = ({
  theme,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    let animId = 0;
    let width = 0;
    let height = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
    };

    resize();
    window.addEventListener('resize', resize);

    const isLight = theme === 'light';

    // Exact fixed cover-fit mapping matching WebGLAnimeBackdrop
    const mapImageToViewport = (imgX: number, imgY: number) => {
      const viewAspect = Math.max(width, 1) / Math.max(height, 1);
      let vx = imgX;
      let vy = imgY;
      if (viewAspect > TEX_ASPECT) {
        vy = (imgY - 0.5) * (viewAspect / TEX_ASPECT) + 0.5;
      } else {
        vx = (imgX - 0.5) * (TEX_ASPECT / viewAspect) + 0.5;
      }
      return { x: vx * width, y: vy * height };
    };

    // Helper: ensure sparkles stay on open water and off the pier & pavilion
    const randomLakeCoord = () => {
      for (let attempt = 0; attempt < 12; attempt++) {
        const x = 0.08 + Math.random() * 0.84;
        const y = 0.51 + Math.random() * 0.28;
        const pierY = 0.725 - 0.185 * Math.max(0, Math.min(1, (x - 0.18) / 0.54));
        const onPier = x > 0.175 && x < 0.74 && Math.abs(y - pierY) < 0.065;
        const onPavilion = x > 0.54 && x < 0.82 && y < 0.60;
        const onLeftBank = x < 0.25 && y > 0.65;
        const onRightBank = x > 0.68 && y > 0.67;
        if (!onPier && !onPavilion && !onLeftBank && !onRightBank) {
          return { x, y };
        }
      }
      return { x: 0.36 + Math.random() * 0.24, y: 0.66 + Math.random() * 0.10 };
    };

    // 1. Crisp Lake Diamond Specular Sparkles
    const sparkles: LakeSparkle[] = Array.from({ length: 34 }, () => {
      const pt = randomLakeCoord();
      return {
        imgX: pt.x,
        imgY: pt.y,
        size: 1.8 + Math.random() * 2.6,
        speed: 1.5 + Math.random() * 2.0,
        phase: Math.random() * Math.PI * 2,
        isWarm: !isLight && pt.x > 0.44 && pt.x < 0.75,
      };
    });

    // 2. Tranquil Expanding Water Sheen Rings
    const lakeRings: LakeRippleRing[] = Array.from({ length: 6 }, (_, i) => {
      const pt = randomLakeCoord();
      return {
        imgX: pt.x,
        imgY: pt.y,
        rx: 4 + i * 6,
        maxRx: 26 + Math.random() * 18,
        speed: 7 + Math.random() * 4,
      };
    });

    // 3. Ethereal Floating Sky Lanterns in Dark Mode (Rising serenely above the distant lake sky)
    const skyLanterns: FloatingSkyLantern[] = isLight
      ? []
      : Array.from({ length: 10 }, (_, i) => ({
          imgX: 0.24 + (i / 9) * 0.52 + (Math.random() - 0.5) * 0.04,
          imgY: 0.08 + Math.random() * 0.32,
          vy: -(0.008 + Math.random() * 0.008),
          swayAmp: 0.006 + Math.random() * 0.006,
          swaySpeed: 0.6 + Math.random() * 0.5,
          scale: 0.55 + Math.random() * 0.55,
          phase: Math.random() * Math.PI * 2,
        }));

    // 4. Twinkling 4-point Twilight Stars (Dark Mode)
    const twilightStars = Array.from({ length: 26 }, () => ({
      x: 0.16 + Math.random() * 0.68,
      y: 0.03 + Math.random() * 0.23,
      r: 1.1 + Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2,
    }));

    // 5. Breathing Lantern Halos (Dark Mode)
    const twilightLanterns = [
      { x: 0.098, y: 0.200, r: 18 },
      { x: 0.068, y: 0.352, r: 17 },
      { x: 0.098, y: 0.355, r: 17 },
      { x: 0.151, y: 0.355, r: 17 },
      { x: 0.918, y: 0.365, r: 18 },
      { x: 0.957, y: 0.358, r: 19 },
      { x: 0.196, y: 0.578, r: 19 },
      { x: 0.262, y: 0.562, r: 17 },
      { x: 0.314, y: 0.550, r: 16 },
      { x: 0.340, y: 0.625, r: 18 },
      { x: 0.365, y: 0.530, r: 15 },
      { x: 0.415, y: 0.515, r: 14 },
      { x: 0.460, y: 0.500, r: 14 },
      { x: 0.505, y: 0.486, r: 13 },
      { x: 0.548, y: 0.474, r: 13 },
      { x: 0.678, y: 0.485, r: 28 },
    ];

    // 6. Radiant Pollen Motes / Luminous Fireflies
    const motes: LuminousMote[] = Array.from({ length: 26 }, () => ({
      xFrac: Math.random(),
      yFrac: 0.28 + Math.random() * 0.68,
      vx: (Math.random() - 0.35) * 0.008,
      vy: -(0.002 + Math.random() * 0.006),
      radius: isLight ? 1.2 + Math.random() * 1.3 : 1.5 + Math.random() * 1.6,
      phase: Math.random() * Math.PI * 2,
      color: isLight
        ? Math.random() > 0.3
          ? '254, 249, 195'
          : '186, 230, 253'
        : Math.random() > 0.35
          ? '253, 224, 71'
          : '249, 168, 212',
    }));

    // 7. 3D-Tumbling Sakura Petals Across Gentle Breeze
    const petalColors = isLight
      ? ['#F9A8D4', '#FBCFE8', '#FCE7F3', '#FDE047']
      : ['#F9A8D4', '#F472B6', '#FBCFE8', '#FDE68A'];

    const petals: WindPetal[] = Array.from({ length: 28 }, () => ({
      x: Math.random() * Math.max(width, 1000),
      y: Math.random() * Math.max(height, 420),
      vx: 14 + Math.random() * 18,
      vy: 4 + Math.random() * 7,
      size: 2.8 + Math.random() * 2.8,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 1.4,
      tumblePhase: Math.random() * Math.PI * 2,
      tumbleSpeed: 1.4 + Math.random() * 1.4,
      color: petalColors[Math.floor(Math.random() * petalColors.length)],
      alpha: 0.52 + Math.random() * 0.34,
      wobblePhase: Math.random() * Math.PI * 2,
    }));

    let lastTime = performance.now();
    let elapsed = 0;

    const drawFourPointStar = (cx: number, cy: number, r: number, color: string) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(cx, cy - r);
      ctx.quadraticCurveTo(cx + r * 0.14, cy - r * 0.14, cx + r, cy);
      ctx.quadraticCurveTo(cx + r * 0.14, cy + r * 0.14, cx, cy + r);
      ctx.quadraticCurveTo(cx - r * 0.14, cy + r * 0.14, cx - r, cy);
      ctx.quadraticCurveTo(cx - r * 0.14, cy - r * 0.14, cx, cy - r);
      ctx.fill();
    };

    const render = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0.0005), 0.05);
      elapsed += dt;

      ctx.clearRect(0, 0, width, height);

      const gentleBreeze = 0.85 + 0.15 * Math.sin(elapsed * 0.6);

      // A. Tranquil Expanding Lake Sheen Rings
      for (const r of lakeRings) {
        r.rx += r.speed * dt;
        if (r.rx >= r.maxRx) {
          r.rx = 4;
          const pt = randomLakeCoord();
          r.imgX = pt.x;
          r.imgY = pt.y;
        }
        const p = mapImageToViewport(r.imgX, r.imgY);
        const alpha = (1 - r.rx / r.maxRx) * (isLight ? 0.24 : 0.18);
        ctx.strokeStyle = isLight
          ? `rgba(255, 255, 255, ${alpha})`
          : `rgba(191, 219, 254, ${alpha})`;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, r.rx, r.rx * 0.24, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // B. Shimmering Diamond Specular Sparkles on the Lake
      for (const sp of sparkles) {
        const pulse = Math.max(0, Math.sin(elapsed * sp.speed + sp.phase));
        if (pulse < 0.25) continue;
        const p = mapImageToViewport(sp.imgX, sp.imgY);
        const intensity = Math.pow((pulse - 0.25) / 0.75, 1.5);
        const color = isLight
          ? `rgba(255, 255, 255, ${0.85 * intensity})`
          : sp.isWarm
            ? `rgba(254, 240, 138, ${0.82 * intensity})`
            : `rgba(224, 242, 254, ${0.78 * intensity})`;
        drawFourPointStar(p.x, p.y, sp.size * (0.6 + 0.6 * intensity), color);
      }

      // C. Dark Mode Floating Sky Lanterns, Breathing Pier Lantern Halos & Twinkling Stars
      if (!isLight) {
        for (const st of twilightStars) {
          const twinkle = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(elapsed * 2.1 + st.phase));
          const p = mapImageToViewport(st.x, st.y);
          drawFourPointStar(p.x, p.y, st.r * (0.7 + 0.6 * twinkle), `rgba(255, 255, 255, ${0.82 * twinkle})`);
        }

        for (const lan of skyLanterns) {
          lan.imgY += lan.vy * dt;
          if (lan.imgY < 0.04) {
            lan.imgY = 0.37 + Math.random() * 0.04;
            lan.imgX = 0.24 + Math.random() * 0.52;
          }
          const xWithSway = lan.imgX + Math.sin(elapsed * lan.swaySpeed + lan.phase) * lan.swayAmp;
          const p = mapImageToViewport(xWithSway, lan.imgY);
          const flicker = 0.88 + 0.12 * Math.sin(elapsed * 4.2 + lan.phase);
          const fadeIn = Math.min(1, (0.41 - lan.imgY) / 0.08);
          const fadeOut = Math.min(1, (lan.imgY - 0.04) / 0.06);
          const alpha = Math.max(0, Math.min(fadeIn, fadeOut)) * 0.9;

          const haloR = 14 * lan.scale * flicker;
          const hg = ctx.createRadialGradient(p.x, p.y, 0.5, p.x, p.y, haloR);
          hg.addColorStop(0, `rgba(253, 224, 71, ${0.42 * alpha * flicker})`);
          hg.addColorStop(0.45, `rgba(251, 146, 60, ${0.18 * alpha})`);
          hg.addColorStop(1, 'rgba(251, 146, 60, 0)');
          ctx.fillStyle = hg;
          ctx.beginPath();
          ctx.arc(p.x, p.y, haloR, 0, Math.PI * 2);
          ctx.fill();

          // Delicate glowing lantern body
          const lw = 3.2 * lan.scale;
          const lh = 4.4 * lan.scale;
          ctx.fillStyle = `rgba(254, 240, 138, ${0.95 * alpha})`;
          ctx.beginPath();
          ctx.roundRect(p.x - lw * 0.5, p.y - lh * 0.5, lw, lh, 1);
          ctx.fill();
        }

        for (let i = 0; i < twilightLanterns.length; i++) {
          const l = twilightLanterns[i];
          const pulse = 0.9 + 0.1 * Math.sin(elapsed * 1.5 + i * 0.85);
          const p = mapImageToViewport(l.x, l.y);
          const r = l.r * pulse;
          const lg = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, r);
          lg.addColorStop(0, `rgba(253, 224, 71, ${0.24 * pulse})`);
          lg.addColorStop(0.55, `rgba(251, 146, 60, ${0.1 * pulse})`);
          lg.addColorStop(1, 'rgba(251, 146, 60, 0)');
          ctx.fillStyle = lg;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // D. Luminous Sunlight Pollen Motes / Fireflies
      for (const m of motes) {
        m.xFrac += (m.vx + gentleBreeze * 0.0018) * dt;
        m.yFrac += (m.vy + Math.sin(elapsed * 1.1 + m.phase) * 0.003) * dt;
        if (m.xFrac > 1.02) m.xFrac = -0.02;
        if (m.xFrac < -0.02) m.xFrac = 1.02;
        if (m.yFrac < 0.18) m.yFrac = 0.96;

        const p = mapImageToViewport(m.xFrac, m.yFrac);
        const glow = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(elapsed * 2.0 + m.phase));
        const grad = ctx.createRadialGradient(p.x, p.y, 0.2, p.x, p.y, m.radius * 3.2);
        grad.addColorStop(0, `rgba(${m.color}, ${0.8 * glow})`);
        grad.addColorStop(1, `rgba(${m.color}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, m.radius * 3.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // E. Graceful 3D-Tumbling Sakura Petals
      for (const p of petals) {
        p.x += (p.vx * gentleBreeze + Math.sin(elapsed * 1.2 + p.wobblePhase) * 7) * dt;
        p.y += (p.vy + Math.cos(elapsed * 1.4 + p.wobblePhase) * 3.5) * dt;
        p.angle += p.spin * dt;
        p.tumblePhase += p.tumbleSpeed * dt;

        if (p.x > width + 18) {
          p.x = -14;
          p.y = Math.random() * height * 0.85;
        }
        if (p.y > height + 18) {
          p.y = -10;
          p.x = Math.random() * width;
        }

        const scaleY = 0.38 + 0.62 * Math.abs(Math.cos(p.tumblePhase));
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.scale(1, scaleY);
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(0, -p.size * 0.55);
        ctx.bezierCurveTo(p.size * 0.8, -p.size * 0.6, p.size, p.size * 0.4, 0, p.size * 0.6);
        ctx.bezierCurveTo(-p.size, p.size * 0.4, -p.size * 0.8, -p.size * 0.6, 0, -p.size * 0.55);
        ctx.fill();
        ctx.restore();
      }

      animId = window.requestAnimationFrame(render);
    };

    animId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [theme]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
};
