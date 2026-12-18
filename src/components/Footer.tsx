import React from 'react';
import { ArrowUp, ArrowUpRight, Mail } from 'lucide-react';
import { PROFILE } from '../data/portfolioData';
import { ArchitecturalFrame } from './ArchitecturalFrame';
import { DitherHorizonGlobe } from './DitherHorizonGlobe';
import { EncryptedText } from './EncryptedText';

interface FooterProps {
  theme: 'light' | 'dark';
  onOpenContact: () => void;
}

export const Footer: React.FC<FooterProps> = ({ theme, onOpenContact }) => {
  return (
    <ArchitecturalFrame className="pt-8 pb-24 sm:pt-12 sm:pb-28">
      {/* Clean Editorial Footer Card with Fine Pixel-Dithered Earth & Satellite */}
      <div className="relative overflow-hidden rounded-2xl border border-zinc-950/85 bg-white px-6 pt-10 pb-44 text-center sm:px-12 sm:pt-14 sm:pb-56 dark:border-white/80 dark:bg-zinc-950">
        <DitherHorizonGlobe theme={theme} />

        {/* Soft protective fade strictly over upper typography zone */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-white via-white/80 to-transparent dark:from-zinc-950 dark:via-zinc-950/80"
        />

        <div className="relative z-10 mx-auto max-w-2xl">
          <div className="font-mono text-xs tracking-wide text-blue-600 dark:text-blue-400">
            <EncryptedText
              text={PROFILE.location}
              triggerOnView
              replayOnHover
              revealDelayMs={45}
              encryptedClassName="text-zinc-400 dark:text-zinc-500"
              revealedClassName="text-blue-600 dark:text-blue-400"
            />
          </div>

          <blockquote className="mt-4 font-display text-xl font-medium tracking-tight text-zinc-950 sm:text-2xl dark:text-zinc-50 text-balance">
            “Reliable AI systems are won in the architecture—clean retrieval boundaries, measured latency budgets, and verifiable evaluation.”
          </blockquote>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onOpenContact}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white whitespace-nowrap shrink-0 transition-colors hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600"
            >
              <Mail className="h-3.5 w-3.5" />
              <span>Start a Conversation</span>
            </button>

            <a
              href={PROFILE.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-zinc-950/85 bg-white/90 px-4 py-2 text-xs font-medium text-zinc-900 whitespace-nowrap shrink-0 backdrop-blur-xs transition-colors hover:bg-zinc-50 dark:border-white/80 dark:bg-zinc-900/80 dark:text-zinc-100 dark:hover:bg-zinc-900"
            >
              <span>LinkedIn</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>

      {/* Quiet Bottom Navigation & Attribution Bar */}
      <footer className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-zinc-200/80 pt-6 text-xs text-zinc-500 sm:flex-row dark:border-zinc-800/80 dark:text-zinc-400">
        <div>© 2026 {PROFILE.name}. All rights reserved.</div>

        <div className="flex flex-wrap items-center gap-5">
          <a
            href="#projects"
            className="transition-colors hover:text-zinc-950 dark:hover:text-zinc-100"
          >
            Projects
          </a>
          <a
            href="#experience"
            className="transition-colors hover:text-zinc-950 dark:hover:text-zinc-100"
          >
            Experience
          </a>
          <a
            href="#stack"
            className="transition-colors hover:text-zinc-950 dark:hover:text-zinc-100"
          >
            Stack
          </a>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={onOpenContact}
            className="transition-colors hover:text-zinc-950 dark:hover:text-zinc-100"
          >
            Contact
          </button>
          <a
            href="#top"
            aria-label="Back to top"
            className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-zinc-950/80 text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-950 dark:border-white/75 dark:text-zinc-300 dark:hover:bg-zinc-900 dark:hover:text-white"
          >
            <ArrowUp className="h-3.5 w-3.5" />
          </a>
        </div>
      </footer>
    </ArchitecturalFrame>
  );
};
