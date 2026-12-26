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

const CUBE_SNAP_FREQS = [392.0, 440.0, 493.88, 523.25, 587.33];

export function playCubeTwistSound(step = 0): void {
  if (!isEnabled) return;
  const eng = getAudioEngine();
  if (!eng) return;
  const { ctx, out } = eng;

  try {
    const now = ctx.currentTime;
    const freq = CUBE_SNAP_FREQS[Math.abs(step) % CUBE_SNAP_FREQS.length];
    playCalmNote(ctx, out, freq, now, 0.085, 0.065, 0.004, 2.5, 0.12);
  } catch {
    // Fail silently
  }
}

export function playCubeSolvedSound(): void {
  if (!isEnabled) return;
  const eng = getAudioEngine();
  if (!eng) return;
  const { ctx, out } = eng;

  try {
    const now = ctx.currentTime;
    playCalmNote(ctx, out, 523.25, now, 0.24, 0.07, 0.008, 2.0, 0.12);
    playCalmNote(ctx, out, 659.25, now + 0.055, 0.28, 0.075, 0.008, 2.0, 0.12);
    playCalmNote(ctx, out, 783.99, now + 0.11, 0.36, 0.08, 0.01, 2.0, 0.14);
  } catch {
    // Fail silently
  }
}

export function playCubeBurstSound(): void {
  if (!isEnabled) return;
  const eng = getAudioEngine();
  if (!eng) return;
  const { ctx, out } = eng;

  try {
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      playCalmNote(ctx, out, freq, now + i * 0.028, 0.26, 0.065, 0.005, 2.2, 0.14);
    });
  } catch {
    // Fail silently
  }
}

// --- Cinematic 3D Chess Intro Audio (100% procedural Web Audio) ---
function playWoodMarbleThock(
  ctx: AudioContext,
  out: AudioNode,
  startTime: number,
  bodyFreq = 195,
  clickGain = 0.24,
  bodyGain = 0.28
): void {
  // Woody/marble body knock
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(bodyFreq, startTime);
  osc.frequency.exponentialRampToValueAtTime(bodyFreq * 0.42, startTime + 0.065);
  env.gain.setValueAtTime(0.0001, startTime);
  env.gain.linearRampToValueAtTime(bodyGain, startTime + 0.004);
  env.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.085);
  osc.connect(env);
  env.connect(out);
  osc.start(startTime);
  osc.stop(startTime + 0.095);

  // Short crisp stone/boxwood contact transient
  const sampleCount = Math.floor(ctx.sampleRate * 0.028);
  const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < sampleCount; i++) {
    const decay = Math.exp(-i / (sampleCount * 0.26));
    data[i] = (Math.random() * 2 - 1) * decay;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(1150, startTime);
  bp.Q.setValueAtTime(1.8, startTime);
  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(clickGain, startTime);
  nGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.028);
  src.connect(bp);
  bp.connect(nGain);
  nGain.connect(out);
  src.start(startTime);
}

export function playChessMoveSound(isKnight = false, stepIndex = 0): void {
  if (!isEnabled) return;
  const eng = getAudioEngine();
  if (!eng) return;
  const { ctx, out } = eng;

  try {
    const now = ctx.currentTime;
    const pitchJitter = 1 + ((stepIndex % 3) - 1) * 0.045;
    playWoodMarbleThock(ctx, out, now, 198 * pitchJitter, 0.24, 0.26);
    if (isKnight) {
      playWoodMarbleThock(ctx, out, now + 0.042, 245 * pitchJitter, 0.12, 0.14);
    }
    // Subtle tension chime rising with move tempo
    const tensionNotes = [293.66, 329.63, 349.23, 392.0, 440.0, 493.88];
    const tone = tensionNotes[stepIndex % tensionNotes.length];
    playCalmNote(ctx, out, tone, now + 0.01, 0.26, 0.055, 0.008, 1.5, 0.08);
  } catch {
    // Fail silently
  }
}

export function playChessCaptureSound(): void {
  if (!isEnabled) return;
  const eng = getAudioEngine();
  if (!eng) return;
  const { ctx, out } = eng;

  try {
    const now = ctx.currentTime;
    playWoodMarbleThock(ctx, out, now, 162, 0.34, 0.36);
    playWoodMarbleThock(ctx, out, now + 0.055, 290, 0.18, 0.16);
    playWoodMarbleThock(ctx, out, now + 0.14, 240, 0.11, 0.1);
  } catch {
    // Fail silently
  }
}

export function playKingToppleSound(): void {
  if (!isEnabled) return;
  const eng = getAudioEngine();
  if (!eng) return;
  const { ctx, out } = eng;

  try {
    const now = ctx.currentTime;
    playWoodMarbleThock(ctx, out, now, 145, 0.26, 0.32);
    playWoodMarbleThock(ctx, out, now + 0.135, 192, 0.13, 0.16);
  } catch {
    // Fail silently
  }
}

export function playChessCheckmateSound(): void {
  if (!isEnabled) return;
  const eng = getAudioEngine();
  if (!eng) return;
  const { ctx, out } = eng;

  try {
    const now = ctx.currentTime;
    // Deep cinematic sub-bass impact boom
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(108, now);
    sub.frequency.exponentialRampToValueAtTime(42, now + 0.95);
    subGain.gain.setValueAtTime(0.0001, now);
    subGain.gain.linearRampToValueAtTime(0.42, now + 0.018);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.35);
    sub.connect(subGain);
    subGain.connect(out);
    sub.start(now);
    sub.stop(now + 1.4);

    // Capture impact layered right on top
    playWoodMarbleThock(ctx, out, now, 152, 0.36, 0.38);

    // Majestic warm D-major9 victory chord blooming slowly
    const chord = [146.83, 220.0, 293.66, 369.99, 440.0, 587.33];
    chord.forEach((freq, idx) => {
      playCalmNote(
        ctx,
        out,
        freq,
        now + 0.16 + idx * 0.055,
        1.65,
        idx < 2 ? 0.11 : 0.075,
        0.045,
        2.0,
        0.12
      );
    });
  } catch {
    // Fail silently
  }
}

export function playSwordDrawSound(): void {
  if (!isEnabled) return;
  const eng = getAudioEngine();
  if (!eng) return;
  const { ctx, out } = eng;

  try {
    const now = ctx.currentTime;
    // Metallic rising "shing" shimmer
    const sampleCount = Math.floor(ctx.sampleRate * 0.42);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      const u = i / sampleCount;
      data[i] = (Math.random() * 2 - 1) * Math.sin(u * Math.PI);
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1600, now);
    bp.frequency.exponentialRampToValueAtTime(5200, now + 0.36);
    bp.Q.setValueAtTime(8.5, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.22, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
    src.connect(bp);
    bp.connect(g);
    g.connect(out);
    src.start(now);

    // Blade ring harmonics
    playCalmNote(ctx, out, 1760, now + 0.06, 0.55, 0.055, 0.015, 2.75, 0.22);
    playCalmNote(ctx, out, 2349, now + 0.1, 0.48, 0.04, 0.02, 2.0, 0.14);
  } catch {
    // Fail silently
  }
}

export function playSwordSlashCleaveSound(): void {
  if (!isEnabled) return;
  const eng = getAudioEngine();
  if (!eng) return;
  const { ctx, out } = eng;

  try {
    const now = ctx.currentTime;
    // Heavy sub-bass cinematic trailer drop
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(132, now);
    sub.frequency.exponentialRampToValueAtTime(36, now + 1.05);
    subGain.gain.setValueAtTime(0.0001, now);
    subGain.gain.linearRampToValueAtTime(0.48, now + 0.012);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.35);
    sub.connect(subGain);
    subGain.connect(out);
    sub.start(now);
    sub.stop(now + 1.4);

    // Piercing metallic blade strike + stone shatter crack
    const sampleCount = Math.floor(ctx.sampleRate * 0.32);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sampleCount * 0.18));
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(900, now);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.32, now);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
    src.connect(hp);
    hp.connect(ng);
    ng.connect(out);
    src.start(now);

    // Shattering debris micro-clacks
    for (let k = 0; k < 5; k++) {
      playWoodMarbleThock(ctx, out, now + 0.05 + k * 0.055, 220 + k * 65, 0.14, 0.12);
    }

    // Ringing steel clang
    playCalmNote(ctx, out, 1046.5, now, 0.9, 0.085, 0.004, 2.756, 0.3);
    playCalmNote(ctx, out, 1480.0, now + 0.01, 0.85, 0.065, 0.005, 1.98, 0.25);

    // Heroic triumph chord bloom right underneath
    [146.83, 220.0, 293.66, 369.99, 587.33].forEach((freq, idx) => {
      playCalmNote(ctx, out, freq, now + 0.12 + idx * 0.04, 1.75, idx < 2 ? 0.11 : 0.075, 0.035, 2.0, 0.12);
    });
  } catch {
    // Fail silently
  }
}

export function playTitleSlashSound(): void {
  if (!isEnabled) return;
  const eng = getAudioEngine();
  if (!eng) return;
  const { ctx, out } = eng;

  try {
    const now = ctx.currentTime;
    playCalmNote(ctx, out, 587.33, now, 0.72, 0.09, 0.015, 2.0, 0.15);
    playCalmNote(ctx, out, 880.0, now + 0.04, 0.86, 0.075, 0.018, 2.0, 0.12);
  } catch {
    // Fail silently
  }
}

