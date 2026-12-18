import React from 'react';
import { CERTIFICATES, EDUCATION } from '../data/portfolioData';
import { ArchitecturalFrame, SectionHeader } from './ArchitecturalFrame';

export const CredentialsSection: React.FC = () => {
  return (
    <ArchitecturalFrame id="credentials">
      <SectionHeader
        index="05"
        title="Education & Certifications"
        subtitle="Academic foundation in Electronics & Communication Engineering paired with applied LLM and cloud credentials."
      />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Education Column */}
        <div className="rounded-2xl border border-zinc-950/85 bg-white p-6 sm:p-8 lg:col-span-7 dark:border-white/80 dark:bg-zinc-900/35">
          <h3 className="font-mono text-xs font-medium text-zinc-500 dark:text-zinc-400">
            Academic Background
          </h3>

          <div className="mt-6 divide-y divide-zinc-200/80 dark:divide-zinc-800/80">
            {EDUCATION.map((edu) => (
              <div key={edu.degree} className="py-5 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-display text-base font-semibold text-zinc-950 dark:text-zinc-50">
                    {edu.degree}
                  </span>
                  <span className="font-mono text-xs font-medium text-blue-600 dark:text-blue-400 tabular-nums">
                    {edu.score}
                  </span>
                </div>
                <p className="mt-1.5 text-sm text-zinc-700 dark:text-zinc-300">
                  {edu.institution}
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                  <span className="font-mono tabular-nums">{edu.period}</span>
                  <span aria-hidden="true">·</span>
                  <span>{edu.location}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Certificates Column */}
        <div className="rounded-2xl border border-zinc-950/85 bg-white p-6 sm:p-8 lg:col-span-5 dark:border-white/80 dark:bg-zinc-900/35">
          <h3 className="font-mono text-xs font-medium text-zinc-500 dark:text-zinc-400">
            Verified Certifications
          </h3>

          <div className="mt-6 space-y-6">
            {CERTIFICATES.map((cert, index) => (
              <div
                key={cert.title}
                className="border-b border-zinc-200/80 pb-5 last:border-b-0 last:pb-0 dark:border-zinc-800/80"
              >
                <div className="font-mono text-[11px] text-blue-600 dark:text-blue-400 tabular-nums">
                  0{index + 1}
                </div>
                <h4 className="mt-1 font-display text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                  {cert.title}
                </h4>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {cert.focus}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </ArchitecturalFrame>
  );
};
