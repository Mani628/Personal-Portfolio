import React, { useEffect } from 'react';
import { ArrowUpRight, X } from 'lucide-react';
import { ENGINEERING_NOTES, EngineeringNote } from '../data/portfolioData';
import { ArchitecturalFrame, SectionHeader } from './ArchitecturalFrame';

interface NotesSectionProps {
  selectedNote: EngineeringNote | null;
  onSelectNote: (note: EngineeringNote | null) => void;
}

export const NotesSection: React.FC<NotesSectionProps> = ({
  selectedNote,
  onSelectNote,
}) => {
  useEffect(() => {
    if (!selectedNote) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onSelectNote(null);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [selectedNote, onSelectNote]);

  return (
    <>
      <ArchitecturalFrame id="notes">
        <SectionHeader
          index="04"
          title="Architecture Notes"
          subtitle="Field notes from building DocuMind and Vortex Lite in production."
        />

        <div className="space-y-4">
          {ENGINEERING_NOTES.map((note) => (
            <button
              key={note.id}
              type="button"
              onClick={() => onSelectNote(note)}
              className="group flex w-full flex-col gap-4 rounded-xl border border-zinc-950/85 bg-white p-6 text-left transition-colors hover:border-zinc-950 sm:flex-row sm:items-center sm:justify-between sm:p-7 dark:border-white/80 dark:bg-zinc-900/35 dark:hover:border-white"
            >
              <div className="max-w-2xl">
                <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                  <span className="font-mono text-blue-600 dark:text-blue-400">
                    {note.topic}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{note.systemRef}</span>
                  <span aria-hidden="true">·</span>
                  <span>{note.readTime}</span>
                </div>

                <h3 className="mt-2 font-display text-lg font-semibold tracking-tight text-zinc-950 transition-colors group-hover:text-blue-600 dark:text-zinc-50 dark:group-hover:text-blue-400">
                  {note.title}
                </h3>

                <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {note.summary}
                </p>
              </div>

              <span className="inline-flex items-center gap-1 self-start text-xs font-medium text-zinc-700 whitespace-nowrap shrink-0 transition-colors group-hover:text-blue-600 sm:self-center dark:text-zinc-300 dark:group-hover:text-blue-400">
                <span>Read Note</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </span>
            </button>
          ))}
        </div>
      </ArchitecturalFrame>

      {selectedNote && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="note-modal-title"
          onClick={() => onSelectNote(null)}
        >
          <div
            className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-zinc-950/90 bg-white p-6 shadow-2xl sm:p-8 dark:border-white/80 dark:bg-[#0C0C0F]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-zinc-200 pb-5 dark:border-zinc-800">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                  <span className="font-mono text-blue-600 dark:text-blue-400">
                    {selectedNote.topic}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedNote.systemRef}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedNote.readTime}</span>
                </div>
                <h3
                  id="note-modal-title"
                  className="mt-2 font-display text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50"
                >
                  {selectedNote.title}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => onSelectNote(null)}
                aria-label="Close architecture note"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-200 text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-950 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-6 space-y-6">
              {selectedNote.sections.map((section) => (
                <div key={section.heading}>
                  <h4 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
                    {section.heading}
                  </h4>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
                    {section.body}
                  </p>
                  {section.codeSnippet && (
                    <pre className="mt-3 overflow-x-auto rounded-lg border border-zinc-200 bg-zinc-50 p-4 font-mono text-xs leading-relaxed text-zinc-800 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200">
                      <code>{section.codeSnippet}</code>
                    </pre>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
