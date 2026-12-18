import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Copy,
  FileText,
  Mail,
  Moon,
  Search,
  Sun,
  X,
} from 'lucide-react';
import {
  ENGINEERING_NOTES,
  EngineeringNote,
  PROFILE,
  PROJECTS,
  ProjectItem,
} from '../data/portfolioData';

interface CommandAction {
  id: string;
  group: string;
  label: string;
  hint?: string;
  perform: () => void;
}

interface CommandPaletteProps {
  isOpen: boolean;
  theme: 'light' | 'dark';
  onClose: () => void;
  onToggleTheme: () => void;
  onSelectProject: (project: ProjectItem) => void;
  onSelectNote: (note: EngineeringNote) => void;
  onOpenResume: () => void;
  onOpenContact: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  theme,
  onClose,
  onToggleTheme,
  onSelectProject,
  onSelectNote,
  onOpenResume,
  onOpenContact,
}) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  const actions = useMemo<CommandAction[]>(() => {
    const scrollTo = (id: string) => {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
      onClose();
    };

    return [
      {
        id: 'nav-projects',
        group: 'Navigation',
        label: 'Jump to Selected Systems & Projects',
        hint: '#projects',
        perform: () => scrollTo('projects'),
      },
      {
        id: 'nav-experience',
        group: 'Navigation',
        label: 'Jump to Engineering Experience',
        hint: '#experience',
        perform: () => scrollTo('experience'),
      },
      {
        id: 'nav-stack',
        group: 'Navigation',
        label: 'Jump to Technical Stack',
        hint: '#stack',
        perform: () => scrollTo('stack'),
      },
      {
        id: 'nav-notes',
        group: 'Navigation',
        label: 'Jump to Architecture Notes',
        hint: '#notes',
        perform: () => scrollTo('notes'),
      },
      {
        id: 'nav-credentials',
        group: 'Navigation',
        label: 'Jump to Education & Certifications',
        hint: '#credentials',
        perform: () => scrollTo('credentials'),
      },
      ...PROJECTS.map((project) => ({
        id: `project-${project.id}`,
        group: 'Projects',
        label: `Inspect ${project.title} — ${project.subtitle}`,
        hint: project.categoryLabel,
        perform: () => {
          onClose();
          onSelectProject(project);
        },
      })),
      ...ENGINEERING_NOTES.map((note) => ({
        id: `note-${note.id}`,
        group: 'Architecture Notes',
        label: note.title,
        hint: note.readTime,
        perform: () => {
          onClose();
          onSelectNote(note);
        },
      })),
      {
        id: 'action-resume',
        group: 'Actions',
        label: 'Inspect Resume PDF',
        hint: 'PDF',
        perform: () => {
          onClose();
          onOpenResume();
        },
      },
      {
        id: 'action-contact',
        group: 'Actions',
        label: 'Open Contact Dialog',
        hint: PROFILE.email,
        perform: () => {
          onClose();
          onOpenContact();
        },
      },
      {
        id: 'action-copy-email',
        group: 'Actions',
        label: `Copy Email (${PROFILE.email})`,
        perform: () => {
          navigator.clipboard?.writeText(PROFILE.email).catch(() => {});
          onClose();
        },
      },
      {
        id: 'action-theme',
        group: 'Preferences',
        label:
          theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme',
        perform: () => {
          onToggleTheme();
          onClose();
        },
      },
    ];
  }, [
    onClose,
    onOpenContact,
    onOpenResume,
    onSelectNote,
    onSelectProject,
    onToggleTheme,
    theme,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions;
    return actions.filter(
      (a) =>
        a.label.toLowerCase().includes(q) ||
        a.group.toLowerCase().includes(q) ||
        (a.hint && a.hint.toLowerCase().includes(q))
    );
  }, [actions, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, isOpen]);

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      return;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) =>
          filtered.length === 0 ? 0 : (prev + 1) % filtered.length
        );
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) =>
          filtered.length === 0
            ? 0
            : (prev - 1 + filtered.length) % filtered.length
        );
      } else if (e.key === 'Enter' && filtered[activeIndex]) {
        e.preventDefault();
        filtered[activeIndex].perform();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeIndex, filtered, isOpen, onClose]);

  if (!isOpen) return null;

  const renderIcon = (action: CommandAction) => {
    if (action.id === 'action-theme') {
      return theme === 'dark' ? (
        <Sun className="h-3.5 w-3.5 text-zinc-400" />
      ) : (
        <Moon className="h-3.5 w-3.5 text-zinc-500" />
      );
    }
    if (action.id === 'action-resume') {
      return <FileText className="h-3.5 w-3.5 text-zinc-400" />;
    }
    if (action.id === 'action-contact') {
      return <Mail className="h-3.5 w-3.5 text-zinc-400" />;
    }
    if (action.id === 'action-copy-email') {
      return <Copy className="h-3.5 w-3.5 text-zinc-400" />;
    }
    return <ArrowRight className="h-3.5 w-3.5 text-zinc-400" />;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 p-4 pt-[12vh] backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-xl border border-zinc-950/90 bg-white shadow-2xl dark:border-white/80 dark:bg-[#0C0C0F]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
          <Search className="h-4 w-4 text-zinc-400 shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search projects, notes, experience, or actions..."
            className="w-full bg-transparent text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none dark:text-zinc-100 dark:placeholder:text-zinc-500"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[56vh] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <div className="px-4 py-8 text-center text-sm text-zinc-500 dark:text-zinc-400">
              No matching sections or commands found.
            </div>
          ) : (
            <ul className="space-y-0.5">
              {filtered.map((action, idx) => (
                <li key={action.id}>
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={action.perform}
                    className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${
                      idx === activeIndex
                        ? 'bg-zinc-100 text-zinc-950 dark:bg-zinc-800/90 dark:text-zinc-50'
                        : 'text-zinc-700 hover:bg-zinc-50 dark:text-zinc-300 dark:hover:bg-zinc-900'
                    }`}
                  >
                    <div className="flex items-center gap-3 truncate">
                      {renderIcon(action)}
                      <span className="truncate">{action.label}</span>
                    </div>
                    <span className="font-mono text-[11px] text-zinc-400 shrink-0">
                      {action.hint ?? action.group}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-zinc-200 px-4 py-2.5 text-[11px] text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
          <span>Use ↑ ↓ to navigate, Enter to select</span>
          <span className="font-mono">Esc to close</span>
        </div>
      </div>
    </div>
  );
};
