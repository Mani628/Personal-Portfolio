// Calm, soothing studio Web Audio synthesizer (warm pentatonic marimba, harp & kalimba tones)

const SOUND_STORAGE_KEY = 'portfolio-sound-enabled';

let audioCtx: AudioContext | null = null;
let masterBus: AudioNode | null = null;
let isEnabled = true;
let touchStep = 0;
let scrollStep = 0;
let scrollSuppressedUntil = 0;
let dockHoverSuppressedUntil = 0;

try {
  const stored = localStorage.getItem(SOUND_STORAGE_KEY);
  if (stored === 'false') {
    isEnabled = false;
  }
} catch {
  // Ignore storage access errors
}

function getAudioEngine(): { ctx: AudioContext; out: AudioNode } | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    audioCtx = new AudioCtx();

    // Gentle low-pass filter softens any harsh digital edge into warm acoustic felt tone
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, audioCtx.currentTime);
    filter.Q.setValueAtTime(0.6, audioCtx.currentTime);

    const comp = audioCtx.createDynamicsCompressor();
    comp.threshold.setValueAtTime(-16, audioCtx.currentTime);
    comp.knee.setValueAtTime(20, audioCtx.currentTime);
    comp.ratio.setValueAtTime(3.2, audioCtx.currentTime);
    comp.attack.setValueAtTime(0.005, audioCtx.currentTime);
    comp.release.setValueAtTime(0.18, audioCtx.currentTime);

    const masterGain = audioCtx.createGain();
    masterGain.gain.setValueAtTime(1.15, audioCtx.currentTime);

    comp.connect(filter);
    filter.connect(masterGain);
    masterGain.connect(audioCtx.destination);
    masterBus = comp;
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return masterBus ? { ctx: audioCtx, out: masterBus } : null;
}

export function unlockAudio(): Promise<void> {
  if (!isEnabled) return Promise.resolve();
  const eng = getAudioEngine();
  if (!eng) return Promise.resolve();
  if (eng.ctx.state === 'suspended') {
    return eng.ctx.resume().catch(() => {});
  }
  return Promise.resolve();
}

export function getSoundEnabled(): boolean {
  return isEnabled;
}

export function setSoundEnabled(next: boolean): void {
  isEnabled = next;
  try {
    localStorage.setItem(SOUND_STORAGE_KEY, String(next));
  } catch {
    // Ignore storage access errors
  }
  if (next) {
    playTouchSound('toggle');
  }
}

// Warm acoustic felt-piano / kalimba note envelope (soft attack avoids harsh clicks)
function playCalmNote(
  ctx: AudioContext,
  out: AudioNode,
  freq: number,
  startTime: number,
  duration: number,
  peakGain: number,
  attackSec = 0.012,
  overtoneRatio = 2.0,
  overtoneLevel = 0.14
): void {
  const fundamental = ctx.createOscillator();
  const overtone = ctx.createOscillator();
  const env = ctx.createGain();
  const overGain = ctx.createGain();

  fundamental.type = 'sine';
  overtone.type = 'sine';
  fundamental.frequency.setValueAtTime(freq, startTime);
  overtone.frequency.setValueAtTime(freq * overtoneRatio, startTime);

  overGain.gain.setValueAtTime(overtoneLevel, startTime);

  env.gain.setValueAtTime(0.0001, startTime);
  env.gain.linearRampToValueAtTime(peakGain, startTime + attackSec);
  env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  fundamental.connect(env);
  overtone.connect(overGain);
  overGain.connect(env);
  env.connect(out);

  fundamental.start(startTime);
  overtone.start(startTime);
  fundamental.stop(startTime + duration + 0.03);
  overtone.stop(startTime + duration + 0.03);
}

// Gentle felt-marimba notes for general UI taps
const TOUCH_NOTES_HZ = [523.25, 587.33, 659.25, 783.99, 880.0];

export function playTouchSound(kind: 'tap' | 'soft' | 'toggle' = 'tap'): void {
  if (!isEnabled) return;
  const eng = getAudioEngine();
  if (!eng) return;
  const { ctx, out } = eng;

  try {
    const trigger = () => {
      const now = ctx.currentTime;
      if (kind === 'toggle') {
        playCalmNote(ctx, out, 523.25, now, 0.18, 0.13);
        playCalmNote(ctx, out, 783.99, now + 0.06, 0.25, 0.14);
        return;
      }

      const freq = TOUCH_NOTES_HZ[touchStep % TOUCH_NOTES_HZ.length];
      touchStep += 1;
      const gain = kind === 'soft' ? 0.095 : 0.125;
      playCalmNote(ctx, out, freq, now, 0.16, gain, 0.01, 2.0, 0.12);
    };

    if (ctx.state === 'suspended') {
      ctx.resume().then(trigger).catch(() => {});
    } else {
      trigger();
    }
  } catch {
    // Fail silently
  }
}

export function suppressScrollSound(durationMs = 1100): void {
  scrollSuppressedUntil = Math.max(scrollSuppressedUntil, performance.now() + durationMs);
}

// Calm, dreamy warm water/bamboo scroll tones stepping smoothly with scroll direction
const CALM_SCROLL_HZ = [329.63, 392.0, 440.0, 493.88, 587.33, 659.25];

export function playScrollTick(direction: 'down' | 'up' = 'down'): void {
  if (!isEnabled || performance.now() < scrollSuppressedUntil) return;
  const eng = getAudioEngine();
  if (!eng) return;
  const { ctx, out } = eng;

  const trigger = () => {
    if (ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (direction === 'down') {
      scrollStep = (scrollStep + 1) % CALM_SCROLL_HZ.length;
    } else {
      scrollStep = (scrollStep - 1 + CALM_SCROLL_HZ.length) % CALM_SCROLL_HZ.length;
    }
    const freq = CALM_SCROLL_HZ[scrollStep];
    // Warm soft 22ms cushioned attack + dreamy 260ms fade-out
    playCalmNote(ctx, out, freq, now, 0.26, 0.088, 0.022, 1.5, 0.08);
  };

  try {
    if (ctx.state === 'suspended') {
      ctx.resume().then(trigger).catch(() => {});
    } else {
      trigger();
    }
  } catch {
    // Fail silently
  }
}

// Bottom Magnetic Dock: each icon slot maps cleanly across a soothing 11-note kalimba bar
const DOCK_KALIMBA_HZ = [
  392.0,   // G4
  440.0,   // A4
  493.88,  // B4
  523.25,  // C5
  587.33,  // D5
  659.25,  // E5
  783.99,  // G5
  880.0,   // A5
  987.77,  // B5
  1046.5,  // C6
  1174.66, // D6
];

// Airy crystalline hover whisper across magnetic dock icons
export function playDockHoverSound(slotIndex = 3): void {
  if (!isEnabled || performance.now() < dockHoverSuppressedUntil) return;
  const eng = getAudioEngine();
  if (!eng || eng.ctx.state !== 'running') return;
  const { ctx, out } = eng;

  try {
    const now = ctx.currentTime;
    const freq = DOCK_KALIMBA_HZ[slotIndex % DOCK_KALIMBA_HZ.length];
    playCalmNote(ctx, out, freq, now, 0.14, 0.068, 0.012, 2.0, 0.1);
  } catch {
    // Fail silently
  }
}

// Single, pure calm pleasant note when touching/pressing any bottom magnetic dock icon
export function playDockTouchSound(slotIndex = 3): void {
  if (!isEnabled) return;
  dockHoverSuppressedUntil = performance.now() + 260;
  const eng = getAudioEngine();
  if (!eng) return;
  const { ctx, out } = eng;

  const trigger = () => {
    const now = ctx.currentTime;
    const root = DOCK_KALIMBA_HZ[slotIndex % DOCK_KALIMBA_HZ.length];
    playCalmNote(ctx, out, root, now, 0.24, 0.135, 0.012, 2.0, 0.12);
  };

  try {
    if (ctx.state === 'suspended') {
      ctx.resume().then(trigger).catch(() => {});
    } else {
      trigger();
    }
  } catch {
    // Fail silently
  }
}

// Serene warm C-major9 harp progression for preloader word steps & final K Mani Balan chord
const PRELOADER_HARP_HZ = [261.63, 329.63, 392.0, 493.88, 587.33];

export function playPreloaderStepSound(stepIndex: number, isFinal = false): void {
  if (!isEnabled) return;
  const eng = getAudioEngine();
  if (!eng) return;
  const { ctx, out } = eng;

  const trigger = () => {
    const now = ctx.currentTime;

    if (isFinal) {
      [587.33, 659.25, 783.99, 987.77].forEach((freq, idx) => {
        playCalmNote(ctx, out, freq, now + idx * 0.1, 0.2, 0.068, 0.012, 2.0, 0.12);
      });

      [261.63, 392.0, 493.88, 659.25].forEach((freq, idx) => {
        playCalmNote(ctx, out, freq, now + 0.44 + idx * 0.032, 0.74, 0.1, 0.016, 2.0, 0.14);
      });
      return;
    }

    const freq = PRELOADER_HARP_HZ[stepIndex % PRELOADER_HARP_HZ.length];
    playCalmNote(ctx, out, freq, now, 0.36, 0.125, 0.014, 2.0, 0.16);
  };

  try {
    if (ctx.state === 'running') {
      trigger();
    } else if (ctx.state === 'suspended') {
      ctx.resume().then(trigger).catch(() => {});
    }
  } catch {
    // Fail silently
  }
}

export function playPreloaderCurtainSound(): void {
  if (!isEnabled) return;
  const eng = getAudioEngine();
  if (!eng) return;
  const { ctx, out } = eng;

  const trigger = () => {
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      playCalmNote(ctx, out, freq, now + idx * 0.055, 0.56, 0.09, 0.016, 2.0, 0.1);
    });
  };

  try {
    if (ctx.state === 'running') {
      trigger();
    }
  } catch {
    // Fail silently
  }
}

export function playThemeTransitionSound(toTheme: 'light' | 'dark'): void {
  if (!isEnabled) return;
  const eng = getAudioEngine();
  if (!eng) return;
  const { ctx, out } = eng;

  try {
    const now = ctx.currentTime;
    const notes =
      toTheme === 'light'
        ? [
            { freq: 440, delay: 0, dur: 0.24, peak: 0.12 },
            { freq: 523.25, delay: 0.24, dur: 0.55, peak: 0.14 },
            { freq: 783.99, delay: 0.36, dur: 0.68, peak: 0.13 },
          ]
        : [
            { freq: 587.33, delay: 0, dur: 0.24, peak: 0.12 },
            { freq: 493.88, delay: 0.24, dur: 0.55, peak: 0.14 },
            { freq: 392.0, delay: 0.36, dur: 0.72, peak: 0.13 },
          ];

    notes.forEach(({ freq, delay, dur, peak }) => {
      playCalmNote(ctx, out, freq, now + delay, dur, peak, 0.018, 2.0, 0.12);
    });
  } catch {
    // Fail silently
  }
}

// Calm sparkling chime when cycling original photo <-> realistic anime environments via lightning icon
const LIGHTNING_SWITCH_CHORDS: ReadonlyArray<[number, number]> = [
  [659.25, 523.25], // Return to original portrait: serene resolving interval (E5 -> C5)
  [523.25, 783.99], // Env 1 (Rooftop twilight): C5 -> G5
  [587.33, 880.0],  // Env 2 (Sakura pavilion): D5 -> A5
  [659.25, 987.77], // Env 3 (Starry observatory): E5 -> B5
];

export function playLightningSwitchSound(variantIndex: number): void {
  if (!isEnabled) return;
  const eng = getAudioEngine();
  if (!eng) return;
  const { ctx, out } = eng;

  const trigger = () => {
    const now = ctx.currentTime;
    const [first, second] =
      LIGHTNING_SWITCH_CHORDS[variantIndex % LIGHTNING_SWITCH_CHORDS.length];
    playCalmNote(ctx, out, first, now, 0.2, 0.115, 0.01, 2.0, 0.14);
    playCalmNote(ctx, out, second, now + 0.045, 0.28, 0.125, 0.012, 2.0, 0.16);
  };

  try {
    if (ctx.state === 'suspended') {
      ctx.resume().then(trigger).catch(() => {});
    } else {
      trigger();
    }
  } catch {
    // Fail silently
  }
}

