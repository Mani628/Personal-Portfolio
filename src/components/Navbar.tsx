import React, { useEffect, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { PROFILE } from '../data/portfolioData';

interface NavbarProps {
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenContact: () => void;
  onReplayIntro?: () => void;
}

function getBengaluruTime(): string {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(new Date());
  } catch {
    return '';
  }
}

export const Navbar: React.FC<NavbarProps> = ({
  soundEnabled,
  onToggleSound,
  onOpenContact,
  onReplayIntro,
}) => {
  const [istTime, setIstTime] = useState<string>(getBengaluruTime);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setIstTime(getBengaluruTime());
    }, 30000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <header className="w-full pt-4 pb-1 sm:pt-6">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 sm:px-8">
        {/* Minimal mohanx.in-style identity & live local time strip */}
        <div className="flex items-center gap-3 min-w-0">
          <a
            href="#top"
            onClick={() => onReplayIntro?.()}
            className="font-editorial text-xl italic tracking-normal text-zinc-950 whitespace-nowrap transition-colors hover:text-blue-600 sm:text-2xl dark:text-zinc-50 dark:hover:text-blue-400"
          >
            {PROFILE.name}
          </a>
          {istTime && (
            <span className="hidden font-mono text-[11px] text-zinc-500 sm:inline-block dark:text-zinc-400 tabular-nums">
              · Bengaluru {istTime}
            </span>
          )}
        </div>

        {/* Minimal right controls: subtle sound toggle & single primary CTA */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            data-sound-custom="true"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
            title={soundEnabled ? 'Sound On' : 'Sound Off'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-950/85 bg-white text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-950 dark:border-white/80 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-900 dark:hover:text-white"
          >
            {soundEnabled ? (
              <Volume2 className="h-3.5 w-3.5" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenContact}
            className="inline-flex h-8 items-center justify-center rounded-lg border border-zinc-950/85 bg-zinc-950 px-3.5 text-xs font-medium text-white whitespace-nowrap shrink-0 transition-colors hover:bg-zinc-800 dark:border-white/80 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200"
          >
            Get in Touch
          </button>
        </div>
      </div>
    </header>
  );
};
