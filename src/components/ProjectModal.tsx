import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { ProjectItem } from '../data/portfolioData';

interface ProjectModalProps {
  project: ProjectItem | null;
  onClose: () => void;
}

export const ProjectModal: React.FC<ProjectModalProps> = ({ project, onClose }) => {
  useEffect(() => {
    if (!project) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [project, onClose]);

  if (!project) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-modal-title"
      onClick={onClose}
    >
      <div
        className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-zinc-950/90 bg-white p-6 shadow-2xl sm:p-8 dark:border-white/80 dark:bg-[#0C0C0F]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-zinc-200 pb-5 dark:border-zinc-800">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
              <span>{project.categoryLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{project.context}</span>
              <span aria-hidden="true">·</span>
              <span>{project.timeframe}</span>
            </div>
            <h3
              id="project-modal-title"
              className="mt-2 font-display text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50"
            >
              {project.title} — {project.subtitle}
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close project details"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-zinc-200 text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-950 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
          {project.summary}
        </p>

        {/* Architecture Breakdown */}
        <div className="mt-6">
          <h4 className="font-mono text-xs font-medium text-blue-600 dark:text-blue-400">
            System Architecture Stages
          </h4>
          <div className="mt-3 divide-y divide-zinc-200 rounded-lg border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
            {project.architectureStages.map((item) => (
              <div key={item.stage} className="p-4">
                <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  {item.stage}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Key Outcomes */}
        <div className="mt-6">
          <h4 className="font-mono text-xs font-medium text-zinc-500 dark:text-zinc-400">
            Measured Outcomes
          </h4>
          <ul className="mt-2.5 space-y-2 text-sm text-zinc-700 dark:text-zinc-300">
            {project.outcomes.map((outcome) => (
              <li key={outcome} className="flex items-start gap-2.5">
                <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-blue-600 dark:bg-blue-400" />
                <span>{outcome}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-6 border-t border-zinc-200 pt-4 text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
          <span className="font-medium text-zinc-800 dark:text-zinc-200">Technologies: </span>
          {project.stack.join(' · ')}
        </div>
      </div>
    </div>
  );
};
