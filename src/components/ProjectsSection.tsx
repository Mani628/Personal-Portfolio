import React, { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { PROJECTS, ProjectItem } from '../data/portfolioData';
import { ArchitecturalFrame, SectionHeader } from './ArchitecturalFrame';
import {
  DocuMindVisual,
  NikeEcommerceVisual,
  VortexLiteVisual,
} from './ProjectVisuals';

interface ProjectsSectionProps {
  onSelectProject: (project: ProjectItem) => void;
}

export const ProjectsSection: React.FC<ProjectsSectionProps> = ({
  onSelectProject,
}) => {
  const [filter, setFilter] = useState<'all' | 'ai-backend' | 'fullstack'>('all');

  const filteredProjects =
    filter === 'all'
      ? PROJECTS
      : PROJECTS.filter((p) => p.category === filter);

  const renderVisual = (id: string) => {
    if (id === 'documind') return <DocuMindVisual />;
    if (id === 'vortex-lite') return <VortexLiteVisual />;
    return <NikeEcommerceVisual />;
  };

  return (
    <ArchitecturalFrame id="projects">
      <SectionHeader
        index="01"
        title="Selected Systems & Projects"
        subtitle="Production AI platforms, scientific inference pipelines, and interactive interfaces."
        rightSlot={
          <div className="flex items-center gap-1 rounded-lg border border-zinc-950/85 bg-zinc-100/80 p-1 dark:border-white/80 dark:bg-zinc-900/80">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'ai-backend', label: 'AI & Backend' },
                { id: 'fullstack', label: 'Frontend' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  filter === tab.id
                    ? 'bg-white text-zinc-950 shadow-xs dark:bg-zinc-800 dark:text-zinc-50'
                    : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        }
      />

      <div className="space-y-8">
        {filteredProjects.map((project, idx) => (
          <article
            key={project.id}
            className="grid grid-cols-1 gap-8 rounded-2xl border border-zinc-950/85 bg-white p-6 transition-colors hover:border-zinc-950 sm:p-8 lg:grid-cols-12 lg:items-stretch dark:border-white/80 dark:bg-zinc-900/35 dark:hover:border-white"
          >
            {/* Left Narrative & Metadata */}
            <div className="flex flex-col justify-between lg:col-span-6">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                  <span className="font-mono text-blue-600 dark:text-blue-400 tabular-nums">
                    0{idx + 1}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{project.categoryLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span>{project.timeframe}</span>
                </div>

                <h3 className="mt-3 font-display text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
                  {project.title}
                </h3>
                <p className="mt-1 text-sm font-medium text-zinc-700 dark:text-zinc-300">
                  {project.subtitle}
                </p>

                <p className="mt-4 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {project.summary}
                </p>
              </div>

              <div className="mt-7 space-y-5">
                <div className="border-t border-zinc-200/80 pt-4 text-xs leading-relaxed text-zinc-500 dark:border-zinc-800/80 dark:text-zinc-400">
                  {project.stack.join(' · ')}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4">
                  <span className="font-mono text-xs text-zinc-700 dark:text-zinc-300 tabular-nums">
                    {project.impactMetric}
                  </span>

                  <button
                    type="button"
                    onClick={() => onSelectProject(project)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-950/85 bg-white px-4 py-2 text-xs font-medium text-zinc-900 whitespace-nowrap shrink-0 transition-colors hover:border-blue-600 hover:text-blue-600 dark:border-white/80 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:border-blue-400 dark:hover:text-blue-400"
                  >
                    <span>Inspect Architecture</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Right Interactive Preview */}
            <div className="lg:col-span-6">{renderVisual(project.id)}</div>
          </article>
        ))}
      </div>
    </ArchitecturalFrame>
  );
};
