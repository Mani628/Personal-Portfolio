import React, { useState } from 'react';
import { SKILLS, SkillItem } from '../data/portfolioData';
import { ArchitecturalFrame, SectionHeader } from './ArchitecturalFrame';
import { BrandLogo } from './BrandLogos';

type FilterType = 'all' | SkillItem['category'];

const CATEGORIES: { id: FilterType; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'languages', label: 'Languages' },
  { id: 'ai-rag', label: 'AI & RAG' },
  { id: 'backend-cloud', label: 'Cloud & Infra' },
  { id: 'fundamentals', label: 'Fundamentals' },
];

export const StackSection: React.FC = () => {
  const [activeCategory, setActiveCategory] = useState<FilterType>('all');

  const visibleSkills =
    activeCategory === 'all'
      ? SKILLS
      : SKILLS.filter((skill) => skill.category === activeCategory);

  return (
    <ArchitecturalFrame id="stack">
      <SectionHeader
        index="03"
        title="Technical Stack"
        subtitle="Languages, AI orchestration frameworks, vector engines, and cloud infrastructure."
        rightSlot={
          <div className="flex flex-wrap items-center gap-1 rounded-lg border border-zinc-950/85 bg-zinc-100/80 p-1 dark:border-white/80 dark:bg-zinc-900/80">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  activeCategory === cat.id
                    ? 'bg-white text-zinc-950 shadow-xs dark:bg-zinc-800 dark:text-zinc-50'
                    : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
        {visibleSkills.map((skill) => (
          <div
            key={skill.name}
            className="flex items-center gap-3.5 rounded-xl border border-zinc-950/85 bg-white px-4 py-3.5 transition-colors hover:border-zinc-950 dark:border-white/80 dark:bg-zinc-900/35 dark:hover:border-white"
          >
            <BrandLogo id={skill.logoId} className="h-6 w-6 shrink-0" />
            <span className="truncate font-display text-sm font-medium text-zinc-900 dark:text-zinc-100">
              {skill.name}
            </span>
          </div>
        ))}
      </div>
    </ArchitecturalFrame>
  );
};
