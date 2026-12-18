import React from 'react';

interface ArchitecturalFrameProps {
  id?: string;
  children: React.ReactNode;
  className?: string;
}

export const ArchitecturalFrame: React.FC<ArchitecturalFrameProps> = ({
  id,
  children,
  className = '',
}) => {
  return (
    <section
      id={id}
      className={`mx-auto w-full max-w-5xl px-6 py-12 sm:px-10 sm:py-16 ${className}`}
    >
      {children}
    </section>
  );
};

interface SectionHeaderProps {
  index: string;
  title: string;
  subtitle?: string;
  rightSlot?: React.ReactNode;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
  index,
  title,
  subtitle,
  rightSlot,
}) => {
  return (
    <div className="mb-8 flex flex-col gap-4 border-b border-zinc-200/80 pb-6 sm:mb-10 sm:flex-row sm:items-end sm:justify-between dark:border-zinc-800/80">
      <div>
        <h2 className="font-display text-2xl font-semibold tracking-tight text-zinc-950 sm:text-3xl dark:text-zinc-50 text-balance">
          <span className="mr-2.5 font-mono text-sm font-normal text-blue-600 dark:text-blue-400 tabular-nums">
            {index}.
          </span>
          {title}
        </h2>
        {subtitle && (
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            {subtitle}
          </p>
        )}
      </div>
      {rightSlot && <div className="shrink-0">{rightSlot}</div>}
    </div>
  );
};
