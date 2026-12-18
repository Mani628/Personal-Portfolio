import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { EXPERIENCES } from '../data/portfolioData';
import { ArchitecturalFrame, SectionHeader } from './ArchitecturalFrame';

export const ExperienceSection: React.FC = () => {
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({
    'seaker-systems': true,
    'rishabh-software': true,
  });

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <ArchitecturalFrame id="experience">
      <SectionHeader
        index="02"
        title="Engineering Experience"
        subtitle="Production AI platforms, inference pipelines, and scalable backend microservices."
      />

      <div className="space-y-6">
        {EXPERIENCES.map((exp) => {
          const isOpen = !!expandedIds[exp.id];
          return (
            <div
              key={exp.id}
              className="rounded-2xl border border-zinc-950/85 bg-white p-6 sm:p-8 dark:border-white/80 dark:bg-zinc-900/35"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                    <span className="font-mono text-zinc-700 dark:text-zinc-300 tabular-nums">
                      {exp.period}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{exp.location}</span>
                  </div>

                  <h3 className="mt-2 font-display text-xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
                    {exp.company}
                  </h3>

                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm">
                    <span className="font-medium text-blue-600 dark:text-blue-400">
                      {exp.role}
                    </span>
                    <span className="text-zinc-400 dark:text-zinc-600" aria-hidden="true">
                      /
                    </span>
                    <span className="text-zinc-700 dark:text-zinc-300">
                      {exp.projectTitle}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => toggleExpand(exp.id)}
                  aria-expanded={isOpen}
                  className="inline-flex h-9 items-center gap-1.5 self-start rounded-lg border border-zinc-950/85 bg-white px-3.5 text-xs font-medium text-zinc-800 whitespace-nowrap shrink-0 transition-colors hover:bg-zinc-50 hover:text-zinc-950 dark:border-white/80 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 dark:hover:text-white"
                >
                  <span>{isOpen ? 'Collapse' : 'Expand Details'}</span>
                  {isOpen ? (
                    <ChevronUp className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>

              {isOpen && (
                <div className="mt-6">
                  <ul className="space-y-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
                    {exp.highlights.map((item) => (
                      <li key={item.text} className="flex items-start gap-3">
                        <span
                          aria-hidden="true"
                          className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600/80 dark:bg-blue-400/80"
                        />
                        <span>{item.text}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-6 border-t border-zinc-200/80 pt-4 text-xs text-zinc-500 dark:border-zinc-800/80 dark:text-zinc-400">
                    <span className="font-medium text-zinc-700 dark:text-zinc-300">
                      Core Stack:{' '}
                    </span>
                    {exp.stack.join(' · ')}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </ArchitecturalFrame>
  );
};
