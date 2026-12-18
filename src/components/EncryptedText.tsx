import React, { useCallback, useEffect, useRef, useState } from 'react';

interface EncryptedTextProps {
  text: string;
  className?: string;
  encryptedClassName?: string;
  revealedClassName?: string;
  revealDelayMs?: number;
  startDelayMs?: number;
  triggerOnView?: boolean;
  replayOnHover?: boolean;
  active?: boolean;
}

const CIPHER_CHARS =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789@#$%&*+/<>';

function randomCipherChar(): string {
  return CIPHER_CHARS[Math.floor(Math.random() * CIPHER_CHARS.length)];
}

export const EncryptedText: React.FC<EncryptedTextProps> = ({
  text,
  className = '',
  encryptedClassName = 'opacity-65 text-zinc-400 dark:text-zinc-500',
  revealedClassName = '',
  revealDelayMs = 34,
  startDelayMs = 0,
  triggerOnView = false,
  replayOnHover = false,
  active = true,
}) => {
  const containerRef = useRef<HTMLSpanElement | null>(null);
  const [inView, setInView] = useState(!triggerOnView);
  const [revealedCount, setRevealedCount] = useState(0);
  const [scrambleChars, setScrambleChars] = useState<string[]>(() =>
    text.split('').map((ch) => (ch === ' ' ? ' ' : randomCipherChar()))
  );
  const [runToken, setRunToken] = useState(0);

  // Trigger decode once when entering viewport if triggerOnView is set
  useEffect(() => {
    if (!triggerOnView) {
      setInView(true);
      return;
    }
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.35 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [triggerOnView]);

  const startScramble = useCallback(() => {
    setRunToken((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setRevealedCount(text.length);
      return;
    }

    if (!active || !inView) {
      setRevealedCount(0);
      return;
    }

    setRevealedCount(0);
    setScrambleChars(text.split('').map((ch) => (ch === ' ' ? ' ' : randomCipherChar())));

    let intervalId = 0;
    let rafFlip = 0;
    let revealed = 0;

    const delayTimer = window.setTimeout(() => {
      // Rapid subtle glyph flicker for unrevealed positions
      let lastFlip = performance.now();
      const flipLoop = (now: number) => {
        if (now - lastFlip >= 42) {
          lastFlip = now;
          setScrambleChars((prev) =>
            text.split('').map((ch, idx) => {
              if (ch === ' ') return ' ';
              if (idx < revealed) return ch;
              return randomCipherChar() || prev[idx] || ch;
            })
          );
        }
        if (revealed < text.length) {
          rafFlip = window.requestAnimationFrame(flipLoop);
        }
      };
      rafFlip = window.requestAnimationFrame(flipLoop);

      intervalId = window.setInterval(() => {
        revealed += 1;
        setRevealedCount(revealed);
        if (revealed >= text.length) {
          window.clearInterval(intervalId);
        }
      }, revealDelayMs);
    }, startDelayMs);

    return () => {
      window.clearTimeout(delayTimer);
      window.clearInterval(intervalId);
      window.cancelAnimationFrame(rafFlip);
    };
  }, [text, active, inView, revealDelayMs, startDelayMs, runToken]);

  return (
    <span
      ref={containerRef}
      onMouseEnter={replayOnHover ? startScramble : undefined}
      aria-label={text}
      className={className}
    >
      {text.split('').map((ch, idx) => {
        const isRevealed = idx < revealedCount || ch === ' ';
        return (
          <span
            key={idx}
            aria-hidden="true"
            className={isRevealed ? revealedClassName : encryptedClassName}
          >
            {isRevealed ? ch : scrambleChars[idx] ?? ch}
          </span>
        );
      })}
    </span>
  );
};
